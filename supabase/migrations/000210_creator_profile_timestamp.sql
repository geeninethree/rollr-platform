-- Supply the column before 00022 runs its publication backfill. The backfill
-- uses an existing updated_at value when available and falls back to now().
alter table public.creator_profiles
  add column if not exists updated_at timestamptz;
