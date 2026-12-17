-- Profiles: one row per auth user, owner-only access.
-- Follows Supabase's user-management profile pattern.

create table public.profiles (
  id uuid not null primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text check (char_length(display_name) <= 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.profiles.email is 'Copied from auth.users once at profile creation; not kept in sync.';

alter table public.profiles enable row level security;

-- Data API exposure: authenticated users may read their row and edit only display_name.
-- No anon access, no client insert (the trigger creates rows), no client delete.
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

create policy "Users can view their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Create a profile whenever an auth user is created.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- The database, not the app, moves updated_at forward; created_at stays fixed.
create function public.handle_profile_updated()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.created_at := old.created_at;
  return new;
end;
$$;

revoke execute on function public.handle_profile_updated() from public, anon, authenticated;

create trigger on_profile_updated
  before update on public.profiles
  for each row execute function public.handle_profile_updated();
