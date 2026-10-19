-- CylleneFitness initial schema
-- Run in Supabase SQL Editor once.

create extension if not exists "pgcrypto";

-- Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  locale text not null default 'tr' check (locale in ('tr', 'en')),
  goal text check (goal in ('muscle', 'fat_loss', 'strength', 'general')),
  experience text check (experience in ('beginner', 'intermediate', 'advanced')),
  days_per_week int check (days_per_week between 1 and 7),
  height_cm numeric(5,1),
  onboarding_done boolean not null default false,
  unit_system text not null default 'metric' check (unit_system in ('metric', 'imperial')),
  active_program_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Body metrics
create table if not exists public.body_metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  recorded_at date not null default current_date,
  weight_kg numeric(5,2),
  height_cm numeric(5,1),
  waist_cm numeric(5,1),
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists body_metrics_user_date_idx on public.body_metrics (user_id, recorded_at desc);

-- Workout sessions
create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  program_id text,
  title text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  notes text
);
create index if not exists workout_sessions_user_idx on public.workout_sessions (user_id, started_at desc);

-- Set logs
create table if not exists public.set_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workout_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id text not null,
  set_number int not null,
  weight_kg numeric(6,2),
  reps int,
  completed boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists set_logs_session_idx on public.set_logs (session_id);
create index if not exists set_logs_user_exercise_idx on public.set_logs (user_id, exercise_id);

-- Personal records
create table if not exists public.personal_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id text not null,
  weight_kg numeric(6,2) not null,
  reps int not null,
  achieved_at timestamptz not null default now(),
  unique (user_id, exercise_id, weight_kg, reps)
);
create index if not exists pr_user_exercise_idx on public.personal_records (user_id, exercise_id);

-- Nutrition targets
create table if not exists public.nutrition_targets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  calories int not null default 2200,
  protein int not null default 160,
  carbs int not null default 220,
  fat int not null default 70,
  water_ml int not null default 3000,
  updated_at timestamptz not null default now()
);

-- Nutrition logs (practical macros / meal templates — no food search)
create table if not exists public.nutrition_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  logged_on date not null default current_date,
  meal_template_id text,
  label text,
  calories int not null default 0,
  protein int not null default 0,
  carbs int not null default 0,
  fat int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists nutrition_logs_user_day_idx on public.nutrition_logs (user_id, logged_on desc);

-- Water logs
create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  logged_on date not null default current_date,
  amount_ml int not null default 250,
  created_at timestamptz not null default now()
);
create index if not exists water_logs_user_day_idx on public.water_logs (user_id, logged_on);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, locale)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'locale', 'tr')
  );
  insert into public.nutrition_targets (user_id) values (new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.body_metrics enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.set_logs enable row level security;
alter table public.personal_records enable row level security;
alter table public.nutrition_targets enable row level security;
alter table public.nutrition_logs enable row level security;
alter table public.water_logs enable row level security;

create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);

create policy "body_metrics_own" on public.body_metrics for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "sessions_own" on public.workout_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "sets_own" on public.set_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "pr_own" on public.personal_records for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "nutrition_targets_own" on public.nutrition_targets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "nutrition_logs_own" on public.nutrition_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "water_logs_own" on public.water_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
