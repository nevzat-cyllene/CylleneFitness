-- Profile fields for personalized targets + nutrition audit columns

alter table public.profiles
  add column if not exists sex text check (sex in ('male', 'female')),
  add column if not exists birth_year int check (birth_year between 1920 and 2015),
  add column if not exists activity_level text check (
    activity_level in ('sedentary', 'light', 'moderate', 'active')
  ),
  add column if not exists target_weight_kg numeric(5,2),
  add column if not exists weekly_rate_pct numeric(4,2);

alter table public.nutrition_targets
  add column if not exists source text not null default 'calculated'
    check (source in ('calculated', 'manual')),
  add column if not exists bmr int,
  add column if not exists tdee int;
