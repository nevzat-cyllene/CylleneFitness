export type Locale = "tr" | "en";

export type MuscleGroup =
  | "chest"
  | "back"
  | "shoulders"
  | "biceps"
  | "triceps"
  | "legs"
  | "glutes"
  | "core"
  | "full_body";

export type Equipment = "dumbbell" | "bodyweight" | "bench" | "pullup_bar";

export type Difficulty = "beginner" | "intermediate" | "advanced";

export type MovementPattern =
  | "press"
  | "row"
  | "curl"
  | "raise"
  | "squat"
  | "hinge"
  | "lunge"
  | "crunch"
  | "plank"
  | "fly"
  | "kickback"
  | "carry";

export type Goal = "muscle" | "fat_loss" | "strength" | "general";
export type Experience = "beginner" | "intermediate" | "advanced";
export type Sex = "male" | "female";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active";
export type NutritionSource = "calculated" | "manual";

export interface MuscleActivationScore {
  muscle: MuscleGroup;
  /** 0–10 from published %MVIC (see emg-evidence). */
  score: number;
  max: 10;
  /** %MVIC reported in the cited study (for transparency). */
  mvic_pct: number;
  evidenceIds: string[];
}

export interface Exercise {
  id: string;
  slug: string;
  name_tr: string;
  name_en: string;
  muscle_group: MuscleGroup;
  secondary_muscles?: MuscleGroup[];
  equipment: Equipment[];
  difficulty: Difficulty;
  pattern: MovementPattern;
  instructions_tr: string[];
  instructions_en: string[];
  cues_tr: string[];
  cues_en: string[];
  demo_mp4_url?: string;
  gif_url?: string;
  poster_hue: number;
  /** Only present when peer-reviewed EMG data exists for this movement. */
  muscle_activation?: MuscleActivationScore[];
}

export interface ProgramDay {
  day: number;
  title_tr: string;
  title_en: string;
  focus: MuscleGroup[];
  exerciseIds: string[];
  sets: number;
  reps: string;
  restSec: number;
}

export interface Program {
  id: string;
  slug: string;
  name_tr: string;
  name_en: string;
  description_tr: string;
  description_en: string;
  daysPerWeek: number;
  level: Difficulty;
  days: ProgramDay[];
}

export interface MealTemplate {
  id: string;
  name_tr: string;
  name_en: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  tags: string[];
}

export interface Profile {
  id: string;
  display_name: string | null;
  locale: Locale;
  goal: Goal | null;
  experience: Experience | null;
  days_per_week: number | null;
  height_cm: number | null;
  sex: Sex | null;
  birth_year: number | null;
  activity_level: ActivityLevel | null;
  target_weight_kg: number | null;
  weekly_rate_pct: number | null;
  onboarding_done: boolean;
  unit_system: "metric" | "imperial";
  active_program_id: string | null;
}

export interface NutritionTarget {
  user_id: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  water_ml: number;
  source: NutritionSource;
  bmr: number | null;
  tdee: number | null;
  updated_at?: string;
}

export interface BodyMetric {
  id: string;
  user_id: string;
  recorded_at: string;
  weight_kg: number | null;
  height_cm: number | null;
  waist_cm: number | null;
  notes: string | null;
}

export interface SetLog {
  id: string;
  session_id: string;
  exercise_id: string;
  set_number: number;
  weight_kg: number | null;
  reps: number | null;
  completed: boolean;
  created_at: string;
}

export interface WorkoutSession {
  id: string;
  user_id: string;
  program_id: string | null;
  title: string;
  started_at: string;
  finished_at: string | null;
  notes: string | null;
}
