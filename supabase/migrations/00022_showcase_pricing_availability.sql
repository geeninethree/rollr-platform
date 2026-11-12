-- ROLLR build-1: showcase pages, one price model, busy dates, budget-matched
-- briefs, verified reviews, payment split, portfolio rules, plan clock.
-- Written on the box copy only; not applied to any project.

-- ── 1. Showcase fields on creator_profiles ─────────────────────────────
alter table public.creator_profiles
  add column if not exists handle text,
  add column if not exists instagram_handle text,
  add column if not exists website_url text,
  add column if not exists event_gallery_url text,
  add column if not exists payment_split jsonb,
  add column if not exists portfolio_rule_id text,
  add column if not exists published_at timestamptz,
  add column if not exists cv jsonb;

-- Handle: lowercase, 2–40 chars, unique. Backfill from profile name.
alter table public.creator_profiles drop constraint if exists creator_profiles_handle_format;
alter table public.creator_profiles
  add constraint creator_profiles_handle_format
  check (handle is null or handle ~ '^[a-z0-9_]{2,40}$');
create unique index if not exists creator_profiles_handle_key
  on public.creator_profiles (handle) where handle is not null;

update public.creator_profiles cp
   set handle = left(regexp_replace(lower(p.full_name), '[^a-z0-9]+', '', 'g'), 30)
               || case when exists (
                    select 1 from public.creator_profiles o
                     where o.id <> cp.id
                       and o.handle = left(regexp_replace(lower(p.full_name), '[^a-z0-9]+', '', 'g'), 30)
                  ) then '_' || left(cp.id::text, 4) else '' end
  from public.profiles p
 where p.id = cp.profile_id and cp.handle is null;

alter table public.creator_profiles drop constraint if exists creator_profiles_instagram_format;
alter table public.creator_profiles
  add constraint creator_profiles_instagram_format
  check (instagram_handle is null or instagram_handle ~ '^[a-z0-9._]{1,30}$');

update public.creator_profiles
   set published_at = coalesce(published_at, updated_at, now())
 where listing_status = 'published' and published_at is null;

-- ── 2. One price model: packages. Legacy columns folded in, kept read-only.
update public.creator_profiles
   set pricing_packages = jsonb_build_array(jsonb_build_object(
         'id', 'pkg_legacy_' || left(id::text, 8),
         'name', coalesce(categories[1], 'Event') || ' coverage',
         'price', starting_price,
         'unit', 'Starting package',
         'mode', 'shoot'))
 where (pricing_packages is null or jsonb_array_length(pricing_packages) = 0)
   and coalesce(starting_price, 0) > 0;

comment on column public.creator_profiles.starting_price is
  'DEPRECATED: derived cache of min(pricing_packages.price) for shoot. Do not edit directly.';
comment on column public.creator_profiles.edit_starting_price is
  'DEPRECATED: use pricing_packages with mode=edit.';
comment on column public.creator_profiles.category_prices is
  'DEPRECATED: use pricing_packages.';

-- Keep starting_price in sync so SQL (budget matching, sort) has one number.
create or replace function public.trg_sync_starts_from()
returns trigger language plpgsql as $$
begin
  select coalesce(min((p->>'price')::int) filter (where (p->>'price')::int > 0), 0)
    into new.starting_price
    from jsonb_array_elements(coalesce(new.pricing_packages, '[]'::jsonb)) p
   where coalesce(p->>'mode', 'shoot') in ('shoot', 'both');
  return new;
end $$;
drop trigger if exists sync_starts_from on public.creator_profiles;
create trigger sync_starts_from
  before insert or update of pricing_packages on public.creator_profiles
  for each row execute procedure public.trg_sync_starts_from();

-- ── 3. Busy dates (dates only, public read, owner write) ────────────────
create table if not exists public.creator_busy_dates (
  creator_id uuid not null references public.creator_profiles(id) on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (creator_id, day)
);
alter table public.creator_busy_dates enable row level security;

drop policy if exists "Busy dates are public" on public.creator_busy_dates;
create policy "Busy dates are public"
  on public.creator_busy_dates for select using (true);

drop policy if exists "Creators manage own busy dates" on public.creator_busy_dates;
create policy "Creators manage own busy dates"
  on public.creator_busy_dates for all to authenticated
  using (exists (select 1 from public.creator_profiles cp
                  where cp.id = creator_id and cp.profile_id = auth.uid()))
  with check (exists (select 1 from public.creator_profiles cp
                       where cp.id = creator_id and cp.profile_id = auth.uid()));

create index if not exists creator_busy_dates_day_idx on public.creator_busy_dates (day);

-- ── 4. Budget-matched briefs ────────────────────────────────────────────
alter table public.inquiries
  add column if not exists budget_band text
    check (budget_band is null or budget_band in ('u10k','u25k','u50k','u1l','1lplus'));

-- A brief whose band is below the creator's starts-from, or on a date they
-- marked busy, is rejected server-side so they are never notified.
create or replace function public.trg_inquiry_fit_check()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_from int;
  v_max int;
begin
  select starting_price into v_from from creator_profiles where id = new.creator_id;
  v_max := case new.budget_band
             when 'u10k' then 10000 when 'u25k' then 25000
             when 'u50k' then 50000 when 'u1l' then 100000 else null end;
  if v_max is not null and coalesce(v_from, 0) > v_max then
    raise exception 'BUDGET_BELOW_STARTS_FROM';
  end if;
  if new.event_date ~ '^\d{4}-\d{2}-\d{2}$' and exists (
       select 1 from creator_busy_dates b
        where b.creator_id = new.creator_id and b.day = new.event_date::date) then
    raise exception 'CREATOR_BUSY_ON_DATE';
  end if;
  return new;
end $$;
drop trigger if exists inquiry_fit_check on public.inquiries;
create trigger inquiry_fit_check
  before insert on public.inquiries
  for each row execute procedure public.trg_inquiry_fit_check();

-- ── 5. Verified reviews only ────────────────────────────────────────────
-- Reviews already arrive only via submit_review_with_token (accepted brief).
-- Hide any legacy rows not tied to an inquiry, and require it going forward.
update public.reviews set status = 'hidden' where inquiry_id is null and status = 'published';
alter table public.reviews drop constraint if exists reviews_must_have_inquiry;
alter table public.reviews
  add constraint reviews_must_have_inquiry check (inquiry_id is not null) not valid;

-- ── 6. Payment split on booking confirmations ──────────────────────────
create or replace function public.split_total(p jsonb)
returns int language sql immutable as $$
  select coalesce(sum((x->>'percent')::int), 0)::int from jsonb_array_elements(p) x
$$;
alter table public.booking_confirmations
  add column if not exists payment_split jsonb;
alter table public.booking_confirmations drop constraint if exists booking_payment_split_sum;
alter table public.booking_confirmations
  add constraint booking_payment_split_sum
  check (payment_split is null or public.split_total(payment_split) = 100);

-- ── 7. Public view of the showcase-safe columns (no phone/email) ────────
-- (Privacy lockdown of profiles/contact columns lands in the tech phase.)
