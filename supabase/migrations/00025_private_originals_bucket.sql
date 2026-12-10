-- Private bucket for untouched original uploads (Supabase fallback; R2 is the default).
-- No policies on purpose: only the service role (server upload route) can read or write.
insert into storage.buckets (id, name, public, file_size_limit)
values ('originals', 'originals', false, 26214400)
on conflict (id) do update set public = false;
