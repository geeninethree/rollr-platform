begin;

create or replace function public.creator_is_listed(creator_id uuid)
returns boolean language sql stable set search_path = public as $$
  select exists (
    select 1 from public.creator_profiles cp
    cross join lateral (values (greatest(cp.trial_ends_at, cp.paid_until))) term(ended_at)
    where cp.id = creator_id and cp.listing_status = 'published'
      and (cp.trial_ends_at > now()
        or (cp.sub_status = 'active' and cp.paid_until > now())
        -- Match GRACE_DAYS in lib/plans.ts using elapsed hours across time zones.
        or (term.ended_at <= now() and term.ended_at + interval '48 hours' > now()))
  );
$$;

drop function public.is_launch_free();
drop table public.app_settings;

commit;
