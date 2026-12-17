-- The signed-in user's own birth input, one row per user, owner-only.
-- Acquaintance input is never stored (docs/decisions/fortune-subject-data.md).
-- Results are not stored: the engine is deterministic, so the result is recomputed from this input.

create table public.self_fortune_inputs (
  user_id uuid not null primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  calendar text not null check (calendar in ('solar', 'lunar')),
  -- Kept as typed (YYYY-MM-DD). A lunar date like 02-30 is not a valid SQL date, so this is text.
  birth_date text not null check (birth_date ~ '^\d{4}-\d{2}-\d{2}$'),
  is_leap_month boolean not null default false,
  -- HH:mm wall-clock time, null when unknown.
  birth_time text check (birth_time ~ '^([01]\d|2[0-3]):[0-5]\d$'),
  gender text not null check (gender in ('남', '여')),
  birth_region text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.self_fortune_inputs enable row level security;

-- This project's default privileges grant ALL on new public tables; reset to least privilege.
revoke all on table public.self_fortune_inputs from anon, authenticated;
-- SELECT and INSERT on the table; UPDATE only on input columns (not user_id or timestamps).
grant select, insert, update (name, calendar, birth_date, is_leap_month, birth_time, gender, birth_region)
  on table public.self_fortune_inputs to authenticated;

create policy "Users can view their own fortune input"
  on public.self_fortune_inputs for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own fortune input"
  on public.self_fortune_inputs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own fortune input"
  on public.self_fortune_inputs for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create function public.handle_self_fortune_input_updated()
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

revoke execute on function public.handle_self_fortune_input_updated() from public, anon, authenticated;

create trigger on_self_fortune_input_updated
  before update on public.self_fortune_inputs
  for each row execute function public.handle_self_fortune_input_updated();
