-- Client confirmation is independent of all legacy creator-issued invitations.
alter table public.inquiries add column client_confirmed_at timestamptz;
alter table public.reviews add column client_confirmed_at timestamptz;
revoke select (review_token) on public.inquiries from authenticated;
revoke update (updated_at, job_completed_at, review_token, review_token_expires_at) on public.inquiries from authenticated;
drop policy "Creators review own accepted inquiries" on public.inquiries;
drop function public.get_inquiry_for_review_token(text);
drop function public.submit_review_with_token(text, integer, text, boolean, text, text);
update public.inquiries set review_token = null, review_token_expires_at = null where review_token is not null;

update public.reviews set status = 'hidden' where status <> 'hidden';
update public.creator_profiles set rating_avg = 0, review_count = 0;
alter table public.reviews add constraint published_reviews_are_client_confirmed
  check (status <> 'published' or client_confirmed_at is not null);

-- Moderators may change visibility, but cannot manufacture confirmation.
revoke update on public.reviews from anon, authenticated;
grant update (status) on public.reviews to authenticated;
create unique index reviews_one_verified_client_review
  on public.reviews (inquiry_id) where client_confirmed_at is not null;

create function public.protect_creator_review_totals()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.rating_avg := 0;
      new.review_count := 0;
    else
      new.rating_avg := old.rating_avg;
      new.review_count := old.review_count;
    end if;
  end if;
  return new;
end;
$$;
create trigger protect_creator_review_totals_trg
  before insert or update of rating_avg, review_count on public.creator_profiles
  for each row execute function public.protect_creator_review_totals();

create function public.update_client_brief_review(
  p_id uuid, p_phone text, p_user_id uuid, p_action text, p_rating integer default null, p_body text default null
) returns text language plpgsql set search_path = public as $$
declare
  brief public.inquiries;
begin
  select * into brief from public.inquiries where id = p_id for update;
  if not found or brief.status <> 'accepted' or not brief.client_verified
     or p_phone is null or brief.client_whatsapp is distinct from p_phone
     or (brief.client_user_id is not null and brief.client_user_id is distinct from p_user_id)
     or exists (
       select 1 from public.creator_profiles cp
       join public.profiles p on p.id = cp.profile_id
       left join public.creator_onboarding o on o.profile_id = cp.profile_id
       where cp.id = brief.creator_id
         and (cp.profile_id = p_user_id or cp.profile_id = brief.client_user_id
           or p_phone in (public.normalized_creator_phone(p.phone), o.phone))
     ) then return 'not_allowed'; end if;

  if p_action = 'confirm_booking' then
    update public.inquiries set client_confirmed_at = now() where id = p_id and client_confirmed_at is null;
    return 'ok';
  end if;

  if p_action <> 'review' or brief.client_confirmed_at is null then return 'confirm_first'; end if;
  if p_rating is null or p_rating not between 1 and 5 or length(p_body) > 2000 then return 'invalid_review'; end if;
  if exists (select 1 from public.reviews where inquiry_id = p_id and client_confirmed_at is not null)
    then return 'already_reviewed'; end if;

  -- Reviews from different briefs still update the same rating totals.
  perform 1 from public.creator_profiles where id = brief.creator_id for update;
  -- Older rows sometimes have a unique inquiry constraint. Preserve their
  -- hidden content, but release that slot for the verified client's review.
  update public.reviews set inquiry_id = null where inquiry_id = p_id and client_confirmed_at is null;
  insert into public.reviews (creator_id, inquiry_id, client_name, rating, body, status, client_confirmed_at)
    values (brief.creator_id, p_id, brief.client_name, p_rating, nullif(trim(p_body), ''), 'published', brief.client_confirmed_at);
  return 'ok';
end;
$$;
revoke all on function public.update_client_brief_review(uuid, text, uuid, text, integer, text) from public, anon, authenticated;
grant execute on function public.update_client_brief_review(uuid, text, uuid, text, integer, text) to service_role;

alter table public.inquiries drop constraint if exists inquiries_status_check;
alter table public.inquiries add constraint inquiries_status_check check (status in ('pending', 'accepted', 'declined', 'expired'));

create function public.brief_has_expired(p_created timestamptz, p_event_date text)
returns boolean language sql stable set search_path = public as $$
  select p_created <= now() - interval '168 hours'
      or (p_event_date ~ '^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$'
          and p_event_date < to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD'));
$$;

update public.inquiries set status = 'expired', updated_at = now()
 where status = 'pending' and public.brief_has_expired(created_at, event_date);

create function public.enforce_brief_deadline()
returns trigger language plpgsql set search_path = public as $$
begin
  if old.status = 'pending' and new.status = 'accepted'
     and public.brief_has_expired(old.created_at, old.event_date) then
    raise exception 'BRIEF_EXPIRED';
  end if;
  return new;
end;
$$;
create trigger enforce_brief_deadline_trg before update of status on public.inquiries
for each row execute function public.enforce_brief_deadline();

create or replace function public.post_pending_brief_message(p_id uuid, p_sender text, p_body text)
returns boolean language plpgsql set search_path = public as $$
begin
  perform 1 from public.inquiries where id = p_id and status = 'pending'
    and not public.brief_has_expired(created_at, event_date) for update;
  if not found then return false; end if;
  insert into public.brief_messages (inquiry_id, sender, body) values (p_id, p_sender, p_body);
  return true;
end;
$$;

create index inquiries_creator_recent_idx on public.inquiries (creator_id, created_at desc);
create function public.enforce_creator_brief_flood_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Serialize inserts to this creator so simultaneous senders share one cap.
  perform pg_advisory_xact_lock(967424, hashtext(new.creator_id::text));
  if (select count(*) from public.inquiries
      where creator_id = new.creator_id and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'CREATOR_FLOOD_LIMIT';
  end if;
  if new.status = 'pending' and public.brief_has_expired(new.created_at, new.event_date) then
    raise exception 'BRIEF_EXPIRED';
  end if;
  return new;
end;
$$;
create trigger enforce_creator_brief_flood_limit_trg before insert on public.inquiries
for each row execute function public.enforce_creator_brief_flood_limit();
