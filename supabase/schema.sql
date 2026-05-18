-- FitTrack Simples - schema inicial para Supabase
-- Cole este SQL no Supabase SQL Editor e execute uma vez.

create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  age integer,
  sex text,
  height_cm numeric(6,2),
  current_weight_kg numeric(6,2),
  body_fat_percent numeric(5,2),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  split_code text,
  sort_order integer not null default 1,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  muscle text not null,
  muscle_group text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  sets integer,
  reps text,
  reference_load numeric(7,2),
  sort_order integer not null default 1,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.exercise_substitutions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  substitute_id uuid not null references public.exercises(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now(),
  constraint exercise_substitutions_not_same check (exercise_id <> substitute_id)
);

create table if not exists public.weekly_routine (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  workout_id uuid not null references public.workouts(id) on delete cascade,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, day_of_week)
);

create table if not exists public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_id uuid not null references public.workouts(id) on delete cascade,
  date date not null,
  notes text,
  created_at timestamptz not null default now(),
  unique (user_id, date)
);

create table if not exists public.exercise_load_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  workout_log_id uuid references public.workout_logs(id) on delete set null,
  load numeric(7,2) not null,
  sets integer,
  reps text,
  date date not null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('frequency', 'water', 'cardio', 'weight', 'body_fat', 'calories')),
  title text not null,
  target_value numeric(10,2) not null,
  unit text not null,
  period text not null default 'weekly' check (period in ('daily', 'weekly', 'monthly', 'free')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  water_ml integer,
  cardio_minutes integer,
  calories integer,
  checklist_water boolean not null default false,
  checklist_cardio boolean not null default false,
  checklist_calories boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);

create table if not exists public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  weight_kg numeric(6,2),
  body_fat_percent numeric(5,2),
  bmi numeric(5,2),
  notes text,
  created_at timestamptz not null default now(),
  unique (user_id, date)
);

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_workouts_updated_at on public.workouts;
create trigger set_workouts_updated_at
before update on public.workouts
for each row execute function public.set_updated_at();

drop trigger if exists set_daily_logs_updated_at on public.daily_logs;
create trigger set_daily_logs_updated_at
before update on public.daily_logs
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.workouts enable row level security;
alter table public.exercises enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.exercise_substitutions enable row level security;
alter table public.weekly_routine enable row level security;
alter table public.workout_logs enable row level security;
alter table public.exercise_load_logs enable row level security;
alter table public.goals enable row level security;
alter table public.daily_logs enable row level security;
alter table public.body_measurements enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "workouts_all_own" on public.workouts;
create policy "workouts_all_own" on public.workouts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "exercises_all_own" on public.exercises;
create policy "exercises_all_own" on public.exercises for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "workout_exercises_select_own" on public.workout_exercises;
create policy "workout_exercises_select_own" on public.workout_exercises
for select using (
  exists (
    select 1 from public.workouts
    where workouts.id = workout_exercises.workout_id
    and workouts.user_id = auth.uid()
  )
);

drop policy if exists "workout_exercises_insert_own" on public.workout_exercises;
create policy "workout_exercises_insert_own" on public.workout_exercises
for insert with check (
  exists (
    select 1 from public.workouts
    where workouts.id = workout_exercises.workout_id
    and workouts.user_id = auth.uid()
  )
);

drop policy if exists "workout_exercises_update_own" on public.workout_exercises;
create policy "workout_exercises_update_own" on public.workout_exercises
for update using (
  exists (
    select 1 from public.workouts
    where workouts.id = workout_exercises.workout_id
    and workouts.user_id = auth.uid()
  )
) with check (
  exists (
    select 1 from public.workouts
    where workouts.id = workout_exercises.workout_id
    and workouts.user_id = auth.uid()
  )
);

drop policy if exists "workout_exercises_delete_own" on public.workout_exercises;
create policy "workout_exercises_delete_own" on public.workout_exercises
for delete using (
  exists (
    select 1 from public.workouts
    where workouts.id = workout_exercises.workout_id
    and workouts.user_id = auth.uid()
  )
);

drop policy if exists "exercise_substitutions_all_own" on public.exercise_substitutions;
create policy "exercise_substitutions_all_own" on public.exercise_substitutions
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "weekly_routine_all_own" on public.weekly_routine;
create policy "weekly_routine_all_own" on public.weekly_routine
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "workout_logs_all_own" on public.workout_logs;
create policy "workout_logs_all_own" on public.workout_logs
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "exercise_load_logs_all_own" on public.exercise_load_logs;
create policy "exercise_load_logs_all_own" on public.exercise_load_logs
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "goals_all_own" on public.goals;
create policy "goals_all_own" on public.goals
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "daily_logs_all_own" on public.daily_logs;
create policy "daily_logs_all_own" on public.daily_logs
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "body_measurements_all_own" on public.body_measurements;
create policy "body_measurements_all_own" on public.body_measurements
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists workouts_user_id_idx on public.workouts(user_id);
create index if not exists exercises_user_id_idx on public.exercises(user_id);
create index if not exists workout_logs_user_date_idx on public.workout_logs(user_id, date desc);
create index if not exists daily_logs_user_date_idx on public.daily_logs(user_id, date desc);
create index if not exists body_measurements_user_date_idx on public.body_measurements(user_id, date asc);
