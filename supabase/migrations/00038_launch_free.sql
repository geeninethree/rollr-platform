begin;

create table public.app_settings (
  singleton boolean primary key default true check (singleton),
  launch_free boolean not null default false
);

alter table public.app_settings enable row level security;
revoke all on table public.app_settings from public, anon, authenticated;
insert into public.app_settings (launch_free) values (true);

-- Expose only the launch flag to visitors. A missing row uses paid gating.
create function public.is_launch_free()
returns boolean language sql stable security definer set search_path = pg_catalog as $$
  select coalesce(
    (select s.launch_free from public.app_settings s where s.singleton),
    false
  );
$$;
revoke all on function public.is_launch_free() from public;
grant execute on function public.is_launch_free() to anon, authenticated, service_role;

-- The directory view, enquiry insert trigger and public rate-card RPC use this rule.
-- CREATE OR REPLACE preserves the existing owner and grants.
create or replace function public.creator_is_listed(creator_id uuid)
returns boolean language sql stable set search_path = public as $$
  select exists (
    select 1 from public.creator_profiles cp
    cross join lateral (values (greatest(cp.trial_ends_at, cp.paid_until))) term(ended_at)
    where cp.id = creator_id and cp.listing_status = 'published'
      and (public.is_launch_free()
        or cp.trial_ends_at > now()
        or (cp.sub_status = 'active' and cp.paid_until > now())
        -- Match GRACE_DAYS in lib/plans.ts using elapsed hours across time zones.
        or (term.ended_at <= now() and term.ended_at + interval '48 hours' > now()))
  );
$$;

commit;
