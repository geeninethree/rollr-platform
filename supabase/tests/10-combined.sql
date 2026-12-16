-- Run against a disposable Supabase database after applying the migrations.
begin;

do $$
declare
  actor_id uuid := gen_random_uuid();
  owner_id uuid;
  owner_email text;
  listing_id uuid;
  duplicate_id uuid;
  client_id uuid := gen_random_uuid();
  brief_id uuid;
  old_order bigint;
  starts_at timestamptz;
  trial_ends timestamptz;
  existing_count integer;
  correct_to timestamptz := now() - interval '1 day';
  client_phone text := '918000111234';
begin
  insert into auth.users (id, email) values
    (actor_id, actor_id || '@example.invalid'), (client_id, client_id || '@example.invalid');
  update public.profiles set is_admin = true where id = actor_id;
  perform set_config('request.jwt.claim.sub', actor_id::text, true);
  select count(*) into existing_count from public.creator_publications;

  for i in 1..11 loop
    owner_id := gen_random_uuid();
    owner_email := owner_id || '@example.invalid';
    insert into auth.users (id, email) values (owner_id, owner_email);
    insert into public.creator_profiles (profile_id, listing_status, categories, pricing_packages)
      values (owner_id, 'published', array['Wedding'],
        '[{"name":"Wedding coverage","category":"Wedding","price":22000},
          {"name":"Deposit","category":"Wedding","price":12000},
          {"name":"Fashion session","category":"Fashion","price":9000}]')
      returning id, published_at, trial_ends_at into listing_id, starts_at, trial_ends;
    if trial_ends - starts_at is distinct from
        (case when existing_count + i <= 10 then interval '720 hours' else interval '360 hours' end)
      then raise exception 'Wrong trial length for publication %', existing_count + i; end if;
  end loop;

  select publication_order into old_order from public.creator_publications where creator_id = listing_id;
  update public.creator_profiles set listing_status = 'draft' where id = listing_id;
  perform public.admin_publish_creator(listing_id);
  if not exists (
    select 1 from public.creator_profiles cp join public.creator_publications p on p.creator_id = cp.id
    where cp.id = listing_id and cp.trial_ends_at = trial_ends and p.publication_order = old_order and cp.starting_price = 22000
  ) then raise exception 'Republishing or ineligible packages changed the listing'; end if;

  insert into auth.users (id, email, raw_user_meta_data)
    values (gen_random_uuid(), gen_random_uuid() || '@example.invalid', jsonb_build_object('full_name', owner_id::text))
    returning id into owner_id;
  insert into public.creator_profiles (profile_id, listing_status)
    values (owner_id, 'published') returning id into duplicate_id;
  if not exists (select 1 from public.creator_trial_reviews where creator_id = duplicate_id and listing_id = any(matched_ids))
    or exists (select 1 from public.creator_publications where creator_id = duplicate_id)
    then raise exception 'Duplicate trial did not go to review'; end if;
  if public.admin_publish_creator(duplicate_id, 'Confirmed separate team') is distinct from owner_id
    then raise exception 'Admin could not allow a genuine team'; end if;

  perform public.record_creator_payment(listing_id, now() + interval '30 days');
  perform public.correct_creator_payment(listing_id, correct_to, 'Recorded the wrong month');
  if not exists (
    select 1 from public.creator_payment_corrections where creator_id = listing_id and changed_by = actor_id
      and old_paid_until > now() and new_paid_until = correct_to and reason = 'Recorded the wrong month'
  ) then raise exception 'Shortened payment was not audited'; end if;

  insert into public.inquiries (creator_id, creator_name, client_name, client_whatsapp, client_user_id,
    client_verified, brief_type, message, status)
    values (listing_id, 'Fixture creator', 'Verified client', client_phone, client_id, true, 'shoot', 'Fixture', 'accepted')
    returning id into brief_id;
  if public.update_client_brief_review(brief_id, client_phone, client_id, 'review', 5) <> 'confirm_first'
    or public.update_client_brief_review(brief_id, client_phone, actor_id, 'confirm_booking') <> 'not_allowed'
    then raise exception 'Review ownership or confirmation was bypassed'; end if;
  if public.update_client_brief_review(brief_id, client_phone, client_id, 'confirm_booking') <> 'ok'
    then raise exception 'Verified client could not confirm'; end if;
  if public.update_client_brief_review(brief_id, client_phone, client_id, 'review', 5) <> 'ok'
    then raise exception 'Verified client could not leave a review'; end if;
  if public.update_client_brief_review(brief_id, client_phone, client_id, 'review', 5) <> 'already_reviewed'
    then raise exception 'A second review was accepted'; end if;

  insert into public.inquiries (creator_id, creator_name, client_name, client_whatsapp, brief_type, message, status, created_at)
    values (listing_id, 'Fixture creator', 'Old client', '918000111235', 'shoot', 'Fixture', 'pending', now())
    returning id into brief_id;
  update public.inquiries set created_at = now() - interval '8 days' where id = brief_id;
  begin
    update public.inquiries set status = 'accepted' where id = brief_id;
    raise exception 'Stale brief was accepted';
  exception when raise_exception then
    if sqlerrm <> 'BRIEF_EXPIRED' then raise; end if;
  end;

  for i in 1..19 loop
    insert into public.inquiries (creator_id, creator_name, client_name, client_whatsapp, brief_type, message)
      values (listing_id, 'Fixture creator', 'Flood test', '91800500' || lpad(i::text, 4, '0'), 'shoot', 'Fixture');
  end loop;
  begin
    insert into public.inquiries (creator_id, creator_name, client_name, client_whatsapp, brief_type, message)
      values (listing_id, 'Fixture creator', 'Flood test', '918005000020', 'shoot', 'Fixture');
    raise exception 'The per-creator limit was bypassed';
  exception when raise_exception then
    if sqlerrm <> 'CREATOR_FLOOD_LIMIT' then raise; end if;
  end;
end;
$$;

rollback;
