-- 00023 Privacy lockdown (findings from the first review)
--   1. profiles.email / profiles.phone no longer readable by anon/other users
--   2. public rate card RPC no longer returns creator email/phone
--   3. briefs (inquiries) are created only through the server route
--      (Turnstile + DB rate limit) via submit_brief(); no open anon insert
--   4. notify: each brief notifies once (notified_at), content read from DB
--   5. generic DB rate limiter used by API routes
-- Box copy only — not applied anywhere.

-- ── 1. profiles contact columns ─────────────────────────────────────────
-- Row policy still lets the public read published creators' rows; column
-- privileges now hide contact fields from every client role.
revoke select on public.profiles from anon, authenticated;
grant select (id, full_name, avatar_url, role, updated_at, is_admin,
              recruiter_sub_status, referral_code)
  on public.profiles to anon, authenticated;
-- Writes unchanged (own row via RLS); keep update/insert grants explicit.
grant insert, update on public.profiles to authenticated;

-- The owner reads their own contact details through this function.
create or replace function public.my_contact()
returns table (email text, phone text)
language sql stable security definer set search_path = public as $$
  select p.email, p.phone from public.profiles p where p.id = auth.uid();
$$;
revoke all on function public.my_contact() from public, anon;
grant execute on function public.my_contact() to authenticated;

-- ── 2. public rate card: safe columns only ──────────────────────────────
drop function if exists public.get_public_rate_card_for_creator(uuid);
create function public.get_public_rate_card_for_creator(p_user_id uuid)
returns table (
  id uuid, title text, creator_name text, creator_tagline text,
  packages jsonb, notes text, currency text, status text,
  public_token text, created_at timestamptz, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select id, title, creator_name, creator_tagline, packages, notes, currency,
         status, public_token, created_at, updated_at
    from public.rate_cards
   where creator_user_id = p_user_id and status = 'active'
   order by updated_at desc nulls last, created_at desc
   limit 1;
$$;
revoke all on function public.get_public_rate_card_for_creator(uuid) from public;
grant execute on function public.get_public_rate_card_for_creator(uuid) to anon, authenticated;

-- ── 5. DB rate limiter (fixed window, shared across instances) ──────────
create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 0,
  primary key (key, window_start)
);
alter table public.rate_limits enable row level security;  -- no policies: service role only

create or replace function public.rate_limit_hit(p_key text, p_max int, p_window_seconds int)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  n int;
begin
  insert into rate_limits (key, window_start, hits) values (p_key, w, 1)
  on conflict (key, window_start) do update set hits = rate_limits.hits + 1
  returning hits into n;
  -- opportunistic cleanup
  if random() < 0.01 then
    delete from rate_limits where window_start < now() - interval '1 day';
  end if;
  return n <= p_max;
end $$;
revoke all on function public.rate_limit_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, int, int) to service_role;

-- ── 3/4. briefs via server only ─────────────────────────────────────────
alter table public.inquiries
  add column if not exists notified_at timestamptz,
  add column if not exists thread_token text unique default encode(gen_random_bytes(16), 'hex'),
  add column if not exists client_verified boolean not null default false,
  add column if not exists source_ip_hash text;

drop policy if exists "Anyone can create inquiry" on public.inquiries;
revoke insert on public.inquiries from anon;
-- Signed-in clients may still insert their own (status pending, no tokens);
-- the app uses /api/briefs for everyone.
drop policy if exists "Signed-in clients create own inquiry" on public.inquiries;
create policy "Signed-in clients create own inquiry"
  on public.inquiries for insert to authenticated
  with check (client_user_id = auth.uid() and status = 'pending'
              and review_token is null and notified_at is null);

-- Claim the notification exactly once (called by /api/briefs after insert).
create or replace function public.claim_brief_notification(p_inquiry_id uuid)
returns boolean language sql security definer set search_path = public as $$
  with u as (
    update inquiries set notified_at = now()
     where id = p_inquiry_id and notified_at is null
       and created_at > now() - interval '15 minutes'
    returning 1)
  select exists (select 1 from u);
$$;
revoke all on function public.claim_brief_notification(uuid) from public, anon, authenticated;
grant execute on function public.claim_brief_notification(uuid) to service_role;

comment on column public.inquiries.thread_token is
  'Secret for the client side of the brief thread (/t/<token>). Never listed publicly.';

-- Admins read creator contact emails through a checked function.
create or replace function public.admin_profile_emails(p_ids uuid[])
returns table (id uuid, email text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_rollr_admin() then
    raise exception 'NOT_ADMIN';
  end if;
  return query select p.id, p.email from profiles p where p.id = any(p_ids);
end $$;
revoke all on function public.admin_profile_emails(uuid[]) from public, anon;
grant execute on function public.admin_profile_emails(uuid[]) to authenticated;
