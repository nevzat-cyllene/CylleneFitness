import type { ActivityLevel, Experience, Goal, Sex } from "@/lib/types";
import {
  ageFromBirthYear,
  calculateTargets,
  defaultWeeklyRatePct,
} from "@/lib/nutrition/calculate-targets";

export type ProfileForRecalc = {
  sex: Sex | null;
  birth_year: number | null;
  height_cm: number | null;
  goal: Goal | null;
  activity_level: ActivityLevel | null;
  days_per_week: number | null;
  weekly_rate_pct: number | null;
  target_weight_kg: number | null;
  experience?: Experience | null;
};

/**
 * Recalculate nutrition targets from profile + current weight.
 * Returns null if required fields are missing.
 */
export function targetsFromProfile(
  profile: ProfileForRecalc,
  weightKg: number,
) {
  if (
    !profile.sex ||
    !profile.birth_year ||
    !profile.height_cm ||
    !profile.goal ||
    !profile.activity_level ||
    !profile.days_per_week ||
    weightKg <= 0
  ) {
    return null;
  }

  const weeklyRatePct =
    profile.goal === "general"
      ? 0
      : (profile.weekly_rate_pct ?? defaultWeeklyRatePct(profile.goal));

  return calculateTargets({
    sex: profile.sex,
    age: ageFromBirthYear(profile.birth_year),
    heightCm: profile.height_cm,
    weightKg,
    goal: profile.goal,
    activityLevel: profile.activity_level,
    daysPerWeek: profile.days_per_week,
    weeklyRatePct,
    targetWeightKg: profile.target_weight_kg ?? undefined,
  });
}
