-- Only the briefs API creates inquiries. Existing owner actions can change
-- status, mark work complete and issue a review link.
drop policy if exists "Signed-in clients create own inquiry" on public.inquiries;
revoke insert, update on public.inquiries from anon, authenticated;
grant update (status, updated_at, job_completed_at, review_token, review_token_expires_at)
  on public.inquiries to authenticated;

-- Match the floor for the service requested, including legacy edit packages,
-- and take the creator name from the listing before notifying either party.
create or replace function public.trg_inquiry_fit_check()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_from numeric;
  v_max int;
  v_mode text := case when new.brief_type = 'edit' then 'edit' else 'shoot' end;
begin
  select coalesce(p.full_name, 'Creator'),
         coalesce((select min((pkg->>'price')::numeric)
                     from jsonb_array_elements(case when jsonb_typeof(cp.pricing_packages) = 'array'
                                                   then cp.pricing_packages else '[]'::jsonb end) pkg
                    where coalesce(pkg->>'mode', 'shoot') in (v_mode, 'both')
                      and (pkg->>'price') ~ '^[1-9][0-9]*(\.[0-9]+)?$'),
                  case when v_mode = 'edit' then cp.edit_starting_price else cp.starting_price end, 0)
    into new.creator_name, v_from
    from creator_profiles cp join profiles p on p.id = cp.profile_id
   where cp.id = new.creator_id;
  if not found then raise exception 'CREATOR_NOT_FOUND'; end if;
  v_max := case new.budget_band
    when 'u10k' then 10000 when 'u25k' then 25000
    when 'u50k' then 50000 when 'u1l' then 100000 else null end;
  if v_from > v_max then
    raise exception 'BUDGET_BELOW_STARTS_FROM';
  end if;
  if new.event_date ~ '^\d{4}-\d{2}-\d{2}$' and exists (
    select 1 from creator_busy_dates b
     where b.creator_id = new.creator_id and b.day = new.event_date::date
  ) then
    raise exception 'CREATOR_BUSY_ON_DATE';
  end if;
  return new;
end;
$$;

-- Existing users and the sign-up trigger still create profiles, with privileged
-- columns filled by database defaults. Existing admin updates remain permitted.
revoke insert on public.profiles from authenticated;
grant insert (id, full_name, email, phone, avatar_url, role, updated_at)
  on public.profiles to authenticated;

-- Published reviews include a copy of the reviewer's private brief email.
revoke select on public.reviews from anon, authenticated;
grant select (id, creator_id, inquiry_id, client_name, rating, body,
              is_success_story, success_quote, status, created_at)
  on public.reviews to anon, authenticated;

-- The admin waitlist workflow can match by email without making it selectable.
create function public.activate_recruiter_by_email(p_email text)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_rollr_admin() then
    raise exception 'NOT_ADMIN';
  end if;
  update public.profiles
     set role = 'recruiter', recruiter_sub_status = 'active', updated_at = now()
   where lower(email) = lower(trim(p_email));
  return found;
end;
$$;
revoke all on function public.activate_recruiter_by_email(text) from public, anon;
grant execute on function public.activate_recruiter_by_email(text) to authenticated;

-- Claim only a recent signup and use its stored details for the email.
alter table public.waitlist_signups add column notified_at timestamptz;
drop policy "Waitlist: insert pending only" on public.waitlist_signups;
create policy "Waitlist: insert pending only" on public.waitlist_signups
  for insert to anon, authenticated
  with check (status = 'pending' and admin_notes is null and notified_at is null);

create function public.claim_waitlist_notification(p_id uuid)
returns table (full_name text, email text, phone text, role text,
               primary_category text, notes text)
language sql security definer set search_path = public as $$
  update public.waitlist_signups w set notified_at = now()
   where w.id = p_id and w.notified_at is null
     and w.created_at > now() - interval '15 minutes'
  returning w.full_name, w.email, w.phone, w.role, w.primary_category, w.notes;
$$;
revoke all on function public.claim_waitlist_notification(uuid) from public, anon, authenticated;
grant execute on function public.claim_waitlist_notification(uuid) to service_role;

-- All current image uploads go through the authenticated processing route.
-- Preserve access to existing media and the owner's ability to remove it.
drop policy if exists "Users upload own avatars" on storage.objects;
drop policy if exists "Users update own avatars" on storage.objects;
drop policy if exists "Users upload own covers" on storage.objects;
drop policy if exists "Users update own covers" on storage.objects;
drop policy if exists "Users upload own portfolio" on storage.objects;
drop policy if exists "Users update own portfolio" on storage.objects;
