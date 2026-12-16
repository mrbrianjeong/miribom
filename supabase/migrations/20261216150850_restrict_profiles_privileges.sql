-- This project's default privileges grant ALL on new public tables to anon and
-- authenticated, which let a user rewrite their own email and created_at.
-- Reset to least privilege: authenticated may read and edit only display_name.

revoke all on table public.profiles from anon, authenticated;

grant select on table public.profiles to authenticated;
grant update (display_name) on table public.profiles to authenticated;
