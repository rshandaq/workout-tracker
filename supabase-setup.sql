-- Run once in the NEW Supabase project: SQL Editor -> New query -> paste -> Run.
create table public.workouts (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id bigint not null,
  data jsonb,                              -- the workout; null once deleted
  deleted boolean not null default false,  -- kept so other devices learn about the delete
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.workouts enable row level security;

-- Visitors who are not signed in get nothing.
revoke all on public.workouts from anon;
grant select, insert, update on public.workouts to authenticated;

-- A signed-in user can only see and change their own rows.
create policy "read own" on public.workouts for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "add own" on public.workouts for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "change own" on public.workouts for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
