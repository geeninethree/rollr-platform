-- Run on a disposable local database with the migrations applied.
begin;

do $$
declare
  owner_id uuid := gen_random_uuid();
  listing_id uuid;
  share_token text;
  preview record;
begin
  insert into auth.users (id, email)
    values (owner_id, owner_id::text || '@example.invalid');
  insert into public.creator_profiles (profile_id, listing_status, published_at, trial_ends_at)
    values (owner_id, 'published', now(), now() + interval '15 days')
    returning id into listing_id;
  insert into public.rate_cards (creator_user_id, title, creator_name, creator_phone, status)
    values (owner_id, 'Sample packages', 'Sample creator', 'Sample phone', 'active')
    returning public_token into share_token;

  update public.creator_profiles set trial_ends_at = now() - interval '3 days' where id = listing_id;
  update public.app_settings set launch_free = true where singleton;

  set local role anon;
  if not public.creator_is_listed(listing_id)
    or not exists (select from public.listed_creators where id = listing_id)
    or has_table_privilege(current_user, 'public.app_settings', 'UPDATE, INSERT, DELETE, TRUNCATE')
    then raise exception 'Anonymous listing access or settings permissions are wrong'; end if;
  select * into preview from public.get_public_rate_card_for_creator(owner_id);
  if not found or preview.public_token is not null or preview.title <> 'Sample packages' then
    raise exception 'Active listing must show a preview without the share token';
  end if;
  reset role;
  set local role authenticated;
  if not public.creator_is_listed(listing_id)
    or has_table_privilege(current_user, 'public.app_settings', 'UPDATE, INSERT, DELETE, TRUNCATE')
    then raise exception 'Signed-in listing access or settings permissions are wrong'; end if;
  reset role;
  if not exists (select from public.get_rate_card_by_token(share_token)) then
    raise exception 'Explicitly shared rate card must still open';
  end if;

  insert into public.inquiries (creator_id, creator_name, client_name, client_whatsapp, brief_type, message)
    values (listing_id, 'Fixture', 'Fixture client', '918000111235', 'shoot', 'Fixture enquiry');

  update public.app_settings set launch_free = false where singleton;
  begin
    insert into public.inquiries (creator_id, creator_name, client_name, client_whatsapp, brief_type, message)
      values (listing_id, 'Fixture', 'Fixture client', '918000111236', 'shoot', 'Fixture enquiry');
    raise exception 'Expired listing received an enquiry with paid plans on';
  exception when raise_exception then
    if sqlerrm <> 'CREATOR_NOT_TAKING_BOOKINGS' then raise; end if;
  end;

  set local role anon;
  if public.creator_is_listed(listing_id) or exists (select from public.listed_creators where id = listing_id)
    then raise exception 'Expired listing appeared in the directory with paid plans on'; end if;
  if exists (select from public.get_public_rate_card_for_creator(owner_id)) then
    raise exception 'Expired listing must not show a public rate card preview';
  end if;

  reset role;
  update public.app_settings set launch_free = true where singleton;
  update public.creator_profiles
    set listing_status = 'draft', trial_ends_at = now() + interval '15 days'
    where id = listing_id;
  if exists (select from public.get_public_rate_card_for_creator(owner_id)) then
    raise exception 'Unpublished listing must not show a public rate card preview';
  end if;
  begin
    insert into public.inquiries (creator_id, creator_name, client_name, client_whatsapp, brief_type, message)
      values (listing_id, 'Fixture', 'Fixture client', '918000111237', 'shoot', 'Fixture enquiry');
    raise exception 'Unpublished listing received an enquiry during launch';
  exception when raise_exception then
    if sqlerrm not like 'CREATOR_NOT_PUBLIC:%' then raise; end if;
  end;
end;
$$;

rollback;
