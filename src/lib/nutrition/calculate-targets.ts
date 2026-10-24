import type { ActivityLevel, Goal, Sex } from "@/lib/types";

export type CalculateTargetsInput = {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  goal: Goal;
  activityLevel: ActivityLevel;
  daysPerWeek: number;
  /** Weekly body-weight change as % (negative = loss). E.g. -0.5 */
  weeklyRatePct: number;
};

export type CalculatedTargets = {
  bmr: number;
  tdee: number;
  calories: number;
  protein: number;
  proteinMin: number;
  proteinMax: number;
  carbs: number;
  fat: number;
  waterMl: number;
  /** True when calorie floor was applied */
  floored: boolean;
  estimatedWeeks: number | null;
  targetWeightKg?: number;
};

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

const ACTIVITY_ORDER: ActivityLevel[] = [
  "sedentary",
  "light",
  "moderate",
  "active",
];

/** ~7700 kcal ≈ 1 kg body mass (planning heuristic). */
const KCAL_PER_KG = 7700;

export function ageFromBirthYear(birthYear: number, now = new Date()): number {
  return Math.max(15, Math.min(100, now.getFullYear() - birthYear));
}

export function mifflinStJeorBmr(
  sex: Sex,
  weightKg: number,
  heightCm: number,
  age: number,
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(sex === "male" ? base + 5 : base - 161);
}

export function resolveActivityMultiplier(
  activityLevel: ActivityLevel,
  daysPerWeek: number,
): number {
  let level = activityLevel;
  if (daysPerWeek >= 4) {
    const idx = ACTIVITY_ORDER.indexOf(level);
    if (idx < ACTIVITY_ORDER.length - 1) {
      level = ACTIVITY_ORDER[idx + 1]!;
    }
  }
  return ACTIVITY_MULTIPLIERS[level];
}

/**
 * Evidence-informed range for active adults. This is deliberately a range:
 * body weight, goal, training load and lean mass do not justify pretending
 * that one exact gram value is measured fact.
 */
/** ISSN / ACSM-aligned range for active adults (g/kg/day). */
const PROTEIN_MIN_PER_KG = 1.4;
const PROTEIN_MAX_PER_KG = 2.2;

function fatPercent(goal: Goal): number {
  switch (goal) {
    case "fat_loss":
      return 0.25;
    default:
      return 0.28;
  }
}

function calorieFloor(sex: Sex): number {
  return sex === "female" ? 1200 : 1500;
}

/**
 * Default weekly rate (%) from goal when user hasn't picked one yet.
 */
export function defaultWeeklyRatePct(goal: Goal): number {
  switch (goal) {
    case "fat_loss":
      return -0.5;
    case "muscle":
      return 0.25;
    case "strength":
      return 0.15;
    default:
      return 0;
  }
}

export function estimateWeeksToGoal(
  currentKg: number,
  targetKg: number,
  weeklyRatePct: number,
): number | null {
  if (!weeklyRatePct || !targetKg || currentKg <= 0) return null;
  const delta = targetKg - currentKg;
  if (Math.sign(delta) !== Math.sign(weeklyRatePct) && Math.abs(delta) > 0.3) {
    // Rate direction vs target mismatch — still estimate with absolute rate
  }
  const weeklyKg = Math.abs((weeklyRatePct / 100) * currentKg);
  if (weeklyKg < 0.01) return null;
  return Math.max(1, Math.ceil(Math.abs(delta) / weeklyKg));
}

export function calculateTargets(
  input: CalculateTargetsInput & { targetWeightKg?: number },
): CalculatedTargets {
  const {
    sex,
    age,
    heightCm,
    weightKg,
    goal,
    activityLevel,
    daysPerWeek,
    weeklyRatePct,
    targetWeightKg,
  } = input;

  const bmr = mifflinStJeorBmr(sex, weightKg, heightCm, age);
  const tdee = Math.round(
    bmr * resolveActivityMultiplier(activityLevel, daysPerWeek),
  );

  // general / maintain → near-zero rate
  const rate =
    goal === "general" ? 0 : weeklyRatePct;

  const dailyAdj = (rate / 100) * weightKg * (KCAL_PER_KG / 7);
  let calories = Math.round(tdee + dailyAdj);

  const floor = calorieFloor(sex);
  let floored = false;
  if (calories < floor) {
    calories = floor;
    floored = true;
  }

  const proteinMin = Math.round(PROTEIN_MIN_PER_KG * weightKg);
  const proteinMax = Math.round(PROTEIN_MAX_PER_KG * weightKg);
  const protein = Math.round(((proteinMin + proteinMax) / 2) / 5) * 5;
  const fatCals = calories * fatPercent(goal);
  let fat = Math.round(fatCals / 9);
  const fatFloor = Math.round(0.6 * weightKg);
  if (fat < fatFloor) fat = fatFloor;

  const remaining = calories - protein * 4 - fat * 9;
  const carbs = Math.max(0, Math.round(remaining / 4));

  const waterMl = Math.round(Math.max(2000, Math.min(5000, weightKg * 33)));

  return {
    bmr,
    tdee,
    calories,
    protein,
    proteinMin,
    proteinMax,
    carbs,
    fat,
    waterMl,
    floored,
    estimatedWeeks: targetWeightKg
      ? estimateWeeksToGoal(weightKg, targetWeightKg, rate)
      : null,
    targetWeightKg,
  };
}

/** Unit helpers for onboarding / settings */
export function kgToLb(kg: number) {
  return Math.round(kg * 2.20462 * 10) / 10;
}
export function lbToKg(lb: number) {
  return Math.round((lb / 2.20462) * 10) / 10;
}
export function cmToIn(cm: number) {
  return Math.round((cm / 2.54) * 10) / 10;
}
export function inToCm(inches: number) {
  return Math.round(inches * 2.54 * 10) / 10;
}
