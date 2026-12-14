-- Allow full-size originals through Supabase signed uploads.
update storage.buckets
set file_size_limit = 40000000
where id = 'originals' and public = false;
