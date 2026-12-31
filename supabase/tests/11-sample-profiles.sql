-- Run against a disposable Supabase database after applying the migrations.
begin;

do $$
declare
  sample_owner uuid := gen_random_uuid();
  real_owner uuid := gen_random_uuid();
  sample_id uuid;
  real_id uuid;
  brief_id uuid;
begin
  insert into auth.users (id, email) values
    (sample_owner, sample_owner || '@example.invalid'),
    (real_owner, real_owner || '@example.invalid');
  insert into public.creator_profiles (profile_id, listing_status, is_sample)
    values (sample_owner, 'published', true) returning id into sample_id;
  insert into public.creator_profiles (profile_id, listing_status)
    values (real_owner, 'published') returning id into real_id;

  if (select is_sample from public.listed_creators where id = sample_id) is distinct from true
    or (select is_sample from public.listed_creators where id = real_id) is distinct from false
  then raise exception 'Directory excluded a fixture or returned the wrong flag'; end if;

  perform set_config('request.jwt.claim.sub', sample_owner::text, true);
  set local role authenticated;
  begin
    update public.creator_profiles set is_sample = false where id = sample_id;
    raise exception 'Listing owner could clear the sample flag';
  exception when insufficient_privilege then
    if sqlerrm <> 'SAMPLE_FLAG_RESTRICTED' then raise; end if;
  end;
  reset role;
  perform set_config('request.jwt.claim.sub', '', true);

  set local role service_role;
  begin
    insert into public.inquiries (creator_id, creator_name, client_name, client_whatsapp, brief_type, message)
      values (sample_id, 'Sample photographer', 'Test client', '918000991234', 'shoot', 'Test enquiry');
    raise exception 'Sample profile accepted a direct enquiry insert';
  exception when check_violation then
    if sqlerrm <> 'CREATOR_NOT_TAKING_BOOKINGS: SAMPLE_PROFILE' then raise; end if;
  end;

  insert into public.inquiries (creator_id, creator_name, client_name, client_whatsapp, brief_type, message)
    values (real_id, 'Real photographer', 'Test client', '918000991234', 'shoot', 'Test enquiry')
    returning id into brief_id;
  begin
    update public.inquiries set creator_id = sample_id where id = brief_id;
    raise exception 'An enquiry could be reassigned to a sample profile';
  exception when check_violation then
    if sqlerrm <> 'CREATOR_NOT_TAKING_BOOKINGS: SAMPLE_PROFILE' then raise; end if;
  end;

  update public.creator_profiles set is_sample = true where id = real_id;
  begin
    insert into public.brief_messages (inquiry_id, sender, body)
      values (brief_id, 'client', 'Test message');
    raise exception 'A historical sample enquiry accepted a message';
  exception when check_violation then
    if sqlerrm <> 'SAMPLE_PROFILE' then raise; end if;
  end;
  reset role;
end;
$$;

rollback;
