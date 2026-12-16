alter table public.creator_profiles add column availability_confirmed_at timestamptz;

-- Expand the public directory projection while preserving its listing rules.
create or replace view public.listed_creators with (security_invoker = true) as
select cp.* from public.creator_profiles cp
where cp.listing_status = 'published' and public.creator_is_listed(cp.id);

-- Attach the calendar in the same transaction as signup publication.
create function public.save_onboarding_availability()
returns trigger language plpgsql set search_path = public as $$
begin
  if jsonb_typeof(new.draft->'busyDates') = 'array' then
    insert into public.creator_busy_dates (creator_id, day)
      select new.listing_id, booked.day::date
      from jsonb_array_elements_text(new.draft->'busyDates') as booked(day)
      on conflict do nothing;
    update public.creator_profiles set availability_confirmed_at = now()
      where id = new.listing_id;
  end if;
  return new;
end;
$$;
revoke all on function public.save_onboarding_availability() from public, anon, authenticated;

create trigger creator_onboarding_availability
after update of listing_id on public.creator_onboarding
for each row when (old.listing_id is null and new.listing_id is not null)
execute function public.save_onboarding_availability();

-- A quick confirmation leaves the calendar intact. An edit must start from
-- the current confirmation so two open Studio sessions cannot overwrite each other.
create function public.confirm_creator_availability(
  p_listing_id uuid, p_confirmed_at timestamptz, p_days date[]
)
returns timestamptz language plpgsql security invoker set search_path = public as $$
declare
  previous_confirmation timestamptz;
  confirmed_at timestamptz;
begin
  select availability_confirmed_at into previous_confirmation
    from public.creator_profiles
    where id = p_listing_id and profile_id = auth.uid() and listing_status = 'published'
    for update;
  if not found then
    raise exception 'Listing not found';
  end if;
  if previous_confirmation is distinct from p_confirmed_at then
    return null;
  end if;
  if p_days is not null then
    perform public.replace_creator_busy_dates(p_listing_id, p_days);
  end if;
  update public.creator_profiles set availability_confirmed_at = clock_timestamp()
    where id = p_listing_id returning availability_confirmed_at into confirmed_at;
  return confirmed_at;
end;
$$;
revoke all on function public.confirm_creator_availability(uuid, timestamptz, date[]) from public, anon;
grant execute on function public.confirm_creator_availability(uuid, timestamptz, date[]) to authenticated;
