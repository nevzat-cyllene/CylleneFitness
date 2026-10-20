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
  Legend,
} from "recharts";
import { getExercise } from "@/lib/exercises/data";
import { motion } from "framer-motion";
import { targetsFromProfile } from "@/lib/nutrition/recalc-from-profile";
import type { ActivityLevel, Goal, Sex } from "@/lib/types";

type Metric = {
  id: string;
  recorded_at: string;
  weight_kg: number | null;
  height_cm: number | null;
  waist_cm: number | null;
};

type PR = {
  id: string;
  exercise_id: string;
  weight_kg: number;
  reps: number;
  achieved_at: string;
};

function movingAverage(
  points: { date: string; weight: number | null }[],
  window = 7,
) {
  return points.map((_, i) => {
    const slice = points.slice(Math.max(0, i - window + 1), i + 1);
    const vals = slice
      .map((p) => p.weight)
      .filter((w): w is number => w != null);
    if (!vals.length) return null;
    return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
  });
}

function weekKey(date: string) {
  const d = new Date(`${date}T12:00:00`);
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  return d.toISOString().slice(0, 10);
}

export function ProgressClient() {
  const t = useTranslations("progress");
  const locale = useLocale() as "tr" | "en";
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [prs, setPrs] = useState<PR[]>([]);
  const [adherence, setAdherence] = useState({ hit: 0, total: 0 });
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
    const [{ data: m }, { data: p }, { data: targets }, { data: logs }] =
      await Promise.all([
        supabase
          .from("body_metrics")
          .select("*")
          .eq("user_id", user.id)
          .order("recorded_at", { ascending: true })
          .limit(60),
        supabase
          .from("personal_records")
          .select("*")
          .eq("user_id", user.id)
          .order("achieved_at", { ascending: false })
          .limit(20),
        supabase
          .from("nutrition_targets")
          .select("calories")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("nutrition_logs")
          .select("logged_on, calories")
          .eq("user_id", user.id)
          .gte(
            "logged_on",
            new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
          ),
      ]);
    setMetrics((m as Metric[]) ?? []);
    setPrs((p as PR[]) ?? []);

    const calTarget = targets?.calories ?? 2200;
    const byDay = new Map<string, number>();
    for (const row of logs ?? []) {
      byDay.set(
        row.logged_on,
        (byDay.get(row.logged_on) ?? 0) + (row.calories ?? 0),
      );
    }
    let hit = 0;
    for (const total of byDay.values()) {
      if (Math.abs(total - calTarget) / calTarget <= 0.1) hit += 1;
    }
    setAdherence({ hit, total: Math.max(byDay.size, 7) });
  }

  useEffect(() => {
    void load();
  }, []);

  const chartData = useMemo(() => {
    const base = metrics.map((m) => ({
      date: m.recorded_at.slice(5),
      weight: m.weight_kg,
      waist: m.waist_cm,
    }));
    const trend = movingAverage(base);
    return base.map((row, i) => ({
      ...row,
      trend: trend[i],
    }));
  }, [metrics]);

  const weeklyData = useMemo(() => {
    const groups = new Map<string, Metric[]>();
    for (const metric of metrics) {
      const key = weekKey(metric.recorded_at);
      groups.set(key, [...(groups.get(key) ?? []), metric]);
    }
    return [...groups.entries()].map(([week, rows]) => {
      const values = (key: "weight_kg" | "waist_cm") =>
        rows.map((row) => row[key]).filter((v): v is number => v != null);
      const avg = (values: number[]) =>
        values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null;
      const end = new Date(`${week}T12:00:00`);
      end.setDate(end.getDate() + 6);
      return {
        week,
        label: `${new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short" }).format(new Date(`${week}T12:00:00`))} – ${new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short" }).format(end)}`,
        weight: avg(values("weight_kg")),
        waist: avg(values("waist_cm")),
        count: rows.length,
      };
    }).sort((a, b) => a.week.localeCompare(b.week));
  }, [metrics, locale]);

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

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <h1 className="font-display text-4xl text-accent-strong">{t("title")}</h1>

      <div className="glass rounded-2xl p-4">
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

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="glass rounded-2xl p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {t("adherence")}
          </p>
          <p className="mt-2 font-display text-3xl text-accent">
            {t("adherenceDays", {
              hit: adherence.hit,
              total: Math.min(7, adherence.total),
            })}
          </p>
          <p className="mt-1 text-xs text-muted">{t("adherenceHint")}</p>
        </div>
      </div>

      <div className="glass h-80 rounded-2xl p-4">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,26,20,0.08)" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} domain={["auto", "auto"]} />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="weight"
              stroke="#1f6b4a"
              strokeWidth={2}
              dot={false}
              name={t("weight")}
              animationDuration={700}
              opacity={0.45}
            />
            <Line
              type="monotone"
              dataKey="trend"
              stroke="#1f6b4a"
              strokeWidth={2.5}
              dot={false}
              name={t("trend")}
              animationDuration={700}
            />
            <Line
              type="monotone"
              dataKey="waist"
              stroke="#e8a317"
              strokeWidth={2}
              dot={false}
              name={t("waist")}
              animationDuration={700}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <section className="glass rounded-2xl p-4">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl">{locale === "tr" ? "Haftalık özet" : "Weekly summary"}</h2>
            <p className="text-xs text-muted">{locale === "tr" ? "Trendler haftalık ortalamalarla yumuşatılır." : "Trends are smoothed using weekly averages."}</p>
          </div>
          <span className="text-xs text-muted">{weeklyData.length} {locale === "tr" ? "hafta" : "weeks"}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted">
              <tr>
                <th className="px-2 py-2">{locale === "tr" ? "Hafta" : "Week"}</th>
                <th className="px-2 py-2">{t("weight")} (kg)</th>
                <th className="px-2 py-2">{t("waist")} (cm)</th>
                <th className="px-2 py-2">{locale === "tr" ? "Kayıt" : "Entries"}</th>
              </tr>
            </thead>
            <tbody>
              {weeklyData.slice(-12).reverse().map((row) => (
                <tr key={row.week} className="border-b border-border/60 last:border-0">
                  <td className="px-2 py-3 font-medium">{row.label}</td>
                  <td className="px-2 py-3">{row.weight ?? "—"}</td>
                  <td className="px-2 py-3">{row.waist ?? "—"}</td>
                  <td className="px-2 py-3 text-muted">{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl">{t("prs")}</h2>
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
                <span className="font-semibold">{name}</span>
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
