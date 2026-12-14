-- Use the app's ownership, contact masking and rate limits for every thread.
revoke all on function public.thread_by_token(text) from public, anon, authenticated;
revoke all on function public.thread_post_by_token(text, text) from public, anon, authenticated;
revoke all on public.brief_messages from anon, authenticated;

-- Only the server reads full briefs or changes status. Keep the existing
-- accepted-job review action available to the listing owner.
revoke select, update on public.inquiries from anon, authenticated;
revoke update (status) on public.inquiries from authenticated;
grant select (id, status, review_token) on public.inquiries to authenticated;
grant update (updated_at, job_completed_at, review_token, review_token_expires_at)
  on public.inquiries to authenticated;
drop policy "Creators update own inquiries" on public.inquiries;
create policy "Creators review own accepted inquiries" on public.inquiries
  for update to authenticated
  using (status = 'accepted' and exists (
    select 1 from public.creator_profiles
     where id = inquiries.creator_id and profile_id = auth.uid()
  ))
  with check (status = 'accepted');

create index if not exists inquiries_verified_phone_idx
  on public.inquiries (client_whatsapp, created_at desc) where client_verified;

-- Lock the brief so a message cannot commit after acceptance or decline.
create function public.post_pending_brief_message(p_id uuid, p_sender text, p_body text)
returns boolean language plpgsql set search_path = public as $$
begin
  perform 1 from public.inquiries where id = p_id and status = 'pending' for update;
  if not found then return false; end if;
  insert into public.brief_messages (inquiry_id, sender, body) values (p_id, p_sender, p_body);
  return true;
end;
$$;
revoke all on function public.post_pending_brief_message(uuid, text, text) from public, anon, authenticated;
grant execute on function public.post_pending_brief_message(uuid, text, text) to service_role;
