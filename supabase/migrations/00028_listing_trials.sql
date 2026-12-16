-- Listing trials start at first publication. Reuse sub_status for actual
-- subscription status, clearing the legacy flag that simply meant published.
alter table public.creator_profiles
  add column trial_ends_at timestamptz,
  add column paid_until timestamptz;

-- Keep known publication times. Published rows without a recorded date
-- get their trial at migration time.
-- 360 hours is the launch trial length. Future publications use lib/plans.ts.
update public.creator_profiles
   set published_at = now()
 where listing_status = 'published' and published_at is null;

update public.creator_profiles
   set trial_ends_at = published_at + interval '360 hours',
       sub_status = 'inactive';

alter table public.creator_profiles
  add constraint published_trial_initialized check (
    listing_status <> 'published' or
    (published_at is not null and trial_ends_at is not null)
  );

-- Only the checked publication and payment functions can write these fields
-- through the authenticated API. Ordinary portfolio saves leave them alone.
create function public.protect_listing_access()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      if new.listing_status = 'published' then
        raise exception 'ADMIN_APPROVAL_REQUIRED';
      end if;
      new.published_at := null;
      new.trial_ends_at := null;
      new.sub_status := 'inactive';
      new.paid_until := null;
    else
      if new.listing_status = 'published' and old.listing_status is distinct from 'published' then
        raise exception 'ADMIN_APPROVAL_REQUIRED';
      end if;
      new.published_at := old.published_at;
      new.trial_ends_at := old.trial_ends_at;
      new.sub_status := old.sub_status;
      new.paid_until := old.paid_until;
    end if;
  end if;
  return new;
end;
$$;

create trigger protect_listing_access_trg
  before insert or update on public.creator_profiles
  for each row execute function public.protect_listing_access();

-- Keep the first publication on record when a creator unpublishes their work.
drop policy "Creator profiles: delete own" on public.creator_profiles;
create policy "Creator profiles: delete unpublished draft"
  on public.creator_profiles for delete to authenticated
  using (auth.uid() = profile_id and trial_ends_at is null and paid_until is null);

create function public.admin_publish_creator(p_creator_id uuid, p_trial_seconds integer)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_profile_id uuid;
begin
  if not public.is_rollr_admin() then
    raise exception 'NOT_ADMIN';
  end if;
  if p_trial_seconds is null or p_trial_seconds <= 0 then
    raise exception 'INVALID_TRIAL_LENGTH';
  end if;

  update public.creator_profiles
     set listing_status = 'published',
         published_at = coalesce(published_at, now()),
         trial_ends_at = coalesce(trial_ends_at,
           coalesce(published_at, now()) + make_interval(secs => p_trial_seconds))
   where id = p_creator_id
   returning profile_id into v_profile_id;

  if not found then raise exception 'CREATOR_NOT_FOUND'; end if;
  return v_profile_id;
end;
$$;

revoke all on function public.admin_publish_creator(uuid, integer) from public, anon;
grant execute on function public.admin_publish_creator(uuid, integer) to authenticated;

-- Payment adapter entry point. A future verified Razorpay webhook can call
-- this with the provider's paid-through timestamp via the service role.
-- Recording the same payment again cannot add time or shorten existing access.
create function public.record_creator_payment(p_creator_id uuid, p_paid_until timestamptz)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare
  v_paid_until timestamptz;
begin
  if not public.is_rollr_admin() and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'NOT_ADMIN';
  end if;
  if p_paid_until is null or not isfinite(p_paid_until) or p_paid_until <= now() then
    raise exception 'INVALID_PAID_UNTIL';
  end if;

  update public.creator_profiles
     set sub_status = 'active',
         paid_until = greatest(paid_until, p_paid_until)
   where id = p_creator_id and published_at is not null
   returning paid_until into v_paid_until;

  if not found then raise exception 'CREATOR_NOT_FOUND'; end if;
  return v_paid_until;
end;
$$;

revoke all on function public.record_creator_payment(uuid, timestamptz) from public, anon;
grant execute on function public.record_creator_payment(uuid, timestamptz) to authenticated, service_role;

create function public.creator_is_listed(creator_id uuid)
returns boolean language sql stable set search_path = public as $$
  select exists (
    select 1 from public.creator_profiles cp
    where cp.id = creator_id and cp.listing_status = 'published'
      and (cp.trial_ends_at > now()
        or (cp.sub_status = 'active' and cp.paid_until > now()))
  );
$$;

revoke all on function public.creator_is_listed(uuid) from public;
grant execute on function public.creator_is_listed(uuid) to anon, authenticated, service_role;

-- Existing public SELECT policies on both creator_profiles and profiles
-- call this helper, which only checks the caller's own admin flag.
grant execute on function public.is_rollr_admin() to anon;

-- Keep published profiles readable by direct link under existing RLS.
-- Directory, search and sitemap use this filtered view.
create view public.listed_creators with (security_invoker = true) as
select cp.* from public.creator_profiles cp
where cp.listing_status = 'published' and public.creator_is_listed(cp.id);

revoke all on public.listed_creators from public, anon, authenticated;
grant select on public.listed_creators to anon, authenticated, service_role;

-- Extend the existing brief trigger, including for service-role inserts.
create or replace function public.enforce_inquiry_published_creator()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  st text;
begin
  select listing_status into st from public.creator_profiles where id = new.creator_id;
  if not found then
    raise exception 'CREATOR_NOT_FOUND';
  end if;
  if st is distinct from 'published' then
    raise exception 'CREATOR_NOT_PUBLIC: This creator is not live on the directory yet.';
  end if;
  if not public.creator_is_listed(new.creator_id) then
    raise exception 'CREATOR_NOT_TAKING_BOOKINGS';
  end if;
  return new;
end;
$$;
