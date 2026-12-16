-- The same guide prices as lib/pricing.ts. The minimum is 40% of the
-- suggested package rounded up to ₹500, with separate coverage and edit floors.
create function public.category_package_minimum(p_category text, p_mode text)
returns integer language sql immutable set search_path = public as $$
  select coalesce((select case
    when p_mode = 'both' and mode = 'shoot' then minimum + 4000
    when p_mode = mode then minimum
    else 0 end
  from (values
    ('Wedding', 'shoot', 10000), ('Nightclub', 'shoot', 5000),
    ('Corporate', 'shoot', 7500), ('Fashion', 'shoot', 6000),
    ('Real Estate', 'shoot', 3500), ('Concert', 'shoot', 6000),
    ('Product', 'shoot', 4000), ('Personal Events', 'shoot', 5000),
    ('Podcasts', 'shoot', 3500), ('Custom', 'shoot', 4000),
    ('Wedding film', 'edit', 6000), ('Reels / vertical', 'edit', 2000),
    ('Colour grade', 'edit', 3500), ('Corporate highlight', 'edit', 6000),
    ('Same-day teaser', 'edit', 3500), ('Multi-cam edit', 'edit', 8000),
    ('Product polish', 'edit', 2500)
  ) guide(category, mode, minimum) where category = p_category), 0);
$$;

create function public.category_starts_from(p_packages jsonb, p_categories text[], p_mode text, p_category text default null)
returns numeric language sql immutable set search_path = public as $$
  select coalesce(min(price), 0)
  from jsonb_array_elements(case when jsonb_typeof(p_packages) = 'array' then p_packages else '[]'::jsonb end) pkg
  cross join lateral (select
    case when (pkg->>'price') ~ '^[0-9]{1,9}(\.[0-9]+)?$' then round((pkg->>'price')::numeric) end as price,
    public.category_package_minimum(pkg->>'category', coalesce(pkg->>'mode', 'shoot')) as floor
  ) qualified
  where nullif(trim(pkg->>'name'), '') is not null
    and coalesce(pkg->>'scope', 'service') <> 'add_on'
    and concat_ws(' ', pkg->>'name', pkg->>'unit') !~* '\m(add[ -]?ons?|extras?|per hour|hourly|deposit|booking fee|travel fee|overtime|sample|test edit)\M'
    and coalesce(pkg->>'mode', 'shoot') in (p_mode, 'both')
    and (p_category is null or pkg->>'category' = p_category)
    and (p_mode = 'edit' or pkg->>'category' = any(p_categories))
    and floor > 0 and price >= floor;
$$;

-- The migration-created legacy package name was explicitly tied to the
-- first category. Untagged custom packages need the creator to pick a category.
update public.creator_profiles cp
   set pricing_packages = (
     select jsonb_agg(case when pkg->>'id' like 'pkg_legacy_%' and pkg->>'category' is null
                          then pkg || jsonb_build_object('category', cp.categories[1]) else pkg end order by ord)
     from jsonb_array_elements(cp.pricing_packages) with ordinality items(pkg, ord)
   )
 where cp.categories[1] is not null and jsonb_typeof(cp.pricing_packages) = 'array'
   and exists (select 1 from jsonb_array_elements(cp.pricing_packages) pkg where pkg->>'id' like 'pkg_legacy_%');

create or replace function public.trg_sync_starts_from()
returns trigger language plpgsql set search_path = public as $$
begin
  new.starting_price := public.category_starts_from(new.pricing_packages, new.categories, 'shoot');
  new.edit_starting_price := public.category_starts_from(new.pricing_packages, new.categories, 'edit');
  return new;
end;
$$;
drop trigger sync_starts_from on public.creator_profiles;
create trigger sync_starts_from
  before insert or update of pricing_packages, categories, starting_price, edit_starting_price on public.creator_profiles
  for each row execute function public.trg_sync_starts_from();
update public.creator_profiles set starting_price = starting_price;

create or replace function public.trg_inquiry_fit_check()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_from numeric;
  v_max int;
  v_mode text := case new.brief_type when 'full_package' then 'both' else new.brief_type end;
begin
  select coalesce(p.full_name, 'Creator'),
         public.category_starts_from(cp.pricing_packages, cp.categories, v_mode, nullif(trim(new.category), ''))
    into new.creator_name, v_from
    from public.creator_profiles cp join public.profiles p on p.id = cp.profile_id
   where cp.id = new.creator_id;
  if not found then raise exception 'CREATOR_NOT_FOUND'; end if;
  v_max := case new.budget_band
    when 'u10k' then 10000 when 'u25k' then 25000
    when 'u50k' then 50000 when 'u1l' then 100000 else null end;
  if v_from > v_max then raise exception 'BUDGET_BELOW_STARTS_FROM'; end if;
  if new.event_date ~ '^\d{4}-\d{2}-\d{2}$' and exists (
    select 1 from public.creator_busy_dates b where b.creator_id = new.creator_id and b.day = new.event_date::date
  ) then raise exception 'CREATOR_BUSY_ON_DATE'; end if;
  return new;
end;
$$;
