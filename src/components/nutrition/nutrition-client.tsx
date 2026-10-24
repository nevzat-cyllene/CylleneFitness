"use client";

import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import {
  CalendarDays,
  Check,
  ChevronDown,
  Droplets,
  Flame,
  Info,
  Pencil,
  Plus,
  Scale,
  Settings2,
  Search,
  Sparkles,
  Target,
  Trash2,
  Utensils,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { targetsFromProfile } from "@/lib/nutrition/recalc-from-profile";
import { MEAL_TEMPLATES } from "@/lib/nutrition/templates";
import {
  labelForHit,
  macrosForHit,
  type FoodSearchHit,
} from "@/lib/nutrition/food-search-shared";
import {
  ACTIVITIES,
  caloriesBurned,
  getActivity,
} from "@/lib/nutrition/activities";
import type { ActivityLevel, Goal, NutritionSource, Sex } from "@/lib/types";

type Targets = {
  calories: number;
  protein: number;
  protein_min: number | null;
  protein_max: number | null;
  carbs: number;
  fat: number;
  water_ml: number;
  source?: NutritionSource;
  bmr?: number | null;
  tdee?: number | null;
};

type NutritionLog = {
  id: string;
  label: string | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  meal_template_id: string | null;
  created_at: string;
};

type ActivityLog = {
  id: string;
  activity_key: string;
  label: string | null;
  duration_min: number;
  met: number;
  calories_burned: number;
  created_at: string;
};

type RecentMeal = {
  key: string;
  label: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

type ProfileContext = {
  targetWeight: number | null;
  currentWeight: number | null;
};

const DEFAULT_TARGETS: Targets = {
  calories: 2200,
  protein: 160,
  protein_min: 140,
  protein_max: 200,
  carbs: 220,
  fat: 70,
  water_ml: 3000,
  source: "calculated",
};

function localDateISO(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function localeTag(locale: string) {
  return locale === "tr" ? "tr-TR" : "en-US";
}

function formatNumber(value: number, locale: string, digits = 0) {
  return value.toLocaleString(localeTag(locale), {
    maximumFractionDigits: digits,
  });
}

function formatLongDate(date: string, locale: string) {
  return new Intl.DateTimeFormat(localeTag(locale), {
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(new Date(`${date}T12:00:00`));
}

function readPositiveNumber(value: FormDataEntryValue | null) {
  const parsed = Number(String(value ?? "").replace(",", "."));
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : null;
}

export function NutritionClient() {
  const t = useTranslations("nutrition");
  const locale = useLocale() as "tr" | "en";
  const supabase = useMemo(() => createClient(), []);
  const requestId = useRef(0);
  const today = localDateISO();
  const [selectedDate, setSelectedDate] = useState(today);
  const [targets, setTargets] = useState<Targets | null>(null);
  const [logs, setLogs] = useState<NutritionLog[]>([]);
  const [water, setWater] = useState(0);
  const [profileContext, setProfileContext] = useState<ProfileContext>({
    targetWeight: null,
    currentWeight: null,
  });
  const [loading, setLoading] = useState(true);
  const [operation, setOperation] = useState<string | null>(null);
  const [addFoodOpen, setAddFoodOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<NutritionLog | null>(null);
  const [editingActivity, setEditingActivity] = useState<ActivityLog | null>(null);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [recentMeals, setRecentMeals] = useState<RecentMeal[]>([]);

  const totals = useMemo(
    () =>
      logs.reduce(
        (total, log) => ({
          calories: total.calories + log.calories,
          protein: total.protein + log.protein,
          carbs: total.carbs + log.carbs,
          fat: total.fat + log.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 },
      ),
    [logs],
  );

  const burnedTotal = useMemo(
    () => activities.reduce((sum, a) => sum + (a.calories_burned ?? 0), 0),
    [activities],
  );

  const netCalories = totals.calories - burnedTotal;
  const bodyWeightKg = profileContext.currentWeight ?? 70;

  const loadDay = useCallback(async () => {
    const activeRequest = ++requestId.current;
    setLoading(true);
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) throw userError ?? new Error("Missing user");

      const [
        targetResult,
        logResult,
        waterResult,
        profileResult,
        metricResult,
        activityResult,
        recentResult,
      ] = await Promise.all([
        supabase
          .from("nutrition_targets")
          .select("calories, protein, protein_min, protein_max, carbs, fat, water_ml, source, bmr, tdee")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("nutrition_logs")
          .select("id, label, calories, protein, carbs, fat, meal_template_id, created_at")
          .eq("user_id", user.id)
          .eq("logged_on", selectedDate)
          .order("created_at", { ascending: false }),
        supabase
          .from("water_logs")
          .select("amount_ml")
          .eq("user_id", user.id)
          .eq("logged_on", selectedDate),
        supabase
          .from("profiles")
          .select("target_weight_kg")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("body_metrics")
          .select("weight_kg")
          .eq("user_id", user.id)
          .not("weight_kg", "is", null)
          .order("recorded_at", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("activity_logs")
          .select("id, activity_key, label, duration_min, met, calories_burned, created_at")
          .eq("user_id", user.id)
          .eq("logged_on", selectedDate)
          .order("created_at", { ascending: false }),
        supabase
          .from("nutrition_logs")
          .select("label, calories, protein, carbs, fat, created_at")
          .eq("user_id", user.id)
          .not("label", "is", null)
          .order("created_at", { ascending: false })
          .limit(40),
      ]);

      const firstError =
        targetResult.error ??
        logResult.error ??
        waterResult.error ??
        profileResult.error ??
        metricResult.error ??
        recentResult.error;
      if (firstError) throw firstError;
      if (activeRequest !== requestId.current) return;

      if (targetResult.data) {
        setTargets(targetResult.data as Targets);
      } else {
        const { data: created, error } = await supabase
          .from("nutrition_targets")
          .upsert({ user_id: user.id })
          .select("calories, protein, protein_min, protein_max, carbs, fat, water_ml, source, bmr, tdee")
          .single();
        if (error) throw error;
        setTargets((created as Targets | null) ?? DEFAULT_TARGETS);
      }

      setLogs((logResult.data as NutritionLog[]) ?? []);
      // Soft-fail until 004_activity_logs is applied in Supabase.
      if (activityResult.error) {
        console.warn("activity_logs:", activityResult.error.message);
        setActivities([]);
      } else {
        setActivities((activityResult.data as ActivityLog[]) ?? []);
      }
      setWater(
        (waterResult.data ?? []).reduce(
          (sum, item) => sum + (item.amount_ml ?? 0),
          0,
        ),
      );
      setProfileContext({
        targetWeight: profileResult.data?.target_weight_kg ?? null,
        currentWeight: metricResult.data?.weight_kg ?? null,
      });

      const seen = new Set<string>();
      const recent: RecentMeal[] = [];
      for (const row of recentResult.data ?? []) {
        const label = String(row.label ?? "").trim();
        if (!label) continue;
        const key = label.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        recent.push({
          key,
          label,
          calories: row.calories ?? 0,
          protein: row.protein ?? 0,
          carbs: row.carbs ?? 0,
          fat: row.fat ?? 0,
        });
        if (recent.length >= 12) break;
      }
      setRecentMeals(recent);
    } catch (error) {
      console.error(error);
      if (activeRequest === requestId.current) toast.error(t("loadError"));
    } finally {
      if (activeRequest === requestId.current) setLoading(false);
    }
  }, [selectedDate, supabase, t]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadDay(), 0);
    return () => window.clearTimeout(timer);
  }, [loadDay]);

  async function userId() {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) throw error ?? new Error("Missing user");
    return user.id;
  }

  async function insertLog(
    payload: Omit<NutritionLog, "id" | "created_at">,
    operationKey: string,
  ) {
    setOperation(operationKey);
    try {
      const id = await userId();
      const { data, error } = await supabase
        .from("nutrition_logs")
        .insert({ user_id: id, logged_on: selectedDate, ...payload })
        .select("id, label, calories, protein, carbs, fat, meal_template_id, created_at")
        .single();
      if (error) throw error;
      const row = data as NutritionLog;
      setLogs((current) => [row, ...current]);
      if (row.label) {
        const key = row.label.toLowerCase();
        setRecentMeals((current) => {
          const next = current.filter((m) => m.key !== key);
          return [
            {
              key,
              label: row.label!,
              calories: row.calories,
              protein: row.protein,
              carbs: row.carbs,
              fat: row.fat,
            },
            ...next,
          ].slice(0, 12);
        });
      }
      toast.success(t("foodAdded"));
      return true;
    } catch (error) {
      console.error(error);
      toast.error(t("saveError"));
      return false;
    } finally {
      setOperation(null);
    }
  }

  async function addTemplate(templateId: string) {
    const meal = MEAL_TEMPLATES.find((item) => item.id === templateId);
    if (!meal) return;
    await insertLog(
      {
        meal_template_id: meal.id,
        label: locale === "tr" ? meal.name_tr : meal.name_en,
        calories: meal.calories,
        protein: meal.protein,
        carbs: meal.carbs,
        fat: meal.fat,
      },
      `template:${meal.id}`,
    );
  }

  async function addRecentMeal(meal: RecentMeal) {
    await insertLog(
      {
        meal_template_id: null,
        label: meal.label,
        calories: meal.calories,
        protein: meal.protein,
        carbs: meal.carbs,
        fat: meal.fat,
      },
      `recent:${meal.key}`,
    );
  }

  async function addFoodFromHit(hit: FoodSearchHit, grams: number) {
    if (grams <= 0) return;
    const macros = macrosForHit(hit, grams);
    const saved = await insertLog(
      {
        meal_template_id: null,
        label: labelForHit(hit, grams),
        calories: macros.calories,
        protein: macros.protein,
        carbs: macros.carbs,
        fat: macros.fat,
      },
      "food-search",
    );
    if (saved) setAddFoodOpen(false);
  }

  async function addActivity(activityKey: string, durationMin: number) {
    const def = getActivity(activityKey);
    if (!def || durationMin <= 0) return;
    setOperation("activity");
    try {
      const id = await userId();
      const burned = caloriesBurned(def.met, bodyWeightKg, durationMin);
      const label = locale === "tr" ? def.name_tr : def.name_en;
      const { data, error } = await supabase
        .from("activity_logs")
        .insert({
          user_id: id,
          logged_on: selectedDate,
          activity_key: def.key,
          label,
          duration_min: durationMin,
          met: def.met,
          calories_burned: burned,
        })
        .select("id, activity_key, label, duration_min, met, calories_burned, created_at")
        .single();
      if (error) throw error;
      setActivities((current) => [data as ActivityLog, ...current]);
      setActivityOpen(false);
      toast.success(t("activityAdded"));
    } catch (error) {
      console.error(error);
      toast.error(t("saveError"));
    } finally {
      setOperation(null);
    }
  }

  async function updateActivity(id: string, activityKey: string, durationMin: number) {
    const def = getActivity(activityKey);
    if (!def || durationMin <= 0) return;
    setOperation("edit-activity");
    try {
      const burned = caloriesBurned(def.met, bodyWeightKg, durationMin);
      const label = locale === "tr" ? def.name_tr : def.name_en;
      const { data, error } = await supabase
        .from("activity_logs")
        .update({
          activity_key: def.key,
          label,
          duration_min: durationMin,
          met: def.met,
          calories_burned: burned,
        })
        .eq("id", id)
        .select("id, activity_key, label, duration_min, met, calories_burned, created_at")
        .single();
      if (error) throw error;
      setActivities((current) =>
        current.map((item) => (item.id === id ? (data as ActivityLog) : item)),
      );
      setEditingActivity(null);
      toast.success(t("activityUpdated"));
    } catch (error) {
      console.error(error);
      toast.error(t("saveError"));
    } finally {
      setOperation(null);
    }
  }

  async function removeActivity(id: string) {
    setOperation(`delete-act:${id}`);
    try {
      const { error } = await supabase.from("activity_logs").delete().eq("id", id);
      if (error) throw error;
      setActivities((current) => current.filter((item) => item.id !== id));
      toast.success(t("activityRemoved"));
    } catch (error) {
      console.error(error);
      toast.error(t("saveError"));
    } finally {
      setOperation(null);
    }
  }

  function parseFoodForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const label = String(data.get("label") ?? "").trim();
    const calories = readPositiveNumber(data.get("calories"));
    const protein = readPositiveNumber(data.get("protein"));
    const carbs = readPositiveNumber(data.get("carbs"));
    const fat = readPositiveNumber(data.get("fat"));
    if (!label || calories == null || calories <= 0 || protein == null || carbs == null || fat == null) {
      toast.error(t("foodValidation"));
      return null;
    }
    return { form, label, calories, protein, carbs, fat };
  }

  async function addManualFood(event: FormEvent<HTMLFormElement>) {
    const parsed = parseFoodForm(event);
    if (!parsed) return;
    const saved = await insertLog(
      {
        meal_template_id: null,
        label: parsed.label,
        calories: parsed.calories,
        protein: parsed.protein,
        carbs: parsed.carbs,
        fat: parsed.fat,
      },
      "manual",
    );
    if (saved) {
      parsed.form.reset();
      setAddFoodOpen(false);
    }
  }

  async function updateManualFood(event: FormEvent<HTMLFormElement>) {
    if (!editingLog) return;
    const parsed = parseFoodForm(event);
    if (!parsed) return;
    setOperation("edit-food");
    try {
      const { data, error } = await supabase
        .from("nutrition_logs")
        .update({
          label: parsed.label,
          calories: parsed.calories,
          protein: parsed.protein,
          carbs: parsed.carbs,
          fat: parsed.fat,
        })
        .eq("id", editingLog.id)
        .select("id, label, calories, protein, carbs, fat, meal_template_id, created_at")
        .single();
      if (error) throw error;
      setLogs((current) =>
        current.map((log) => (log.id === editingLog.id ? (data as NutritionLog) : log)),
      );
      setEditingLog(null);
      toast.success(t("foodUpdated"));
    } catch (error) {
      console.error(error);
      toast.error(t("saveError"));
    } finally {
      setOperation(null);
    }
  }

  async function removeLog(id: string) {
    setOperation(`delete:${id}`);
    try {
      const { error } = await supabase.from("nutrition_logs").delete().eq("id", id);
      if (error) throw error;
      setLogs((current) => current.filter((log) => log.id !== id));
      toast.success(t("foodRemoved"));
    } catch (error) {
      console.error(error);
      toast.error(t("saveError"));
    } finally {
      setOperation(null);
    }
  }

  async function addWater() {
    setOperation("water");
    try {
      const id = await userId();
      const { error } = await supabase.from("water_logs").insert({
        user_id: id,
        logged_on: selectedDate,
        amount_ml: 250,
      });
      if (error) throw error;
      setWater((current) => current + 250);
    } catch (error) {
      console.error(error);
      toast.error(t("saveError"));
    } finally {
      setOperation(null);
    }
  }

  async function saveTargets(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const calories = readPositiveNumber(data.get("calories"));
    const proteinMin = readPositiveNumber(data.get("protein_min"));
    const proteinMax = readPositiveNumber(data.get("protein_max"));
    const carbs = readPositiveNumber(data.get("carbs"));
    const fat = readPositiveNumber(data.get("fat"));
    const waterMl = readPositiveNumber(data.get("water_ml"));

    if (
      calories == null || calories < 800 || proteinMin == null || proteinMax == null ||
      proteinMin > proteinMax || carbs == null || fat == null || waterMl == null
    ) {
      toast.error(t("targetValidation"));
      return;
    }

    setOperation("targets");
    try {
      const id = await userId();
      const { error } = await supabase.from("nutrition_targets").upsert({
        user_id: id,
        calories,
        protein: Math.round((proteinMin + proteinMax) / 2),
        protein_min: proteinMin,
        protein_max: proteinMax,
        carbs,
        fat,
        water_ml: waterMl,
        source: "manual",
        bmr: null,
        tdee: null,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      toast.success(t("targetsSaved"));
      await loadDay();
    } catch (error) {
      console.error(error);
      toast.error(t("saveError"));
    } finally {
      setOperation(null);
    }
  }

  async function resetRecommended() {
    setOperation("reset");
    try {
      const id = await userId();
      const [profileResult, metricResult] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
        supabase
          .from("body_metrics")
          .select("weight_kg")
          .eq("user_id", id)
          .not("weight_kg", "is", null)
          .order("recorded_at", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);
      if (profileResult.error) throw profileResult.error;
      if (metricResult.error) throw metricResult.error;
      const profile = profileResult.data;
      const weightKg = metricResult.data?.weight_kg;
      if (!profile || !weightKg) throw new Error("Missing profile");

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
      if (!plan) throw new Error("Incomplete profile");

      const { error } = await supabase.from("nutrition_targets").upsert({
        user_id: id,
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
      if (error) throw error;
      toast.success(t("resetOk"));
      await loadDay();
    } catch (error) {
      console.error(error);
      toast.error(t("recalculateError"));
    } finally {
      setOperation(null);
    }
  }

  if (!targets && loading) return <NutritionSkeleton />;
  const activeTargets = targets ?? DEFAULT_TARGETS;
  const proteinMin = activeTargets.protein_min ?? activeTargets.protein;
  const proteinMax = activeTargets.protein_max ?? activeTargets.protein;
  const calorieDifference = activeTargets.calories - netCalories;
  const targetDistance =
    profileContext.currentWeight != null && profileContext.targetWeight != null
      ? Math.abs(profileContext.currentWeight - profileContext.targetWeight)
      : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="min-w-0 space-y-4 pb-6 sm:space-y-6 sm:pb-8"
    >
      <header className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
            <Sparkles className="h-3.5 w-3.5 text-[var(--electric)]" />
            {t("dailyBalance")}
          </div>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.05em] sm:text-5xl">{t("title")}</h1>
          <p className="mt-2 text-sm capitalize text-muted">{formatLongDate(selectedDate, locale)}</p>
        </div>
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
          <label className="relative block w-full sm:w-auto">
            <CalendarDays className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              type="date"
              value={selectedDate}
              max={today}
              onChange={(event) => setSelectedDate(event.target.value)}
              className="w-full bg-white pl-10 font-semibold sm:min-w-[168px]"
              aria-label={t("selectDate")}
            />
          </label>
          <div className="flex min-w-0 flex-wrap gap-2">
            <Button type="button" className="flex-1 sm:flex-none" onClick={() => setAddFoodOpen(true)}>
              <Plus className="h-4 w-4" />
              {t("addFood")}
            </Button>
            <Button type="button" variant="secondary" className="flex-1 sm:flex-none" onClick={() => setActivityOpen(true)}>
              <Zap className="h-4 w-4" />
              {t("addActivity")}
            </Button>
          </div>
        </div>
      </header>

      <section className="titanium-dark metal-shine soft-grid relative min-w-0 overflow-hidden rounded-[1.5rem] p-4 text-white shadow-[0_24px_70px_rgba(0,0,0,0.23)] sm:rounded-[2rem] sm:p-7">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-blue-500/25 blur-3xl" />
        <div className="relative grid min-w-0 gap-5 xl:grid-cols-[1.1fr_.9fr] xl:items-end sm:gap-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/50">
                <Flame className="h-3.5 w-3.5 text-orange-300" />
                {t("calorieBalance")}
              </div>
              <BalancePill difference={calorieDifference} locale={locale} />
            </div>
            <div className="mt-4 flex min-w-0 flex-wrap items-end gap-x-2 gap-y-1 sm:mt-5">
              <span className="text-4xl font-semibold tracking-[-0.06em] tabular-nums sm:text-6xl">{formatNumber(netCalories, locale)}</span>
              <span className="pb-0.5 text-sm font-medium text-white/45 sm:pb-1">/ {formatNumber(activeTargets.calories, locale)} kcal {t("net")}</span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2">
              <div className="rounded-xl border border-white/10 bg-white/[0.06] px-2 py-2 sm:px-3 sm:py-2.5">
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-white/45 sm:text-[10px]">{t("consumed")}</p>
                <p className="mt-1 text-base font-semibold tabular-nums sm:text-lg">{formatNumber(totals.calories, locale)}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.06] px-2 py-2 sm:px-3 sm:py-2.5">
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-white/45 sm:text-[10px]">{t("burned")}</p>
                <p className="mt-1 text-base font-semibold tabular-nums sm:text-lg">{formatNumber(burnedTotal, locale)}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.06] px-2 py-2 sm:px-3 sm:py-2.5">
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-white/45 sm:text-[10px]">{t("net")}</p>
                <p className="mt-1 text-base font-semibold tabular-nums sm:text-lg">{formatNumber(netCalories, locale)}</p>
              </div>
            </div>
            <ProgressBar value={Math.max(0, netCalories)} target={activeTargets.calories} color="linear-gradient(90deg,#ffffff,#77c9ff)" dark />
            <p className="mt-3 max-w-lg text-xs leading-5 text-white/48">{t("estimateNote")}</p>
          </div>

          <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
            <DarkMacro label={t("protein")} value={totals.protein} target={`${proteinMin}–${proteinMax} g`} status={proteinStatus(totals.protein, proteinMin, proteinMax, t, locale)} color="#67b7ff" />
            <DarkMacro label={t("carbs")} value={totals.carbs} target={`${activeTargets.carbs} g`} status={differenceStatus(activeTargets.carbs - totals.carbs, "g", t, locale)} color="#66e1d0" />
            <DarkMacro label={t("fat")} value={totals.fat} target={`${activeTargets.fat} g`} status={differenceStatus(activeTargets.fat - totals.fat, "g", t, locale)} color="#ffb15a" />
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1fr_.9fr]">
        <article className="titanium-panel rounded-[1.65rem] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                <Target className="h-3.5 w-3.5 text-[var(--electric)]" />
                {t("goalContext")}
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-[-0.045em] tabular-nums">
                {targetDistance != null ? `${formatNumber(targetDistance, locale, 1)} kg` : "—"}
              </p>
              <p className="mt-1 text-sm font-medium text-muted">
                {targetDistance != null ? t("toTarget") : t("missingTarget")}
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black text-white shadow-lg">
              <Scale className="h-5 w-5" />
            </span>
          </div>
          {profileContext.currentWeight != null && profileContext.targetWeight != null && (
            <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-black/[0.045] p-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{t("currentWeight")}</p>
                <p className="mt-1 font-semibold tabular-nums">{formatNumber(profileContext.currentWeight, locale, 1)} kg</p>
              </div>
              <div className="border-l border-black/10 pl-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{t("targetWeight")}</p>
                <p className="mt-1 font-semibold tabular-nums">{formatNumber(profileContext.targetWeight, locale, 1)} kg</p>
              </div>
            </div>
          )}
        </article>

        <article className="titanium-panel rounded-[1.65rem] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                <Droplets className="h-3.5 w-3.5 text-cyan-600" />
                {t("water")}
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-[-0.045em] tabular-nums">
                {formatNumber(water, locale)}
                <span className="ml-1 text-sm font-medium text-muted">/ {formatNumber(activeTargets.water_ml, locale)} ml</span>
              </p>
            </div>
            <Button type="button" size="sm" onClick={() => void addWater()} disabled={operation === "water"}>
              <Plus className="h-3.5 w-3.5" />
              250 ml
            </Button>
          </div>
          <ProgressBar value={water} target={activeTargets.water_ml} color="linear-gradient(90deg,#23a9c7,#65d6e6)" />
          <p className="mt-3 text-xs leading-5 text-muted">{differenceStatus(activeTargets.water_ml - water, "ml", t, locale)}</p>
        </article>
      </section>

      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{t("quickAdd")}</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.04em]">{t("recentMeals")}</h2>
          </div>
          <span className="hidden text-xs text-muted sm:block">{t("tapToAdd")}</span>
        </div>
        {recentMeals.length ? (
          <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {recentMeals.map((meal, index) => {
              const busy = operation === `recent:${meal.key}`;
              return (
                <motion.button
                  key={meal.key}
                  type="button"
                  onClick={() => void addRecentMeal(meal)}
                  disabled={operation != null}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.025 }}
                  className="group titanium-panel relative overflow-hidden rounded-[1.25rem] p-4 text-left transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_38px_rgba(0,0,0,0.09)] disabled:opacity-55"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.055] text-foreground transition group-hover:bg-black group-hover:text-white">
                      {busy ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Plus className="h-4 w-4" />}
                    </span>
                    <span className="rounded-full bg-orange-50 px-2 py-1 text-[10px] font-bold text-orange-700">{meal.calories} kcal</span>
                  </div>
                  <p className="mt-4 line-clamp-2 text-sm font-semibold leading-5">{meal.label}</p>
                  <p className="mt-1 text-[11px] text-muted">P {meal.protein} · C {meal.carbs} · F {meal.fat}</p>
                </motion.button>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">{t("recentMealsEmpty")}</p>
        )}

        <div className="mt-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{t("suggestions")}</p>
            <h3 className="mt-1 text-lg font-semibold tracking-[-0.03em]">{t("templates")}</h3>
          </div>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {MEAL_TEMPLATES.map((meal, index) => {
            const busy = operation === `template:${meal.id}`;
            return (
              <motion.button
                key={meal.id}
                type="button"
                onClick={() => void addTemplate(meal.id)}
                disabled={operation != null}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.025 }}
                className="group titanium-panel relative overflow-hidden rounded-[1.25rem] p-4 text-left transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_38px_rgba(0,0,0,0.09)] disabled:opacity-55"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.055] text-foreground transition group-hover:bg-black group-hover:text-white">
                    {busy ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Plus className="h-4 w-4" />}
                  </span>
                  <span className="rounded-full bg-orange-50 px-2 py-1 text-[10px] font-bold text-orange-700">{meal.calories} kcal</span>
                </div>
                <p className="mt-4 text-sm font-semibold leading-5">{locale === "tr" ? meal.name_tr : meal.name_en}</p>
                <p className="mt-1 text-[11px] text-muted">P {meal.protein} · C {meal.carbs} · F {meal.fat}</p>
              </motion.button>
            );
          })}
        </div>
      </section>

      <section className="titanium-panel overflow-hidden rounded-[1.65rem]">
        <div className="flex flex-col gap-3 border-b border-black/[0.07] px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{selectedDate === today ? t("today") : formatLongDate(selectedDate, locale)}</p>
              <h2 className="mt-1 text-xl font-semibold tracking-[-0.03em]">{t("dayLog")}</h2>
            </div>
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-black/[0.05] px-3 py-1.5 text-xs font-semibold text-muted">
              <Utensils className="h-3.5 w-3.5" />
              {t("entryCount", { count: logs.length + activities.length })}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={() => setAddFoodOpen(true)}>
              <Plus className="h-3.5 w-3.5" />{t("addFood")}
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => setActivityOpen(true)}>
              <Zap className="h-3.5 w-3.5" />{t("addActivity")}
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex h-36 items-center justify-center"><span className="h-6 w-6 animate-spin rounded-full border-2 border-black/15 border-t-black" /></div>
        ) : logs.length || activities.length ? (
          <div className="divide-y divide-black/[0.06]">
            {logs.map((log) => (
              <div key={log.id} className="flex items-start gap-3 px-5 py-4 sm:px-6">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-5">{log.label || t("unnamedFood")}</p>
                  <p className="mt-1.5 text-sm font-semibold tabular-nums">{log.calories} kcal</p>
                  <p className="mt-1 text-xs text-muted tabular-nums">
                    {t("protein")} {log.protein} g · {t("carbs")} {log.carbs} g · {t("fat")} {log.fat} g
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => setEditingLog(log)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-black/[0.06] hover:text-foreground"
                    aria-label={t("edit")}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeLog(log.id)}
                    disabled={operation === `delete:${log.id}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                    aria-label={t("remove")}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            {activities.map((act) => (
              <div key={act.id} className="flex items-start gap-3 px-5 py-4 sm:px-6">
                <div className="min-w-0 flex-1">
                  <p className="inline-flex flex-wrap items-center gap-2 font-semibold leading-5">
                    <Zap className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                    {act.label || act.activity_key}
                    <span className="text-xs font-medium text-muted">{act.duration_min} {t("minutes")}</span>
                  </p>
                  <p className="mt-1.5 text-sm font-semibold tabular-nums text-orange-700">−{act.calories_burned} kcal</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => setEditingActivity(act)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-black/[0.06] hover:text-foreground"
                    aria-label={t("edit")}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeActivity(act.id)}
                    disabled={operation === `delete-act:${act.id}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                    aria-label={t("remove")}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3 bg-black/[0.025] px-5 py-4 text-sm font-bold sm:px-6">
              <span>{t("total")} ({t("net")})</span>
              <span className="tabular-nums">
                {netCalories} kcal · P {totals.protein} · C {totals.carbs} · F {totals.fat}
              </span>
            </div>
          </div>
        ) : (
          <div className="px-5 py-12 text-center sm:px-6">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-black text-white"><Utensils className="h-5 w-5" /></span>
            <h3 className="mt-4 text-lg font-semibold">{t("emptyDay")}</h3>
            <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted">{t("emptyDayBody")}</p>
          </div>
        )}
      </section>

      <details className="titanium-panel group rounded-[1.65rem]">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-white"><Settings2 className="h-4 w-4" /></span>
            <div>
              <h2 className="font-semibold">{t("targets")}</h2>
              <p className="mt-0.5 text-xs text-muted">{activeTargets.source === "manual" ? t("sourceManual") : t("sourceCalculated")}{activeTargets.tdee ? ` · TDEE ${activeTargets.tdee}` : ""}</p>
            </div>
          </div>
          <ChevronDown className="h-5 w-5 text-muted transition group-open:rotate-180" />
        </summary>
        <div className="border-t border-black/[0.07] p-5 sm:p-6">
          <form onSubmit={saveTargets} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <TargetField name="calories" label={`${t("calories")} (kcal)`} value={activeTargets.calories} />
            <TargetField name="protein_min" label={t("proteinMin")} value={proteinMin} />
            <TargetField name="protein_max" label={t("proteinMax")} value={proteinMax} />
            <TargetField name="carbs" label={`${t("carbs")} (g)`} value={activeTargets.carbs} />
            <TargetField name="fat" label={`${t("fat")} (g)`} value={activeTargets.fat} />
            <TargetField name="water_ml" label={`${t("water")} (ml)`} value={activeTargets.water_ml} />
            <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row lg:col-span-3">
              <Button type="submit" disabled={operation === "targets"} className="sm:flex-1"><Check className="h-4 w-4" />{t("saveTargets")}</Button>
              <Button type="button" variant="secondary" disabled={operation === "reset"} onClick={() => void resetRecommended()} className="sm:flex-1">{t("resetRecommended")}</Button>
            </div>
          </form>
          <div className="mt-5 rounded-2xl border border-black/[0.07] bg-white/55 p-4 text-xs leading-5 text-muted">
            <div className="flex gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--electric)]" />
              <p>{t("scienceNote")}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 pl-6 font-semibold text-foreground/70">
              <a href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noreferrer" className="text-foreground/70 hover:text-black hover:underline">Mifflin–St Jeor</a>
              <a href="https://www.fao.org/4/y5686e/y5686e00.htm" target="_blank" rel="noreferrer" className="text-foreground/70 hover:text-black hover:underline">FAO / WHO / UNU</a>
              <a href="https://pubmed.ncbi.nlm.nih.gov/28642676/" target="_blank" rel="noreferrer" className="text-foreground/70 hover:text-black hover:underline">ISSN</a>
              <a href="https://pubmed.ncbi.nlm.nih.gov/28698222/" target="_blank" rel="noreferrer" className="text-foreground/70 hover:text-black hover:underline">Morton et al.</a>
              <a href="https://pubmed.ncbi.nlm.nih.gov/26891166/" target="_blank" rel="noreferrer" className="text-foreground/70 hover:text-black hover:underline">ACSM</a>
            </div>
          </div>
        </div>
      </details>

      <AnimatePresence>
        {addFoodOpen && (
          <AddFoodDialog
            date={selectedDate}
            locale={locale}
            onClose={() =>
              operation !== "manual" &&
              operation !== "food-search" &&
              setAddFoodOpen(false)
            }
            onAddFromSearch={(hit, grams) => void addFoodFromHit(hit, grams)}
            onAddManual={addManualFood}
            savingList={operation === "food-search"}
            savingManual={operation === "manual"}
          />
        )}
        {editingLog && (
          <FoodEntryDialog
            date={selectedDate}
            locale={locale}
            initial={editingLog}
            onClose={() => operation !== "edit-food" && setEditingLog(null)}
            onSubmit={updateManualFood}
            saving={operation === "edit-food"}
            mode="edit"
          />
        )}
        {activityOpen && (
          <ActivityDialog
            locale={locale}
            weightKg={bodyWeightKg}
            onClose={() => operation !== "activity" && setActivityOpen(false)}
            onSave={(key, minutes) => void addActivity(key, minutes)}
            saving={operation === "activity"}
          />
        )}
        {editingActivity && (
          <ActivityDialog
            locale={locale}
            weightKg={bodyWeightKg}
            initial={editingActivity}
            onClose={() => operation !== "edit-activity" && setEditingActivity(null)}
            onSave={(key, minutes) => void updateActivity(editingActivity.id, key, minutes)}
            saving={operation === "edit-activity"}
            mode="edit"
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function differenceStatus(
  difference: number,
  unit: string,
  t: ReturnType<typeof useTranslations<"nutrition">>,
  locale: string,
) {
  if (difference > 0) return t("remaining", { value: formatNumber(difference, locale), unit });
  if (difference < 0) return t("over", { value: formatNumber(Math.abs(difference), locale), unit });
  return t("onTarget");
}

function proteinStatus(
  value: number,
  minimum: number,
  maximum: number,
  t: ReturnType<typeof useTranslations<"nutrition">>,
  locale: string,
) {
  if (value < minimum) return t("proteinRemaining", { value: formatNumber(minimum - value, locale) });
  if (value > maximum) return t("proteinOver", { value: formatNumber(value - maximum, locale) });
  return t("inRange");
}

function BalancePill({ difference, locale }: { difference: number; locale: string }) {
  const t = useTranslations("nutrition");
  const isOver = difference < 0;
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-bold tabular-nums ${isOver ? "border-orange-300/25 bg-orange-400/12 text-orange-200" : "border-cyan-300/20 bg-cyan-300/10 text-cyan-100"}`}>
      {difference > 0
        ? t("caloriesRemaining", { value: formatNumber(difference, locale) })
        : difference < 0
          ? t("caloriesOver", { value: formatNumber(Math.abs(difference), locale) })
          : t("onTarget")}
    </span>
  );
}

function ProgressBar({ value, target, color, dark = false }: { value: number; target: number; color: string; dark?: boolean }) {
  const percent = Math.min(100, Math.max(0, (value / Math.max(target, 1)) * 100));
  return (
    <div className={`mt-4 h-2 overflow-hidden rounded-full ${dark ? "bg-white/10" : "bg-black/[0.07]"}`}>
      <motion.div initial={{ width: 0 }} animate={{ width: `${percent}%` }} transition={{ duration: 0.55, ease: "easeOut" }} className="h-full rounded-full" style={{ background: color }} />
    </div>
  );
}

function DarkMacro({ label, value, target, status, color }: { label: string; value: number; target: string; status: string; color: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.065] p-3.5 backdrop-blur">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/45">{label}</span>
        <span className="h-2 w-2 rounded-full shadow-[0_0_12px_currentColor]" style={{ backgroundColor: color, color }} />
      </div>
      <p className="mt-2 text-xl font-semibold tabular-nums">{value} <span className="text-xs font-medium text-white/40">/ {target}</span></p>
      <p className="mt-1 truncate text-[10px] text-white/48">{status}</p>
    </div>
  );
}

function TargetField({ name, label, value }: { name: string; label: string; value: number }) {
  return (
    <label className="text-xs font-bold text-muted">
      {label}
      <Input name={name} type="number" min="0" step="1" defaultValue={value} key={`${name}-${value}`} className="mt-2 bg-white" required />
    </label>
  );
}

function FoodEntryDialog({
  date,
  locale,
  onClose,
  onSubmit,
  saving,
  initial,
  mode = "create",
}: {
  date: string;
  locale: string;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  saving: boolean;
  initial?: Pick<NutritionLog, "label" | "calories" | "protein" | "carbs" | "fat"> | null;
  mode?: "create" | "edit";
}) {
  const t = useTranslations("nutrition");
  const isEdit = mode === "edit";
  return (
    <motion.div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <motion.div role="dialog" aria-modal="true" aria-labelledby="food-entry-title" initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.98 }} transition={{ type: "spring", stiffness: 380, damping: 32 }} className="w-full max-w-xl overflow-hidden rounded-t-[2rem] border border-white/10 bg-[#f3f4f5] shadow-2xl sm:rounded-[2rem]">
        <div className="titanium-dark relative overflow-hidden px-5 py-5 text-white sm:px-6">
          <div className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-blue-500/25 blur-3xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">{formatLongDate(date, locale)}</p>
              <h2 id="food-entry-title" className="mt-1.5 text-2xl font-semibold tracking-[-0.04em]">{isEdit ? t("editFoodTitle") : t("manualEntryTitle")}</h2>
              <p className="mt-1 text-sm text-white/55">{isEdit ? t("editFoodBody") : t("manualEntryBody")}</p>
            </div>
            <button type="button" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/75 transition hover:bg-white hover:text-black" aria-label={t("cancel")}><X className="h-4 w-4" /></button>
          </div>
        </div>
        <form onSubmit={onSubmit} className="space-y-5 p-5 sm:p-6">
          <label className="block text-xs font-bold text-muted">
            {t("foodName")}
            <Input name="label" placeholder={t("foodNamePlaceholder")} defaultValue={initial?.label ?? ""} autoFocus className="mt-2 bg-white" required />
          </label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <FoodNumberField name="calories" label="kcal" defaultValue={initial?.calories ?? 0} />
            <FoodNumberField name="protein" label={`${t("protein")} (g)`} defaultValue={initial?.protein ?? 0} />
            <FoodNumberField name="carbs" label={`${t("carbs")} (g)`} defaultValue={initial?.carbs ?? 0} />
            <FoodNumberField name="fat" label={`${t("fat")} (g)`} defaultValue={initial?.fat ?? 0} />
          </div>
          <div className="flex flex-col-reverse gap-2 border-t border-black/[0.07] pt-5 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>{t("cancel")}</Button>
            <Button type="submit" disabled={saving}>
              {saving ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" /> : isEdit ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {saving ? t("saving") : isEdit ? t("saveEdit") : t("addFood")}
            </Button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

function FoodNumberField({ name, label, defaultValue = 0 }: { name: string; label: string; defaultValue?: number }) {
  return (
    <label className="text-xs font-bold text-muted">
      {label}
      <Input name={name} type="number" min="0" step="1" inputMode="numeric" defaultValue={defaultValue} className="mt-2 bg-white tabular-nums" required />
    </label>
  );
}

function AddFoodDialog({
  date,
  locale,
  onClose,
  onAddFromSearch,
  onAddManual,
  savingList,
  savingManual,
}: {
  date: string;
  locale: "tr" | "en";
  onClose: () => void;
  onAddFromSearch: (hit: FoodSearchHit, grams: number) => void;
  onAddManual: (event: FormEvent<HTMLFormElement>) => void;
  savingList: boolean;
  savingManual: boolean;
}) {
  const t = useTranslations("nutrition");
  const saving = savingList || savingManual;
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [results, setResults] = useState<FoodSearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [forceManual, setForceManual] = useState(false);
  const [selected, setSelected] = useState<FoodSearchHit | null>(null);
  const [grams, setGrams] = useState(100);
  const preview = selected ? macrosForHit(selected, grams) : null;
  const showManual = forceManual || (searched && !loading && debounced.length >= 2 && results.length === 0 && !selected);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (debounced.length < 2) {
      setResults([]);
      setSearched(false);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setSearched(false);
    void (async () => {
      try {
        const res = await fetch(
          `/api/nutrition/foods/search?q=${encodeURIComponent(debounced)}&locale=${locale}`,
        );
        const data = (await res.json()) as { items?: FoodSearchHit[] };
        if (cancelled) return;
        setResults(data.items ?? []);
        setSearched(true);
        if ((data.items ?? []).length > 0) setForceManual(false);
      } catch {
        if (!cancelled) {
          setResults([]);
          setSearched(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [debounced, locale]);

  return (
    <motion.div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <motion.div role="dialog" aria-modal="true" aria-labelledby="add-food-title" initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.98 }} transition={{ type: "spring", stiffness: 380, damping: 32 }} className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-[2rem] border border-white/10 bg-[#f3f4f5] shadow-2xl sm:rounded-[2rem]">
        <div className="titanium-dark relative shrink-0 overflow-hidden px-5 py-5 text-white sm:px-6">
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">{formatLongDate(date, locale)}</p>
              <h2 id="add-food-title" className="mt-1.5 text-2xl font-semibold tracking-[-0.04em]">{t("addFood")}</h2>
              <p className="mt-1 text-sm text-white/55">{t("addFoodBody")}</p>
            </div>
            <button type="button" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/75 transition hover:bg-white hover:text-black" aria-label={t("cancel")}><X className="h-4 w-4" /></button>
          </div>
          <div className="relative mt-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelected(null);
                setForceManual(false);
              }}
              placeholder={t("searchFoodPlaceholder")}
              autoFocus
              className="border-black/10 bg-white pl-10 text-foreground placeholder:text-muted focus:bg-white focus:text-foreground"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {loading && (
            <p className="flex items-center gap-2 text-sm text-muted">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/15 border-t-black" />
              {t("searchingFoods")}
            </p>
          )}

          {!selected && !showManual && results.length > 0 && (
            <ul className="overflow-hidden rounded-2xl border border-black/10 bg-white">
              {results.map((hit) => (
                <li key={hit.id} className="border-b border-black/[0.06] last:border-b-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(hit);
                      setGrams(hit.portions?.medium ?? 100);
                    }}
                    className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition hover:bg-black/[0.04]"
                  >
                    <span className="min-w-0 flex-1 font-semibold leading-5">{hit.label}</span>
                    <span className="shrink-0 text-xs tabular-nums text-muted">{hit.per100g.calories} / 100 g</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {!loading && searched && results.length === 0 && !showManual && debounced.length >= 2 && (
            <p className="text-sm text-muted">{t("noFoodResults")}</p>
          )}

          {selected && preview && (
            <div className="space-y-3 rounded-2xl border border-black/10 bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold leading-5">{selected.label}</p>
                <button type="button" className="text-xs font-bold text-muted hover:text-foreground" onClick={() => setSelected(null)}>
                  {t("changeFood")}
                </button>
              </div>
              <label className="block text-xs font-bold text-muted">
                {t("grams")}
                <Input
                  type="number"
                  min={1}
                  max={2000}
                  value={grams}
                  onChange={(e) => setGrams(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-2 bg-white text-lg font-semibold tabular-nums"
                />
                <span className="mt-1.5 block text-[11px] font-medium normal-case tracking-normal text-muted">{t("gramsHint")}</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["small", "portionSmall"],
                    ["medium", "portionMedium"],
                    ["large", "portionLarge"],
                  ] as const
                ).map(([size, labelKey]) => {
                  const value = selected.portions?.[size] ?? (size === "small" ? 50 : size === "medium" ? 100 : 150);
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setGrams(value)}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${grams === value ? "bg-black text-white" : "bg-black/[0.06] text-muted hover:bg-black/10"}`}
                    >
                      {t(labelKey)} · {value} g
                    </button>
                  );
                })}
              </div>
              <p className="rounded-2xl bg-black/[0.045] px-4 py-3 text-sm font-semibold tabular-nums">
                {preview.calories} kcal · P {preview.protein} · C {preview.carbs} · F {preview.fat}
              </p>
              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>{t("cancel")}</Button>
                <Button type="button" disabled={saving} onClick={() => onAddFromSearch(selected, grams)}>
                  {savingList ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" /> : <Plus className="h-4 w-4" />}
                  {savingList ? t("saving") : t("addFood")}
                </Button>
              </div>
            </div>
          )}

          {showManual && (
            <form onSubmit={onAddManual} className="space-y-4 rounded-2xl border border-black/10 bg-white p-4">
              <p className="text-sm font-semibold">{t("addManuallyInstead")}</p>
              <label className="block text-xs font-bold text-muted">
                {t("foodName")}
                <Input name="label" defaultValue={query.trim()} placeholder={t("foodNamePlaceholder")} className="mt-2 bg-white" required />
              </label>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <FoodNumberField name="calories" label="kcal" />
                <FoodNumberField name="protein" label={`${t("protein")} (g)`} />
                <FoodNumberField name="carbs" label={`${t("carbs")} (g)`} />
                <FoodNumberField name="fat" label={`${t("fat")} (g)`} />
              </div>
              <div className="flex flex-col-reverse gap-2 border-t border-black/[0.07] pt-4 sm:flex-row sm:justify-end">
                <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>{t("cancel")}</Button>
                <Button type="submit" disabled={saving}>
                  {savingManual ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" /> : <Plus className="h-4 w-4" />}
                  {savingManual ? t("saving") : t("addFood")}
                </Button>
              </div>
            </form>
          )}

          {!showManual && !selected && (
            <button
              type="button"
              onClick={() => {
                setForceManual(true);
                setSelected(null);
              }}
              className="text-xs font-bold text-muted underline-offset-2 hover:text-foreground hover:underline"
            >
              {t("addManuallyInstead")}
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

const DURATION_PRESETS = [
  { minutes: 15, labelKey: "dur15" as const },
  { minutes: 30, labelKey: "dur30" as const },
  { minutes: 45, labelKey: "dur45" as const },
  { minutes: 60, labelKey: "dur60" as const },
  { minutes: 90, labelKey: "dur90" as const },
  { minutes: 120, labelKey: "dur120" as const },
];

function ActivityDialog({
  locale,
  weightKg,
  onClose,
  onSave,
  saving,
  initial,
  mode = "create",
}: {
  locale: "tr" | "en";
  weightKg: number;
  onClose: () => void;
  onSave: (key: string, minutes: number) => void;
  saving: boolean;
  initial?: Pick<ActivityLog, "activity_key" | "duration_min"> | null;
  mode?: "create" | "edit";
}) {
  const t = useTranslations("nutrition");
  const isEdit = mode === "edit";
  const [activityKey, setActivityKey] = useState(initial?.activity_key ?? ACTIVITIES[0]?.key ?? "walk_brisk");
  const [minutes, setMinutes] = useState(initial?.duration_min ?? 30);
  const def = getActivity(activityKey);
  const preview = def ? caloriesBurned(def.met, weightKg, minutes) : 0;

  return (
    <motion.div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <motion.div role="dialog" aria-modal="true" aria-labelledby="activity-title" initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.98 }} transition={{ type: "spring", stiffness: 380, damping: 32 }} className="w-full max-w-xl overflow-hidden rounded-t-[2rem] border border-white/10 bg-[#f3f4f5] shadow-2xl sm:rounded-[2rem]">
        <div className="titanium-dark relative overflow-hidden px-5 py-5 text-white sm:px-6">
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <h2 id="activity-title" className="text-2xl font-semibold tracking-[-0.04em]">{isEdit ? t("editActivityTitle") : t("activityTitle")}</h2>
              <p className="mt-1 text-sm text-white/55">{t("activityBody")}</p>
            </div>
            <button type="button" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/75 transition hover:bg-white hover:text-black" aria-label={t("cancel")}><X className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="space-y-4 p-5 sm:p-6">
          <label className="block text-xs font-bold text-muted">
            {t("activityType")}
            <select
              value={activityKey}
              onChange={(e) => setActivityKey(e.target.value)}
              className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:border-black/30"
            >
              {ACTIVITIES.map((a) => (
                <option key={a.key} value={a.key}>
                  {locale === "tr" ? a.name_tr : a.name_en} (MET {a.met})
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-bold text-muted">
            {t("durationMin")}
            <Input
              type="number"
              min={1}
              max={600}
              value={minutes}
              onChange={(e) => setMinutes(Math.max(1, Number(e.target.value) || 1))}
              className="mt-2 bg-white text-lg font-semibold tabular-nums"
            />
            <span className="mt-1.5 block text-[11px] font-medium normal-case tracking-normal text-muted">{t("durationHint")}</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {DURATION_PRESETS.map((preset) => (
              <button
                key={preset.minutes}
                type="button"
                onClick={() => setMinutes(preset.minutes)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${minutes === preset.minutes ? "bg-black text-white" : "bg-black/[0.06] text-muted hover:bg-black/10"}`}
              >
                {t(preset.labelKey)}
              </button>
            ))}
          </div>
          <p className="rounded-2xl bg-black/[0.045] px-4 py-3 text-sm">
            <span className="font-semibold tabular-nums">~{preview} kcal</span>
            <span className="ml-2 text-muted">{t("burnEstimate", { weight: weightKg })}</span>
          </p>
          <div className="flex flex-col-reverse gap-2 border-t border-black/[0.07] pt-5 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>{t("cancel")}</Button>
            <Button type="button" disabled={saving || !def} onClick={() => onSave(activityKey, minutes)}>
              {saving ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" /> : isEdit ? <Check className="h-4 w-4" /> : <Zap className="h-4 w-4" />}
              {saving ? t("saving") : isEdit ? t("saveEdit") : t("addActivity")}
            </Button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function NutritionSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="h-16 w-64 rounded-2xl bg-black/[0.07]" />
      <div className="h-80 rounded-[2rem] bg-black/85" />
      <div className="grid gap-4 sm:grid-cols-2"><div className="h-44 rounded-[1.65rem] bg-black/[0.06]" /><div className="h-44 rounded-[1.65rem] bg-black/[0.06]" /></div>
    </div>
  );
}
