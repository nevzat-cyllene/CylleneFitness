"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouter } from "@/i18n/navigation";
import { toast } from "sonner";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { ActivityLevel, Experience, Goal, Sex } from "@/lib/types";
import {
  ageFromBirthYear,
  calculateTargets,
  cmToIn,
  defaultWeeklyRatePct,
  inToCm,
  kgToLb,
  lbToKg,
} from "@/lib/nutrition/calculate-targets";
import { suggestProgramId } from "@/lib/programs/suggest";

const STEPS = 6;

const LOSS_RATES = [-0.5, -0.75, -1] as const;
const GAIN_RATES = [0.15, 0.25, 0.5] as const;

export function OnboardingForm() {
  const t = useTranslations("onboarding");
  const tc = useTranslations("cta");
  const tCommon = useTranslations("common");
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);

  const [goal, setGoal] = useState<Goal>("muscle");
  const [sex, setSex] = useState<Sex>("male");
  const [birthYear, setBirthYear] = useState(1995);
  const [unitSystem, setUnitSystem] = useState<"metric" | "imperial">("metric");
  const [heightCm, setHeightCm] = useState(175);
  const [weightKg, setWeightKg] = useState(75);
  const [targetWeightKg, setTargetWeightKg] = useState(72);
  const [weeklyRatePct, setWeeklyRatePct] = useState(-0.5);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>("moderate");
  const [days, setDays] = useState(3);
  const [experience, setExperience] = useState<Experience>("beginner");

  const goals: Goal[] = ["muscle", "fat_loss", "strength", "general"];
  const levels: Experience[] = ["beginner", "intermediate", "advanced"];
  const activities: ActivityLevel[] = [
    "sedentary",
    "light",
    "moderate",
    "active",
  ];

  function applyGoalDefaults(next: Goal) {
    setGoal(next);
    const rate = defaultWeeklyRatePct(next);
    setWeeklyRatePct(rate);
    if (next === "fat_loss") {
      setTargetWeightKg(Math.round((weightKg - 3) * 10) / 10);
    } else if (next === "muscle" || next === "strength") {
      setTargetWeightKg(Math.round((weightKg + 2) * 10) / 10);
    } else {
      setTargetWeightKg(weightKg);
    }
  }

  const plan = useMemo(
    () =>
      calculateTargets({
        sex,
        age: ageFromBirthYear(birthYear),
        heightCm,
        weightKg,
        goal,
        activityLevel,
        daysPerWeek: days,
        weeklyRatePct: goal === "general" ? 0 : weeklyRatePct,
        targetWeightKg,
      }),
    [
      sex,
      birthYear,
      heightCm,
      weightKg,
      goal,
      activityLevel,
      days,
      weeklyRatePct,
      targetWeightKg,
    ],
  );

  const rateOptions =
    goal === "fat_loss"
      ? LOSS_RATES
      : goal === "general"
        ? ([0] as const)
        : GAIN_RATES;

  function canContinue(): boolean {
    if (step === 1) {
      return birthYear >= 1920 && birthYear <= new Date().getFullYear() - 15;
    }
    if (step === 2) {
      return heightCm >= 120 && heightCm <= 230 && weightKg >= 35 && weightKg <= 250;
    }
    if (step === 3) {
      return targetWeightKg >= 35 && targetWeightKg <= 250;
    }
    return true;
  }

  function next() {
    if (!canContinue()) {
      toast.error(t("validation"));
      return;
    }
    setStep((s) => Math.min(STEPS - 1, s + 1));
  }

  function back() {
    setStep((s) => Math.max(0, s - 1));
  }

  async function finish() {
    setLoading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error("Auth required");
      setLoading(false);
      return;
    }

    const programId = suggestProgramId(days, experience, goal);
    const rate = goal === "general" ? 0 : weeklyRatePct;

    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        goal,
        experience,
        days_per_week: days,
        sex,
        birth_year: birthYear,
        height_cm: heightCm,
        activity_level: activityLevel,
        target_weight_kg: targetWeightKg,
        weekly_rate_pct: rate,
        unit_system: unitSystem,
        active_program_id: programId,
        onboarding_done: true,
      })
      .eq("id", user.id);

    if (profileError) {
      toast.error(profileError.message);
      setLoading(false);
      return;
    }

    const { error: targetsError } = await supabase
      .from("nutrition_targets")
      .upsert({
        user_id: user.id,
        calories: plan.calories,
        protein: plan.protein,
        protein_min: plan.proteinMin,
        protein_max: plan.proteinMax,
        carbs: plan.carbs,
        fat: plan.fat,
        water_ml: plan.waterMl,
        source: "calculated",
        bmr: plan.bmr,
        tdee: plan.tdee,
        updated_at: new Date().toISOString(),
      });

    if (targetsError) {
      toast.error(targetsError.message);
      setLoading(false);
      return;
    }

    await supabase.from("body_metrics").insert({
      user_id: user.id,
      weight_kg: weightKg,
      height_cm: heightCm,
      recorded_at: new Date().toISOString().slice(0, 10),
    });

    toast.success(t("saved"));
    router.push("/dashboard");
    router.refresh();
  }

  const heightDisplay =
    unitSystem === "metric" ? heightCm : cmToIn(heightCm);
  const weightDisplay =
    unitSystem === "metric" ? weightKg : kgToLb(weightKg);
  const targetDisplay =
    unitSystem === "metric" ? targetWeightKg : kgToLb(targetWeightKg);

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted">
          {t("step", { current: step + 1, total: STEPS })}
        </p>
        <div className="mt-3 flex gap-1.5">
          {Array.from({ length: STEPS }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors",
                i <= step ? "bg-accent" : "bg-black/10",
              )}
            />
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6"
        >
          {step === 0 && (
            <>
              <header>
                <h1 className="font-display text-4xl text-accent-strong">
                  {t("title")}
                </h1>
                <p className="mt-2 text-sm text-muted">{t("subtitle")}</p>
              </header>
              <section>
                <p className="mb-3 text-sm font-semibold text-muted">{t("goal")}</p>
                <div className="grid grid-cols-2 gap-2">
                  {goals.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => applyGoalDefaults(g)}
                      className={cn(
                        "rounded-xl border px-3 py-4 text-left text-sm font-semibold transition",
                        goal === g
                          ? "border-accent bg-accent-soft text-accent-strong"
                          : "border-border bg-white/70 hover:border-accent/40",
                      )}
                    >
                      {t(`goals.${g}`)}
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}

          {step === 1 && (
            <>
              <header>
                <h1 className="font-display text-4xl text-accent-strong">
                  {t("aboutYou")}
                </h1>
                <p className="mt-2 text-sm text-muted">{t("aboutYouSub")}</p>
              </header>
              <section>
                <p className="mb-3 text-sm font-semibold text-muted">{t("sex")}</p>
                <div className="flex gap-2">
                  {(["male", "female"] as Sex[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSex(s)}
                      className={cn(
                        "flex-1 rounded-xl border px-3 py-3 text-sm font-semibold",
                        sex === s
                          ? "border-accent bg-accent-soft text-accent-strong"
                          : "border-border bg-white/70",
                      )}
                    >
                      {t(`sexOptions.${s}`)}
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <p className="mb-3 text-sm font-semibold text-muted">
                  {t("birthYear")}
                </p>
                <Input
                  type="number"
                  min={1920}
                  max={new Date().getFullYear() - 15}
                  value={birthYear}
                  onChange={(e) => setBirthYear(Number(e.target.value) || 1995)}
                />
              </section>
            </>
          )}

          {step === 2 && (
            <>
              <header>
                <h1 className="font-display text-4xl text-accent-strong">
                  {t("bodyTitle")}
                </h1>
                <p className="mt-2 text-sm text-muted">{t("bodySub")}</p>
              </header>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setUnitSystem("metric")}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-semibold",
                    unitSystem === "metric" ? "bg-accent text-white" : "bg-black/5",
                  )}
                >
                  {t("metric")}
                </button>
                <button
                  type="button"
                  onClick={() => setUnitSystem("imperial")}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-semibold",
                    unitSystem === "imperial"
                      ? "bg-accent text-white"
                      : "bg-black/5",
                  )}
                >
                  {t("imperial")}
                </button>
              </div>
              <section className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-semibold text-muted">
                    {t("height")} ({unitSystem === "metric" ? tCommon("cm") : "in"})
                  </p>
                  <Input
                    type="number"
                    inputMode="decimal"
                    value={heightDisplay}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!v) return;
                      setHeightCm(
                        unitSystem === "metric" ? v : inToCm(v),
                      );
                    }}
                  />
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold text-muted">
                    {t("weight")} ({unitSystem === "metric" ? tCommon("kg") : "lb"})
                  </p>
                  <Input
                    type="number"
                    inputMode="decimal"
                    value={weightDisplay}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!v) return;
                      const kg = unitSystem === "metric" ? v : lbToKg(v);
                      setWeightKg(kg);
                      if (goal === "general") setTargetWeightKg(kg);
                    }}
                  />
                </div>
              </section>
            </>
          )}

          {step === 3 && (
            <>
              <header>
                <h1 className="font-display text-4xl text-accent-strong">
                  {t("targetTitle")}
                </h1>
                <p className="mt-2 text-sm text-muted">{t("targetSub")}</p>
              </header>
              <section>
                <p className="mb-2 text-sm font-semibold text-muted">
                  {t("targetWeight")} (
                  {unitSystem === "metric" ? tCommon("kg") : "lb"})
                </p>
                <Input
                  type="number"
                  inputMode="decimal"
                  value={targetDisplay}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (!v) return;
                    setTargetWeightKg(
                      unitSystem === "metric" ? v : lbToKg(v),
                    );
                  }}
                />
              </section>
              {goal !== "general" && (
                <section>
                  <p className="mb-3 text-sm font-semibold text-muted">
                    {t("weeklyRate")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {rateOptions.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setWeeklyRatePct(r)}
                        className={cn(
                          "rounded-xl border px-4 py-3 text-sm font-semibold",
                          weeklyRatePct === r
                            ? "border-accent bg-accent-soft text-accent-strong"
                            : "border-border bg-white/70",
                        )}
                      >
                        {r > 0 ? "+" : ""}
                        {r}% / {t("week")}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-muted">{t("rateHint")}</p>
                </section>
              )}
            </>
          )}

          {step === 4 && (
            <>
              <header>
                <h1 className="font-display text-4xl text-accent-strong">
                  {t("lifestyleTitle")}
                </h1>
                <p className="mt-2 text-sm text-muted">{t("lifestyleSub")}</p>
              </header>
              <section>
                <p className="mb-3 text-sm font-semibold text-muted">
                  {t("activity")}
                </p>
                <div className="grid gap-2">
                  {activities.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setActivityLevel(a)}
                      className={cn(
                        "rounded-xl border px-4 py-3 text-left text-sm font-semibold",
                        activityLevel === a
                          ? "border-accent bg-accent-soft text-accent-strong"
                          : "border-border bg-white/70",
                      )}
                    >
                      <span className="block">{t(`activityOptions.${a}`)}</span>
                      <span className="mt-0.5 block text-xs font-normal text-muted">
                        {t(`activityHints.${a}`)}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <p className="mb-3 text-sm font-semibold text-muted">{t("days")}</p>
                <div className="flex gap-2">
                  {[2, 3, 4, 5, 6].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDays(d)}
                      className={cn(
                        "h-11 w-11 rounded-xl text-sm font-bold",
                        days === d
                          ? "bg-accent text-white"
                          : "border border-border bg-white",
                      )}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <p className="mb-3 text-sm font-semibold text-muted">
                  {t("experience")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {levels.map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setExperience(l)}
                      className={cn(
                        "rounded-full px-4 py-2 text-sm font-semibold",
                        experience === l ? "bg-accent text-white" : "bg-black/5",
                      )}
                    >
                      {t(`levels.${l}`)}
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}

          {step === 5 && (
            <>
              <header>
                <h1 className="font-display text-4xl text-accent-strong">
                  {t("planTitle")}
                </h1>
                <p className="mt-2 text-sm text-muted">{t("planSub")}</p>
              </header>

              <div className="relative overflow-hidden rounded-3xl bg-accent-strong px-6 py-8 text-white">
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1, duration: 0.4 }}
                >
                  <p className="text-xs font-semibold uppercase tracking-widest text-white/60">
                    {t("dailyCalories")}
                  </p>
                  <p className="mt-1 font-display text-6xl tabular-nums">
                    {plan.calories}
                  </p>
                  <p className="text-sm text-white/70">kcal</p>
                </motion.div>
                <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/15 pt-5">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-white/50">
                      {t("macros.protein")}
                    </p>
                    <p className="font-display text-2xl">{plan.proteinMin}–{plan.proteinMax}g</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-white/50">
                      {t("macros.carbs")}
                    </p>
                    <p className="font-display text-2xl">{plan.carbs}g</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-white/50">
                      {t("macros.fat")}
                    </p>
                    <p className="font-display text-2xl">{plan.fat}g</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-2xl border border-border bg-white/70 px-4 py-3">
                  <p className="text-xs text-muted">BMR</p>
                  <p className="font-semibold tabular-nums">{plan.bmr} kcal</p>
                </div>
                <div className="rounded-2xl border border-border bg-white/70 px-4 py-3">
                  <p className="text-xs text-muted">TDEE</p>
                  <p className="font-semibold tabular-nums">{plan.tdee} kcal</p>
                </div>
                <div className="rounded-2xl border border-border bg-white/70 px-4 py-3">
                  <p className="text-xs text-muted">{t("water")}</p>
                  <p className="font-semibold tabular-nums">{plan.waterMl} ml</p>
                </div>
                <div className="rounded-2xl border border-border bg-white/70 px-4 py-3">
                  <p className="text-xs text-muted">{t("timeline")}</p>
                  <p className="font-semibold">
                    {plan.estimatedWeeks
                      ? t("weeksApprox", { n: plan.estimatedWeeks })
                      : "—"}
                  </p>
                </div>
              </div>

              {plan.floored && (
                <p className="rounded-xl bg-warn/15 px-3 py-2 text-xs text-accent-strong">
                  {t("floorWarning")}
                </p>
              )}

              <details className="text-xs text-muted">
                <summary className="cursor-pointer font-semibold text-foreground">
                  {t("howCalculated")}
                </summary>
                <p className="mt-2 leading-relaxed">{t("howCalculatedBody")}</p>
              </details>

              <p className="text-[11px] leading-relaxed text-muted">
                {t("disclaimer")}
              </p>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-8 flex gap-3">
        {step > 0 && (
          <Button variant="secondary" className="flex-1" onClick={back}>
            {tCommon("back")}
          </Button>
        )}
        {step < STEPS - 1 ? (
          <Button className="flex-1" size="lg" onClick={next}>
            {tc("continue")}
          </Button>
        ) : (
          <Button
            className="flex-1"
            size="lg"
            onClick={() => void finish()}
            disabled={loading}
          >
            {loading ? tCommon("loading") : t("startPlan")}
          </Button>
        )}
      </div>
    </div>
  );
}
