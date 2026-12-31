-- Restore the preceding app version before removing the column it now reads.
begin;

drop trigger block_sample_profile_message_trg on public.brief_messages;
drop function public.block_sample_profile_message();
drop trigger block_sample_profile_enquiry_trg on public.inquiries;
drop function public.block_sample_profile_enquiry();
drop trigger protect_sample_profile_flag_trg on public.creator_profiles;
drop function public.protect_sample_profile_flag();

update public.creator_profiles
set tagline = 'Nightlife, gigs & overnight vertical reels'
where id = '22222222-2222-4222-8222-222222222202'
  and tagline = 'Nightlife, live music & overnight vertical reels';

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
    ('22222222-2222-4222-8222-222222222201'::uuid, 'Full wedding day (2 photographers)', 'Full wedding day (2 shooters)'),
    ('22222222-2222-4222-8222-222222222202'::uuid, 'Club or live music coverage (4 hrs)', 'Club / gig coverage (4 hrs)')
) as wording(id, old_name, new_name)
where cp.id = wording.id
  and cp.pricing_packages @> jsonb_build_array(jsonb_build_object('name', wording.old_name));

-- CREATE OR REPLACE cannot remove a view column. Restore the live view and ACLs.
-- Do not cascade if another object has since been made dependent on the view.
drop view public.listed_creators;
create view public.listed_creators with (security_invoker = true) as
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
    availability_confirmed_at
   FROM public.creator_profiles cp
  WHERE ((listing_status = 'published'::text) AND public.creator_is_listed(id));
alter view public.listed_creators owner to postgres;
revoke all on public.listed_creators from public, anon, authenticated, service_role;
grant select on public.listed_creators to anon, authenticated;
grant all on public.listed_creators to service_role;

alter table public.creator_profiles drop column is_sample;

commit;
