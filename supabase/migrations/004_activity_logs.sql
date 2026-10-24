-- Daily activity / exercise energy expenditure logs (MET-based).
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  logged_on date not null default current_date,
  activity_key text not null,
  label text,
  duration_min int not null check (duration_min > 0 and duration_min <= 600),
  met numeric(4,2) not null,
  calories_burned int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists activity_logs_user_day_idx
  on public.activity_logs (user_id, logged_on desc);

alter table public.activity_logs enable row level security;

create policy "activity_logs_own"
  on public.activity_logs
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
