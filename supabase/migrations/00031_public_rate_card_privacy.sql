-- A public package preview must not expose the key to the full rate card.
-- Keep the return columns compatible and leave intentionally shared links usable.
create or replace function public.get_public_rate_card_for_creator(p_user_id uuid)
returns table (
  id uuid, title text, creator_name text, creator_tagline text,
  packages jsonb, notes text, currency text, status text,
  public_token text, created_at timestamptz, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.title, r.creator_name, r.creator_tagline, r.packages,
         r.notes, r.currency, r.status, null::text, r.created_at, r.updated_at
    from public.rate_cards r
   where r.creator_user_id = p_user_id and r.status = 'active'
     and exists (
       select 1 from public.creator_profiles cp
        where cp.profile_id = p_user_id and public.creator_is_listed(cp.id)
     )
   order by r.updated_at desc nulls last, r.created_at desc
   limit 1;
$$;
