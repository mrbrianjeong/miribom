-- Premium reading credits: one row per user, counts only.
-- Nothing about the reading itself (input, prompt, LLM output) is ever stored here
-- (docs/decisions/fortune-subject-data.md).
--
-- Accounting model
--   granted  total credits ever given to the user. 10 on first access. A later payment or
--            referral reward adds to this column from a trusted server path (service role or a
--            new security definer function); clients never write it.
--   used     credits spent. Only ever increases, and only through commit_premium_credit().
--   pending  at most one in-flight reading per user. reserve -> (LLM call) -> commit | release.
--            A credit is spent only on commit, so a failed LLM call costs nothing.
--
-- All writes go through the functions below (security definer). Clients have no direct
-- insert/update/delete on the table, so a modified client cannot exceed `granted`.

create table public.premium_credits (
  user_id uuid not null primary key references auth.users (id) on delete cascade,
  granted integer not null default 10 check (granted >= 0),
  used integer not null default 0 check (used >= 0),
  -- Opaque token of the in-flight reading, null when idle. Only the server that reserved it knows it.
  pending_token uuid,
  pending_since timestamptz,
  last_used_at timestamptz,
  created_at timestamptz not null default now(),
  constraint premium_credits_used_within_granted check (used <= granted),
  constraint premium_credits_pending_pair check ((pending_token is null) = (pending_since is null))
);

alter table public.premium_credits enable row level security;

-- This project's default privileges grant ALL on new public tables; reset to least privilege.
revoke all on table public.premium_credits from anon, authenticated;
-- Read-only for the owner. Every write is a security definer function.
grant select (user_id, granted, used, last_used_at) on table public.premium_credits to authenticated;

create policy "Users can view their own premium credits"
  on public.premium_credits for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Remaining credits for the caller. Creates the row (10 credits) on first access.
create function public.get_premium_credits()
returns table (granted integer, used integer, remaining integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  insert into public.premium_credits (user_id) values (v_user) on conflict (user_id) do nothing;

  return query
    select c.granted, c.used, c.granted - c.used
    from public.premium_credits c
    where c.user_id = v_user;
end;
$$;

-- Holds one credit for a reading about to be generated. Nothing is spent yet.
--   status 'ok'        token is set; call commit_premium_credit(token) on success or
--                      release_premium_credit(token) on failure.
--   status 'exhausted' no credit left.
--   status 'busy'      another reading of this user is still in flight (stale ones expire after 3 minutes).
-- The row lock taken by the update makes concurrent requests serialize, so two requests can never
-- both reserve the last credit.
create function public.reserve_premium_credit()
returns table (status text, token uuid, remaining integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_token uuid := gen_random_uuid();
  v_granted integer;
  v_used integer;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  insert into public.premium_credits (user_id) values (v_user) on conflict (user_id) do nothing;

  update public.premium_credits c
     set pending_token = v_token,
         pending_since = now()
   where c.user_id = v_user
     and c.used < c.granted
     and (c.pending_token is null or c.pending_since < now() - interval '3 minutes')
  returning c.granted, c.used into v_granted, v_used;

  if found then
    return query select 'ok'::text, v_token, v_granted - v_used;
    return;
  end if;

  select c.granted, c.used into v_granted, v_used
  from public.premium_credits c
  where c.user_id = v_user;

  if v_used >= v_granted then
    return query select 'exhausted'::text, null::uuid, 0;
  else
    return query select 'busy'::text, null::uuid, v_granted - v_used;
  end if;
end;
$$;

-- Spends the reserved credit. Returns the remaining count, or null when the token is not the
-- caller's current reservation (already committed, released, expired or replaced).
create function public.commit_premium_credit(p_token uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_remaining integer;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  update public.premium_credits c
     set used = c.used + 1,
         pending_token = null,
         pending_since = null,
         last_used_at = now()
   where c.user_id = v_user
     and c.pending_token = p_token
     and c.used < c.granted
  returning c.granted - c.used into v_remaining;

  return v_remaining;
end;
$$;

-- Gives the reservation back without spending it. A wrong or stale token changes nothing,
-- and the function never lowers `used`, so it cannot be used to mint credits.
create function public.release_premium_credit(p_token uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  update public.premium_credits c
     set pending_token = null,
         pending_since = null
   where c.user_id = v_user
     and c.pending_token = p_token;
end;
$$;

-- New functions are executable by PUBLIC (and so anon) by default; allow signed-in users only.
revoke execute on function public.get_premium_credits() from public, anon, authenticated;
revoke execute on function public.reserve_premium_credit() from public, anon, authenticated;
revoke execute on function public.commit_premium_credit(uuid) from public, anon, authenticated;
revoke execute on function public.release_premium_credit(uuid) from public, anon, authenticated;

grant execute on function public.get_premium_credits() to authenticated;
grant execute on function public.reserve_premium_credit() to authenticated;
grant execute on function public.commit_premium_credit(uuid) to authenticated;
grant execute on function public.release_premium_credit(uuid) to authenticated;
