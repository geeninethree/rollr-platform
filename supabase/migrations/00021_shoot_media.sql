-- Videographers as a first-class category.
-- Photographers and videographers both use service_modes 'shoot';
-- shoot_media says which (or both). Editors stay service_modes 'edit'.
alter table public.creator_profiles
  add column if not exists shoot_media text[] not null default '{photo}';

alter table public.creator_profiles
  drop constraint if exists creator_profiles_shoot_media_check;
alter table public.creator_profiles
  add constraint creator_profiles_shoot_media_check
  check (shoot_media <@ array['photo','video']::text[] and cardinality(shoot_media) >= 1);

-- Backfill: listings whose tagline mentions film/video also shoot video.
update public.creator_profiles
   set shoot_media = array['photo','video']
 where shoot_media = '{photo}'
   and tagline ~* '(film|video|cinematic|reel)';
