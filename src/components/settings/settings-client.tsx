"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePathname, useRouter } from "@/i18n/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { ActivityLevel, Experience, Goal } from "@/lib/types";
import { targetsFromProfile } from "@/lib/nutrition/recalc-from-profile";
import type { Sex } from "@/lib/types";

export function SettingsClient() {
  const t = useTranslations("settings");
  const to = useTranslations("onboarding");
  const tc = useTranslations("cta");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [name, setName] = useState("");
  const [units, setUnits] = useState<"metric" | "imperial">("metric");
  const [goal, setGoal] = useState<Goal>("general");
  const [activity, setActivity] = useState<ActivityLevel>("moderate");
  const [experience, setExperience] = useState<Experience>("beginner");
  const [days, setDays] = useState(3);
  const [weeklyRate, setWeeklyRate] = useState(0);
  const [targetWeight, setTargetWeight] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("profiles")
        .select(
          "display_name, unit_system, goal, activity_level, experience, days_per_week, weekly_rate_pct, target_weight_kg",
        )
        .eq("id", user.id)
        .maybeSingle();
      if (data) {
        setName(data.display_name ?? "");
        setUnits((data.unit_system as "metric" | "imperial") ?? "metric");
        if (data.goal) setGoal(data.goal as Goal);
        if (data.activity_level) setActivity(data.activity_level as ActivityLevel);
        if (data.experience) setExperience(data.experience as Experience);
        if (data.days_per_week) setDays(data.days_per_week);
        if (data.weekly_rate_pct != null) setWeeklyRate(Number(data.weekly_rate_pct));
        if (data.target_weight_kg != null)
          setTargetWeight(String(data.target_weight_kg));
      }
    }
    void load();
  }, []);

  async function save() {
    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      return;
    }

    const rate = goal === "general" ? 0 : weeklyRate;
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: name,
        unit_system: units,
        locale,
        goal,
        activity_level: activity,
        experience,
        days_per_week: days,
        weekly_rate_pct: rate,
        target_weight_kg: targetWeight ? Number(targetWeight) : null,
      })
      .eq("id", user.id);

    if (error) {
      toast.error(error.message);
      setSaving(false);
      return;
    }

    const [{ data: profile }, { data: metric }, { data: existing }] =
      await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase
          .from("body_metrics")
          .select("weight_kg")
          .eq("user_id", user.id)
          .not("weight_kg", "is", null)
          .order("recorded_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("nutrition_targets")
          .select("source")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

    if (existing?.source !== "manual" && profile && metric?.weight_kg) {
      const plan = targetsFromProfile(
        {
          sex: profile.sex as Sex | null,
          birth_year: profile.birth_year,
          height_cm: profile.height_cm,
          goal: profile.goal as Goal | null,
          activity_level: profile.activity_level as ActivityLevel | null,
          days_per_week: profile.days_per_week,
          weekly_rate_pct: profile.weekly_rate_pct,
          target_weight_kg: profile.target_weight_kg,
        },
        metric.weight_kg,
      );
      if (plan) {
        await supabase.from("nutrition_targets").upsert({
          user_id: user.id,
          calories: plan.calories,
          protein: plan.protein,
          carbs: plan.carbs,
          fat: plan.fat,
          water_ml: plan.waterMl,
          source: "calculated",
          bmr: plan.bmr,
          tdee: plan.tdee,
          updated_at: new Date().toISOString(),
        });
      }
    }

    toast.success(t("saved"));
    setSaving(false);
  }

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  function switchLocale(next: "tr" | "en") {
    router.replace(pathname, { locale: next });
  }

  const goals: Goal[] = ["muscle", "fat_loss", "strength", "general"];
  const activities: ActivityLevel[] = [
    "sedentary",
    "light",
    "moderate",
    "active",
  ];
  const levels: Experience[] = ["beginner", "intermediate", "advanced"];

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="font-display text-4xl text-accent-strong">{t("title")}</h1>

      <section className="glass space-y-3 rounded-2xl p-4">
        <p className="text-sm font-semibold">{t("profile")}</p>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
        <Button onClick={() => void save()} disabled={saving}>
          {tc("save")}
        </Button>
      </section>

      <section className="glass space-y-4 rounded-2xl p-4">
        <p className="text-sm font-semibold">{t("goalsSection")}</p>
        <p className="text-xs text-muted">{t("recalcNote")}</p>

        <div>
          <p className="mb-2 text-xs font-semibold text-muted">{t("goal")}</p>
          <div className="grid grid-cols-2 gap-2">
            {goals.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGoal(g)}
                className={cn(
                  "rounded-xl border px-3 py-2 text-left text-sm font-semibold",
                  goal === g
                    ? "border-accent bg-accent-soft text-accent-strong"
                    : "border-border bg-white/70",
                )}
              >
                {to(`goals.${g}`)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-muted">{t("activity")}</p>
          <div className="grid gap-2">
            {activities.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setActivity(a)}
                className={cn(
                  "rounded-xl border px-3 py-2 text-left text-sm font-semibold",
                  activity === a
                    ? "border-accent bg-accent-soft text-accent-strong"
                    : "border-border bg-white/70",
                )}
              >
                {to(`activityOptions.${a}`)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-muted">{t("experience")}</p>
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
                {to(`levels.${l}`)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-muted">{t("days")}</p>
          <div className="flex gap-2">
            {[2, 3, 4, 5, 6].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={cn(
                  "h-10 w-10 rounded-xl text-sm font-bold",
                  days === d
                    ? "bg-accent text-white"
                    : "border border-border bg-white",
                )}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {goal !== "general" && (
          <div>
            <p className="mb-2 text-xs font-semibold text-muted">
              {t("weeklyRate")}
            </p>
            <Input
              type="number"
              step="0.05"
              value={weeklyRate}
              onChange={(e) => setWeeklyRate(Number(e.target.value))}
            />
          </div>
        )}

        <div>
          <p className="mb-2 text-xs font-semibold text-muted">
            {t("targetWeight")}
          </p>
          <Input
            type="number"
            inputMode="decimal"
            value={targetWeight}
            onChange={(e) => setTargetWeight(e.target.value)}
          />
        </div>

        <Button onClick={() => void save()} disabled={saving}>
          {saving ? "…" : tc("save")}
        </Button>
      </section>

      <section className="glass space-y-3 rounded-2xl p-4">
        <p className="text-sm font-semibold">{t("language")}</p>
        <div className="flex gap-2">
          <Button
            variant={locale === "tr" ? "default" : "secondary"}
            onClick={() => switchLocale("tr")}
          >
            Türkçe
          </Button>
          <Button
            variant={locale === "en" ? "default" : "secondary"}
            onClick={() => switchLocale("en")}
          >
            English
          </Button>
        </div>
      </section>

      <section className="glass space-y-3 rounded-2xl p-4">
        <p className="text-sm font-semibold">{t("units")}</p>
        <div className="flex gap-2">
          <Button
            variant={units === "metric" ? "default" : "secondary"}
            onClick={() => setUnits("metric")}
          >
            {t("metric")}
          </Button>
          <Button
            variant={units === "imperial" ? "default" : "secondary"}
            onClick={() => setUnits("imperial")}
          >
            {t("imperial")}
          </Button>
        </div>
        <Button variant="secondary" onClick={() => void save()} disabled={saving}>
          {tc("save")}
        </Button>
      </section>

      <Button variant="danger" className="w-full" onClick={() => void logout()}>
        {t("logout")}
      </Button>

      <p className="text-center text-[11px] leading-relaxed text-muted">
        Exercise media: AscendAPI / ExerciseDB (non-commercial).{" "}
        <a
          href="https://ascendapi.com"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          ascendapi.com
        </a>
      </p>
    </div>
  );
}
