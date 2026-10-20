"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { MEAL_TEMPLATES } from "@/lib/nutrition/templates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { targetsFromProfile } from "@/lib/nutrition/recalc-from-profile";
import type { ActivityLevel, Goal, NutritionSource, Sex } from "@/lib/types";

type Targets = {
  calories: number;
  protein: number;
  protein_min?: number;
  protein_max?: number;
  carbs: number;
  fat: number;
  water_ml: number;
  source?: NutritionSource;
  bmr?: number | null;
  tdee?: number | null;
};

type Log = {
  id: string;
  label: string | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  meal_template_id: string | null;
};

export function NutritionClient() {
  const t = useTranslations("nutrition");
  const tc = useTranslations("cta");
  const locale = useLocale() as "tr" | "en";
  const [targets, setTargets] = useState<Targets | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);
  const [water, setWater] = useState(0);
  const today = new Date().toISOString().slice(0, 10);

  const totals = useMemo(
    () =>
      logs.reduce(
        (acc, l) => ({
          calories: acc.calories + l.calories,
          protein: acc.protein + l.protein,
          carbs: acc.carbs + l.carbs,
          fat: acc.fat + l.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 },
      ),
    [logs],
  );

  async function load() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: tg }, { data: lg }, { data: wl }] = await Promise.all([
      supabase
        .from("nutrition_targets")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("nutrition_logs")
        .select("*")
        .eq("user_id", user.id)
        .eq("logged_on", today)
        .order("created_at", { ascending: false }),
      supabase
        .from("water_logs")
        .select("amount_ml")
        .eq("user_id", user.id)
        .eq("logged_on", today),
    ]);

    if (!tg) {
      await supabase.from("nutrition_targets").upsert({ user_id: user.id });
      setTargets({
        calories: 2200,
        protein: 160,
        protein_min: 140,
        protein_max: 200,
        carbs: 220,
        fat: 70,
        water_ml: 3000,
        source: "calculated",
      });
    } else setTargets(tg as Targets);

    setLogs((lg as Log[]) ?? []);
    setWater((wl ?? []).reduce((a, b) => a + (b.amount_ml ?? 0), 0));
  }

  useEffect(() => {
    void load();
  }, []);

  async function addTemplate(id: string) {
    const meal = MEAL_TEMPLATES.find((m) => m.id === id);
    if (!meal) return;
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("nutrition_logs").insert({
      user_id: user.id,
      logged_on: today,
      meal_template_id: meal.id,
      label: locale === "tr" ? meal.name_tr : meal.name_en,
      calories: meal.calories,
      protein: meal.protein,
      carbs: meal.carbs,
      fat: meal.fat,
    });
    if (error) toast.error(error.message);
    else void load();
  }

  async function addWater() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("water_logs").insert({
      user_id: user.id,
      logged_on: today,
      amount_ml: 250,
    });
    if (error) toast.error(error.message);
    else void load();
  }

  async function saveTargets(form: FormData) {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const payload = {
      user_id: user.id,
      calories: Number(form.get("calories")) || 2200,
      protein: Number(form.get("protein")) || 160,
      carbs: Number(form.get("carbs")) || 220,
      fat: Number(form.get("fat")) || 70,
      water_ml: Number(form.get("water_ml")) || 3000,
      source: "manual" as const,
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from("nutrition_targets").upsert(payload);
    if (error) toast.error(error.message);
    else {
      toast.success("OK");
      void load();
    }
  }

  async function resetRecommended() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: profile }, { data: metric }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase
        .from("body_metrics")
        .select("weight_kg")
        .eq("user_id", user.id)
        .not("weight_kg", "is", null)
        .order("recorded_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const weightKg = metric?.weight_kg;
    if (!weightKg || !profile) {
      toast.error(locale === "tr" ? "Profil veya kilo eksik" : "Missing profile or weight");
      return;
    }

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
      weightKg,
    );

    if (!plan) {
      toast.error(locale === "tr" ? "Eksik profil alanları" : "Incomplete profile");
      return;
    }

    const { error } = await supabase.from("nutrition_targets").upsert({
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

    if (error) toast.error(error.message);
    else {
      toast.success(t("resetOk"));
      void load();
    }
  }

  function bar(value: number, max: number) {
    const pct = Math.min(100, Math.round((value / Math.max(max, 1)) * 100));
    return (
      <div className="h-2 overflow-hidden rounded-full bg-black/10">
        <div
          className="h-full rounded-full bg-accent transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <h1 className="font-display text-4xl text-accent-strong">{t("title")}</h1>

      {targets && (
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ["calories", totals.calories, targets.calories],
              ["protein", totals.protein, targets.protein],
              ["carbs", totals.carbs, targets.carbs],
              ["fat", totals.fat, targets.fat],
            ] as const
          ).map(([key, val, max]) => (
            <div key={key} className="glass rounded-2xl p-4">
              <div className="mb-2 flex justify-between text-sm font-semibold">
                <span>{t(key)}</span>
                <span>
                  {key === "protein" && targets.protein_min && targets.protein_max
                    ? `${targets.protein_min}–${targets.protein_max} g`
                    : `${val}/${max}`}
                </span>
              </div>
              {bar(val, max)}
            </div>
          ))}
        </div>
      )}

      <div className="glass rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase text-muted">{t("water")}</p>
            <p className="font-display text-3xl text-accent">
              {water}
              <span className="text-base text-muted">
                /{targets?.water_ml ?? 3000} ml
              </span>
            </p>
          </div>
          <Button onClick={() => void addWater()}>{tc("logWater")}</Button>
        </div>
        {targets && bar(water, targets.water_ml)}
      </div>

      <section>
        <h2 className="font-display text-2xl">{t("templates")}</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {MEAL_TEMPLATES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => void addTemplate(m.id)}
              className="glass rounded-2xl p-4 text-left transition hover:-translate-y-0.5"
            >
              <p className="font-semibold">
                {locale === "tr" ? m.name_tr : m.name_en}
              </p>
              <p className="text-xs text-muted">
                {m.calories} kcal · P{m.protein} C{m.carbs} F{m.fat}
              </p>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl">{t("today")}</h2>
        <div className="mt-3 space-y-2">
          {logs.length === 0 && <p className="text-sm text-muted">—</p>}
          {logs.map((l) => (
            <div
              key={l.id}
              className="flex justify-between rounded-xl border border-border bg-white/60 px-3 py-3 text-sm"
            >
              <span className="font-semibold">{l.label}</span>
              <span>{l.calories} kcal</span>
            </div>
          ))}
        </div>
      </section>

      <section className="glass rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl">{t("targets")}</h2>
          <p className="text-xs text-muted">
            {targets?.source === "manual"
              ? t("sourceManual")
              : t("sourceCalculated")}
            {targets?.tdee ? ` · TDEE ${targets.tdee}` : ""}
          </p>
        </div>
        <form
          className="mt-3 grid gap-2 sm:grid-cols-5"
          onSubmit={(e) => {
            e.preventDefault();
            void saveTargets(new FormData(e.currentTarget));
          }}
        >
          <Input
            name="calories"
            type="number"
            defaultValue={targets?.calories}
            placeholder={t("calories")}
            key={`c-${targets?.calories}`}
          />
          <Input
            name="protein"
            type="number"
            defaultValue={targets?.protein}
            placeholder={t("protein")}
            key={`p-${targets?.protein}`}
          />
          <Input
            name="carbs"
            type="number"
            defaultValue={targets?.carbs}
            placeholder={t("carbs")}
            key={`cb-${targets?.carbs}`}
          />
          <Input
            name="fat"
            type="number"
            defaultValue={targets?.fat}
            placeholder={t("fat")}
            key={`f-${targets?.fat}`}
          />
          <Input
            name="water_ml"
            type="number"
            defaultValue={targets?.water_ml}
            placeholder={t("water")}
            key={`w-${targets?.water_ml}`}
          />
          <Button type="submit" className="sm:col-span-3">
            {t("saveTargets")}
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="sm:col-span-2"
            onClick={() => void resetRecommended()}
          >
            {t("resetRecommended")}
          </Button>
        </form>
        <p className="mt-3 text-xs leading-5 text-muted">
          {locale === "tr"
            ? "Kalori ve makrolar kişisel ölçüm değil, BMR × aktivite üzerinden tahmindir. Protein tek bir zorunlu sayı değildir: aktif yetişkinler için yaklaşık 1,4–2,0 g/kg/gün aralığı gösterilir. Böbrek hastalığı, gebelik veya özel tıbbi durumlarda diyetisyen/hekime danışın."
            : "Calories and macros are estimates based on BMR × activity, not direct measurements. Protein is not one mandatory number: an approximate 1.4–2.0 g/kg/day range is shown for active adults. Consult a clinician or dietitian for kidney disease, pregnancy, or other medical conditions."}
        </p>
        <p className="mt-2 text-[11px] text-muted">
          {locale === "tr"
            ? "Dayanak: WHO/FAO/UNU; ISSN Position Stand; ACSM nutrition guidance."
            : "Basis: WHO/FAO/UNU; ISSN Position Stand; ACSM nutrition guidance."}
        </p>
      </section>
    </motion.div>
  );
}
