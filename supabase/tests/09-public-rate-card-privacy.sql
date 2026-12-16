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

  select * into preview from public.get_public_rate_card_for_creator(owner_id);
  if not found or preview.public_token is not null or preview.title <> 'Sample packages' then
    raise exception 'Active listing must show a preview without the share token';
  end if;
  if not exists (select from public.get_rate_card_by_token(share_token)) then
    raise exception 'Explicitly shared rate card must still open';
  end if;

  update public.creator_profiles set trial_ends_at = now() where id = listing_id;
  if exists (select from public.get_public_rate_card_for_creator(owner_id)) then
    raise exception 'Expired listing must not show a public rate card preview';
  end if;

  update public.creator_profiles
    set listing_status = 'draft', trial_ends_at = now() + interval '15 days'
    where id = listing_id;
  if exists (select from public.get_public_rate_card_for_creator(owner_id)) then
    raise exception 'Unpublished listing must not show a public rate card preview';
  end if;
end;
$$;

rollback;
