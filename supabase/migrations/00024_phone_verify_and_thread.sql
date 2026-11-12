-- 00024 Client WhatsApp click-to-verify + text-only brief thread.

-- ── Phone verifications (service role only) ─────────────────────────────
create table if not exists public.phone_verifications (
  id uuid primary key default gen_random_uuid(),
  phone text not null,                 -- digits only, with country code
  name text,
  code text not null,                  -- 6 digits, shown in the wa.me prefill
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '15 minutes',
  verified_at timestamptz,
  attempts int not null default 0
);
create index if not exists phone_verifications_phone_idx on public.phone_verifications (phone, created_at desc);
alter table public.phone_verifications enable row level security; -- no policies

-- ── Brief thread (text only) ────────────────────────────────────────────
create table if not exists public.brief_messages (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries(id) on delete cascade,
  sender text not null check (sender in ('client', 'creator')),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists brief_messages_inquiry_idx on public.brief_messages (inquiry_id, created_at);
alter table public.brief_messages enable row level security;

-- Creator (listing owner) reads + writes as 'creator'.
drop policy if exists "Thread: creator reads" on public.brief_messages;
create policy "Thread: creator reads" on public.brief_messages for select to authenticated
  using (exists (select 1 from inquiries i join creator_profiles cp on cp.id = i.creator_id
                 where i.id = inquiry_id and cp.profile_id = auth.uid()));
drop policy if exists "Thread: creator writes" on public.brief_messages;
create policy "Thread: creator writes" on public.brief_messages for insert to authenticated
  with check (sender = 'creator' and exists (
    select 1 from inquiries i join creator_profiles cp on cp.id = i.creator_id
     where i.id = inquiry_id and cp.profile_id = auth.uid() and i.status <> 'declined'));
-- Signed-in client who sent the brief.
drop policy if exists "Thread: client reads" on public.brief_messages;
create policy "Thread: client reads" on public.brief_messages for select to authenticated
  using (exists (select 1 from inquiries i where i.id = inquiry_id and i.client_user_id = auth.uid()));
drop policy if exists "Thread: client writes" on public.brief_messages;
create policy "Thread: client writes" on public.brief_messages for insert to authenticated
  with check (sender = 'client' and exists (
    select 1 from inquiries i where i.id = inquiry_id and i.client_user_id = auth.uid()
      and i.status <> 'declined'));
-- No update/delete policies: messages are immutable.

-- Clients without an account use the secret thread_token via these RPCs.
create or replace function public.thread_by_token(p_token text)
returns table (inquiry_id uuid, creator_name text, client_name text, status text,
               category text, event_date text, messages jsonb)
language sql stable security definer set search_path = public as $$
  select i.id, i.creator_name, i.client_name, i.status, i.category, i.event_date,
         coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'sender', m.sender,
                   'body', m.body, 'created_at', m.created_at) order by m.created_at)
                     from brief_messages m where m.inquiry_id = i.id), '[]'::jsonb)
    from inquiries i where i.thread_token = p_token and length(p_token) >= 24;
$$;
revoke all on function public.thread_by_token(text) from public;
grant execute on function public.thread_by_token(text) to anon, authenticated;

create or replace function public.thread_post_by_token(p_token text, p_body text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_inq uuid; v_status text; v_id uuid; n int;
begin
  select id, status into v_inq, v_status from inquiries
   where thread_token = p_token and length(p_token) >= 24;
  if v_inq is null then raise exception 'THREAD_NOT_FOUND'; end if;
  if v_status = 'declined' then raise exception 'THREAD_CLOSED'; end if;
  select count(*) into n from brief_messages
   where inquiry_id = v_inq and sender = 'client' and created_at > now() - interval '1 hour';
  if n >= 20 then raise exception 'RATE_LIMIT'; end if;
  insert into brief_messages (inquiry_id, sender, body)
  values (v_inq, 'client', left(trim(p_body), 2000)) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.thread_post_by_token(text, text) from public;
grant execute on function public.thread_post_by_token(text, text) to anon, authenticated;
