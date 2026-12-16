-- Keep the old verified number for the trial review while giving new
-- verification sessions an explicit way to open a fresh signup.
alter table public.creator_onboarding add column retired_at timestamptz;
alter table public.creator_onboarding drop constraint creator_onboarding_pkey;
alter table public.creator_onboarding add primary key (profile_id);
create unique index creator_onboarding_active_phone
  on public.creator_onboarding (phone) where retired_at is null;

create function public.claim_creator_onboarding(p_phone text, p_profile_id uuid, p_previous_id uuid)
returns boolean language plpgsql set search_path = public as $$
declare
  active public.creator_onboarding;
begin
  perform pg_advisory_xact_lock(967425, hashtext(p_phone));
  select * into active from public.creator_onboarding where phone = p_phone and retired_at is null for update;
  if active.profile_id = p_profile_id then return true; end if;
  if active.profile_id is distinct from p_previous_id
     or (active.profile_id is not null and active.listing_id is null) then return false; end if;
  update public.creator_onboarding set retired_at = now() where profile_id = active.profile_id;
  insert into public.creator_onboarding (phone, profile_id) values (p_phone, p_profile_id);
  return true;
end;
$$;
revoke all on function public.claim_creator_onboarding(text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.claim_creator_onboarding(text, uuid, uuid) to service_role;
