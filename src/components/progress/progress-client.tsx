"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { getExercise } from "@/lib/exercises/data";
import { motion } from "framer-motion";
import { targetsFromProfile } from "@/lib/nutrition/recalc-from-profile";
import type { ActivityLevel, Goal, Sex } from "@/lib/types";
import { Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  buildWeeklyAverages,
  formatDateRange,
  formatSignedDelta,
  insightSeries,
  seriesDelta,
  twoWeekDelta,
  type InsightWindow,
} from "@/lib/progress/weekly-series";

type Metric = {
  id: string;
  recorded_at: string;
  weight_kg: number | null;
  height_cm: number | null;
  waist_cm: number | null;
  notes: string | null;
};

type PR = {
  id: string;
  exercise_id: string;
  weight_kg: number;
  reps: number;
  achieved_at: string;
};

type FocusMetric = "weight" | "waist";

function formatFull(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${iso}T12:00:00`));
}

function insightSubtitle(
  delta: number | null,
  windowWeeks: InsightWindow,
  unit: string,
  locale: string,
  t: (key: string, values?: Record<string, string | number>) => string,
) {
  if (delta == null) return t("notEnoughData");
  const abs = Math.abs(delta).toLocaleString(
    locale === "en" ? "en-US" : "tr-TR",
    { maximumFractionDigits: 1 },
  );
  if (delta < 0) {
    return t("insightDown", { weeks: windowWeeks, value: abs, unit });
  }
  if (delta > 0) {
    return t("insightUp", { weeks: windowWeeks, value: abs, unit });
  }
  return t("insightFlat", { weeks: windowWeeks });
}

function kpiClass(delta: number | null) {
  if (delta == null) return "text-muted";
  if (delta < 0) return "text-[var(--success)]";
  if (delta > 0) return "text-[#b45309]";
  return "text-muted";
}

export function ProgressClient() {
  const t = useTranslations("progress");
  const locale = useLocale() as "tr" | "en";
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [prs, setPrs] = useState<PR[]>([]);
  const [focus, setFocus] = useState<FocusMetric>("waist");
  const [windowWeeks, setWindowWeeks] = useState<InsightWindow>(2);
  const [weight, setWeight] = useState("");
  const [waist, setWaist] = useState("");
  const [height, setHeight] = useState("");
  const [notes, setNotes] = useState("");

  async function load() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: m }, { data: p }] = await Promise.all([
      supabase
        .from("body_metrics")
        .select("*")
        .eq("user_id", user.id)
        .order("recorded_at", { ascending: true })
        .limit(120),
      supabase
        .from("personal_records")
        .select("*")
        .eq("user_id", user.id)
        .order("achieved_at", { ascending: false })
        .limit(12),
    ]);

    setMetrics((m as Metric[]) ?? []);
    setPrs((p as PR[]) ?? []);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const weekly = useMemo(() => buildWeeklyAverages(metrics), [metrics]);

  const series = useMemo(
    () => insightSeries(weekly, focus, windowWeeks),
    [weekly, focus, windowWeeks],
  );

  const focusDelta = useMemo(() => seriesDelta(series), [series]);
  const weight2w = useMemo(() => twoWeekDelta(weekly, "weight"), [weekly]);
  const waist2w = useMemo(() => twoWeekDelta(weekly, "waist"), [weekly]);

  const chartData = useMemo(
    () =>
      series.map((p) => ({
        label:
          p.weeksAgo === 0
            ? t("relToday")
            : t("relWeeksAgo", { n: p.weeksAgo }),
        value: p.value,
        range: formatDateRange(p.weekStart, p.weekEnd, locale),
      })),
    [series, t, locale],
  );

  const unit = focus === "weight" ? "kg" : "cm";
  const title =
    focus === "waist" ? t("waistChangeTitle") : t("weightChangeTitle");

  const tableRows = useMemo(() => {
    return [...series].reverse().map((p, i, arr) => {
      const older = arr[i + 1];
      let delta: number | null = null;
      if (p.value != null && older?.value != null) {
        delta = Math.round((p.value - older.value) * 10) / 10;
      }
      return {
        key: p.weekStart,
        range: formatDateRange(p.weekStart, p.weekEnd, locale),
        value: p.value,
        delta,
        relative:
          p.weeksAgo === 0
            ? t("relToday")
            : t("relWeeksAgo", { n: p.weeksAgo }),
      };
    });
  }, [series, locale, t]);

  async function maybeRecalcTargets(newWeightKg: number) {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase
      .from("profiles")
      .select(
        "sex, birth_year, height_cm, goal, activity_level, days_per_week, weekly_rate_pct, target_weight_kg",
      )
      .eq("id", user.id)
      .maybeSingle();

    const { data: existing } = await supabase
      .from("nutrition_targets")
      .select("source")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing?.source === "manual") return;

    const recent = await supabase
      .from("body_metrics")
      .select("weight_kg, recorded_at")
      .eq("user_id", user.id)
      .not("weight_kg", "is", null)
      .order("recorded_at", { ascending: false })
      .limit(14);

    const weights = (recent.data ?? [])
      .map((r) => r.weight_kg as number)
      .filter(Boolean);
    if (weights.length < 2) return;

    const latestAvg =
      weights.slice(0, Math.min(7, weights.length)).reduce((a, b) => a + b, 0) /
      Math.min(7, weights.length);
    const older = weights.slice(Math.min(7, weights.length));
    if (!older.length) return;
    const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
    const changePct = Math.abs((latestAvg - olderAvg) / olderAvg) * 100;
    if (changePct < 1.5) return;

    const plan = targetsFromProfile(
      {
        sex: profile?.sex as Sex | null,
        birth_year: profile?.birth_year ?? null,
        height_cm: profile?.height_cm ?? null,
        goal: profile?.goal as Goal | null,
        activity_level: profile?.activity_level as ActivityLevel | null,
        days_per_week: profile?.days_per_week ?? null,
        weekly_rate_pct: profile?.weekly_rate_pct ?? null,
        target_weight_kg: profile?.target_weight_kg ?? null,
      },
      newWeightKg,
    );
    if (!plan) return;

    await supabase.from("nutrition_targets").upsert({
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
  }

  async function addMetric() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const weightNum = weight ? Number(weight) : null;
    const { error } = await supabase.from("body_metrics").insert({
      user_id: user.id,
      weight_kg: weightNum,
      waist_cm: waist ? Number(waist) : null,
      height_cm: height ? Number(height) : null,
      notes: notes || null,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("OK");
      if (weightNum) void maybeRecalcTargets(weightNum);
      setWeight("");
      setWaist("");
      setHeight("");
      setNotes("");
      void load();
    }
  }

  async function shareSummary() {
    const text = [
      title,
      insightSubtitle(focusDelta, windowWeeks, unit, locale, t),
      `${t("kpiWeight2w")}: ${formatSignedDelta(weight2w, "kg", locale)}`,
      `${t("kpiWaist2w")}: ${formatSignedDelta(waist2w, "cm", locale)}`,
    ].join("\n");

    try {
      if (navigator.share) {
        await navigator.share({ title: t("title"), text });
      } else {
        await navigator.clipboard.writeText(text);
        toast.success(t("copied"));
      }
    } catch {
      // user cancelled share
    }
  }

  const recentLogs = useMemo(
    () => [...metrics].reverse().slice(0, 8),
    [metrics],
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <h1 className="font-display text-4xl text-accent-strong">{t("title")}</h1>

      <div className="flex flex-wrap gap-2">
        <Chip active={focus === "waist"} onClick={() => setFocus("waist")}>
          {t("waist")}
        </Chip>
        <Chip active={focus === "weight"} onClick={() => setFocus("weight")}>
          {t("weight")}
        </Chip>
      </div>

      {/* Insight report card — reference layout */}
      <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-black sm:text-2xl">
              {title}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {insightSubtitle(focusDelta, windowWeeks, unit, locale, t)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void shareSummary()}
            className="rounded-xl border border-border p-2 text-muted transition hover:bg-black/5 hover:text-accent-strong"
            aria-label={t("share")}
          >
            <Share2 size={18} />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {([2, 4, 8] as InsightWindow[]).map((w) => (
            <Chip
              key={w}
              active={windowWeeks === w}
              onClick={() => setWindowWeeks(w)}
            >
              {t("windowWeeks", { n: w })}
            </Chip>
          ))}
        </div>

        <div className="mt-6 h-64 sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="4 4"
                vertical={false}
                stroke="rgba(15,26,20,0.1)"
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: "#6b7280" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#6b7280" }}
                axisLine={false}
                tickLine={false}
                domain={["auto", "auto"]}
                width={44}
                unit={` ${unit}`}
              />
              <Tooltip
                formatter={(v) => [
                  v == null ? "—" : `${v} ${unit}`,
                  focus === "waist" ? t("waist") : t("weight"),
                ]}
                labelFormatter={(_, payload) =>
                  (payload?.[0]?.payload?.range as string) ?? ""
                }
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#3b82f6"
                strokeWidth={2.5}
                dot={{ r: 5, fill: "#3b82f6", strokeWidth: 0 }}
                activeDot={{ r: 6 }}
                connectNulls
                animationDuration={650}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-6 grid gap-6 border-t border-border/80 pt-5 sm:grid-cols-2">
          <div>
            <p className="text-sm text-muted">{t("kpiWeight2w")}</p>
            <p
              className={cn(
                "mt-1 font-display text-3xl font-semibold tabular-nums",
                kpiClass(weight2w),
              )}
            >
              {formatSignedDelta(weight2w, "kg", locale)}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted">{t("kpiWaist2w")}</p>
            <p
              className={cn(
                "mt-1 font-display text-3xl font-semibold tabular-nums",
                kpiClass(waist2w),
              )}
            >
              {formatSignedDelta(waist2w, "cm", locale)}
            </p>
          </div>
        </div>
      </section>

      <div className="glass rounded-2xl p-4">
        <p className="mb-2 text-sm font-semibold">{t("addMetric")}</p>
        <div className="grid gap-2 sm:grid-cols-4">
          <Input
            placeholder={t("weight")}
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            inputMode="decimal"
          />
          <Input
            placeholder={t("waist")}
            value={waist}
            onChange={(e) => setWaist(e.target.value)}
            inputMode="decimal"
          />
          <Input
            placeholder={t("height")}
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            inputMode="decimal"
          />
          <Input
            placeholder={t("notes")}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        <p className="mt-2 text-xs text-muted">{t("waistHint")}</p>
        <Button className="mt-3" onClick={() => void addMetric()}>
          {t("addMetric")}
        </Button>
      </div>

      <section className="glass rounded-2xl p-4">
        <h2 className="font-display text-2xl">{t("weeklyTable")}</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-2 py-2">{t("colPeriod")}</th>
                <th className="px-2 py-2">{t("colDates")}</th>
                <th className="px-2 py-2">
                  {focus === "waist" ? t("waist") : t("weight")}
                </th>
                <th className="px-2 py-2">Δ</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-2 py-6 text-muted">
                    —
                  </td>
                </tr>
              )}
              {tableRows.map((row) => (
                <tr
                  key={row.key}
                  className="border-b border-border/60 last:border-0"
                >
                  <td className="px-2 py-3 font-medium">{row.relative}</td>
                  <td className="px-2 py-3 text-muted">{row.range}</td>
                  <td className="px-2 py-3 tabular-nums">
                    {row.value != null ? `${row.value} ${unit}` : "—"}
                  </td>
                  <td
                    className={cn(
                      "px-2 py-3 tabular-nums",
                      kpiClass(row.delta),
                    )}
                  >
                    {row.delta == null
                      ? "—"
                      : formatSignedDelta(row.delta, unit, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="glass rounded-2xl p-4">
        <h2 className="font-display text-xl">{t("recentLogs")}</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[400px] text-left text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted">
              <tr>
                <th className="px-2 py-2">{t("colDates")}</th>
                <th className="px-2 py-2">{t("weight")}</th>
                <th className="px-2 py-2">{t("waist")}</th>
              </tr>
            </thead>
            <tbody>
              {recentLogs.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-2 py-6 text-muted">
                    —
                  </td>
                </tr>
              )}
              {recentLogs.map((m) => (
                <tr
                  key={m.id}
                  className="border-b border-border/60 last:border-0"
                >
                  <td className="px-2 py-2.5 font-medium">
                    {formatFull(m.recorded_at, locale)}
                  </td>
                  <td className="px-2 py-2.5">{m.weight_kg ?? "—"}</td>
                  <td className="px-2 py-2.5">{m.waist_cm ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="font-display text-xl">{t("prs")}</h2>
        <div className="mt-3 space-y-2">
          {prs.length === 0 && <p className="text-sm text-muted">—</p>}
          {prs.map((pr) => {
            const ex = getExercise(pr.exercise_id);
            const name = ex
              ? locale === "tr"
                ? ex.name_tr
                : ex.name_en
              : pr.exercise_id;
            return (
              <div
                key={pr.id}
                className="flex items-center justify-between rounded-xl border border-border bg-white/60 px-3 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold">{name}</p>
                  <p className="text-xs text-muted">
                    {formatFull(pr.achieved_at.slice(0, 10), locale)}
                  </p>
                </div>
                <span>
                  {pr.weight_kg} kg × {pr.reps}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}

function Chip({
  children,
  active,
  onClick,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full px-3 py-1.5 text-xs font-semibold transition",
        active ? "bg-accent text-white" : "bg-black/5 text-muted hover:bg-black/10",
      )}
    >
      {children}
    </button>
  );
}
