-- Private WhatsApp signup state. Public listings are written only at publish.
create table public.creator_onboarding (
  phone text primary key,
  profile_id uuid unique not null references public.profiles(id) on delete cascade,
  draft jsonb,
  version integer not null default 0,
  listing_id uuid references public.creator_profiles(id) on delete set null
);

alter table public.creator_onboarding enable row level security;
revoke all on public.creator_onboarding from public, anon, authenticated;
grant select, insert, update on public.creator_onboarding to service_role;

-- Save and publish in one transaction; stale devices cannot overwrite newer answers.
create function public.save_creator_onboarding(
  p_profile_id uuid, p_version integer, p_draft jsonb, p_listing jsonb
) returns integer language plpgsql set search_path = public as $$
declare
  saved public.creator_onboarding;
  listing public.creator_profiles;
  new_listing_id uuid;
begin
  select * into saved from public.creator_onboarding
    where profile_id = p_profile_id for update;
  if not found or saved.version <> p_version or saved.listing_id is not null then
    return null;
  end if;

  if p_listing is not null then
    listing := jsonb_populate_record(null::public.creator_profiles, p_listing);
    insert into public.creator_profiles (
      profile_id, handle, cities, sub_regions, categories, service_modes, shoot_media,
      portfolio_rule_id, works, pricing_packages, category_prices, edit_starting_price,
      portfolio_url, website_url, instagram_handle, instagram_url, showreel_url,
      listing_status, sub_status, published_at
    ) values (
      p_profile_id, listing.handle, listing.cities, listing.sub_regions, listing.categories,
      listing.service_modes, listing.shoot_media, listing.portfolio_rule_id,
      listing.works, listing.pricing_packages, listing.category_prices, listing.edit_starting_price,
      listing.portfolio_url, listing.website_url, listing.instagram_handle,
      listing.instagram_url, listing.showreel_url, 'published', 'active', now()
    ) returning id into new_listing_id;
    update public.profiles set full_name = trim(p_draft->>'name'), role = 'creator'
      where id = p_profile_id;
  end if;

  update public.creator_onboarding
    set draft = p_draft, version = saved.version + 1, listing_id = new_listing_id
    where profile_id = p_profile_id;
  return saved.version + 1;
end;
$$;
revoke all on function public.save_creator_onboarding(uuid, integer, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.save_creator_onboarding(uuid, integer, jsonb, jsonb)
  to service_role;

-- Replace the creator's own calendar atomically from Studio.
create function public.replace_creator_busy_dates(p_listing_id uuid, p_days date[])
returns void language plpgsql security invoker set search_path = public as $$
begin
  perform 1 from public.creator_profiles
    where id = p_listing_id and profile_id = auth.uid() for update;
  if not found then
    raise exception 'Listing not found';
  end if;
  delete from public.creator_busy_dates where creator_id = p_listing_id
    and not (day = any(p_days));
  insert into public.creator_busy_dates (creator_id, day)
    select p_listing_id, day from unnest(p_days) as days(day)
    on conflict do nothing;
end;
$$;
revoke all on function public.replace_creator_busy_dates(uuid, date[]) from public, anon;
grant execute on function public.replace_creator_busy_dates(uuid, date[]) to authenticated;
