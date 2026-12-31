begin;

alter table public.creator_profiles
  add column is_sample boolean not null default false;

grant select (is_sample) on public.creator_profiles to anon, authenticated;

-- The live table also has table-level write grants, so column ACLs alone
-- cannot protect this field. Keep ordinary portfolio saves compatible.
create function public.protect_sample_profile_flag()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      if new.is_sample then
        raise exception 'SAMPLE_FLAG_RESTRICTED' using errcode = '42501';
      end if;
    elsif new.is_sample is distinct from old.is_sample then
      raise exception 'SAMPLE_FLAG_RESTRICTED' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger protect_sample_profile_flag_trg
before insert or update of is_sample on public.creator_profiles
for each row execute function public.protect_sample_profile_flag();

-- These are the nine confirmed seed listings.
update public.creator_profiles
set is_sample = true
where id in (
  '22222222-2222-4222-8222-222222222201',
  '22222222-2222-4222-8222-222222222202',
  '22222222-2222-4222-8222-222222222203',
  '22222222-2222-4222-8222-222222222204',
  '22222222-2222-4222-8222-222222222205',
  '22222222-2222-4222-8222-222222222206',
  '22222222-2222-4222-8222-222222222207',
  '22222222-2222-4222-8222-222222222208',
  '22222222-2222-4222-8222-222222222209'
);

update public.creator_profiles
set tagline = 'Nightlife, live music & overnight vertical reels'
where id = '22222222-2222-4222-8222-222222222202'
  and tagline = 'Nightlife, gigs & overnight vertical reels';

update public.creator_profiles cp
set pricing_packages = (
  select jsonb_agg(
    case when package ->> 'name' = wording.old_name
      then jsonb_set(package, '{name}', to_jsonb(wording.new_name))
      else package end order by position
  )
  from jsonb_array_elements(cp.pricing_packages) with ordinality as packages(package, position)
)
from (values
    ('22222222-2222-4222-8222-222222222201'::uuid, 'Full wedding day (2 shooters)', 'Full wedding day (2 photographers)'),
    ('22222222-2222-4222-8222-222222222202'::uuid, 'Club / gig coverage (4 hrs)', 'Club or live music coverage (4 hrs)')
) as wording(id, old_name, new_name)
where cp.id = wording.id
  and cp.pricing_packages @> jsonb_build_array(jsonb_build_object('name', wording.old_name));

-- Keep the live view's column order, security option, owner and grants.
create or replace view public.listed_creators with (security_invoker = true) as
SELECT id,
    profile_id,
    bio,
    starting_price,
    cities,
    sub_regions,
    categories,
    is_featured,
    sub_status,
    created_at,
    tagline,
    service_modes,
    edit_starting_price,
    portfolio_url,
    instagram_url,
    showreel_url,
    cover_url,
    listing_status,
    works,
    category_prices,
    rating_avg,
    review_count,
    pricing_packages,
    pricing_notes,
    shoot_media,
    updated_at,
    handle,
    instagram_handle,
    website_url,
    event_gallery_url,
    payment_split,
    portfolio_rule_id,
    published_at,
    cv,
    trial_ends_at,
    paid_until,
    availability_confirmed_at,
    is_sample
   FROM public.creator_profiles cp
  WHERE ((listing_status = 'published'::text) AND public.creator_is_listed(id));

create function public.block_sample_profile_enquiry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.creator_id is not distinct from old.creator_id and new.status <> 'accepted' then
      return new;
    end if;
  end if;
  if exists (select 1 from public.creator_profiles where id = new.creator_id and is_sample) then
    -- The existing site recognises CREATOR_NOT_TAKING_BOOKINGS.
    raise exception 'CREATOR_NOT_TAKING_BOOKINGS: SAMPLE_PROFILE' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger block_sample_profile_enquiry_trg
before insert or update of creator_id, status on public.inquiries
for each row execute function public.block_sample_profile_enquiry();

create function public.block_sample_profile_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.inquiries i
    join public.creator_profiles cp on cp.id = i.creator_id
    where i.id = new.inquiry_id and cp.is_sample
  ) then
    raise exception 'SAMPLE_PROFILE' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger block_sample_profile_message_trg
before insert or update of inquiry_id on public.brief_messages
for each row execute function public.block_sample_profile_message();

revoke execute on function public.protect_sample_profile_flag() from public, anon, authenticated;
revoke execute on function public.block_sample_profile_enquiry() from public, anon, authenticated;
revoke execute on function public.block_sample_profile_message() from public, anon, authenticated;

commit;
