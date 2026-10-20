-- Store the evidence-informed protein range alongside the midpoint used for macros.
alter table public.nutrition_targets
  add column if not exists protein_min int,
  add column if not exists protein_max int;
