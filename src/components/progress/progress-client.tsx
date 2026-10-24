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
import { ChevronLeft, ChevronRight } from "lucide-react";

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

type SessionRow = {
  id: string;
  title: string;
  started_at: string;
  finished_at: string | null;
};

function startOfWeek(date: Date) {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0);
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  return d;
}

function addDays(date: Date, n: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function toISODate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function formatDay(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
  }).format(new Date(`${iso}T12:00:00`));
}

function formatFull(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${iso}T12:00:00`));
}

function avg(nums: number[]) {
  if (!nums.length) return null;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
}

function deltaLabel(curr: number | null, prev: number | null) {
  if (curr == null || prev == null) return null;
  const d = Math.round((curr - prev) * 10) / 10;
  if (d === 0) return "0";
  return d > 0 ? `+${d}` : `${d}`;
}

export function ProgressClient() {
  const t = useTranslations("progress");
  const locale = useLocale() as "tr" | "en";
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [prs, setPrs] = useState<PR[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [adherence, setAdherence] = useState({ hit: 0, total: 0 });
  const [weekOffset, setWeekOffset] = useState(0);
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

    const since = toISODate(addDays(new Date(), -120));

    const [
      { data: m },
      { data: p },
      { data: targets },
      { data: logs },
      { data: sess },
    ] = await Promise.all([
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
      supabase
        .from("workout_sessions")
        .select("id, title, started_at, finished_at")
        .eq("user_id", user.id)
        .gte("started_at", `${since}T00:00:00`)
        .order("started_at", { ascending: true })
        .limit(80),
    ]);

    setMetrics((m as Metric[]) ?? []);
    setPrs((p as PR[]) ?? []);
    setSessions((sess as SessionRow[]) ?? []);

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

  const weekStart = useMemo(
    () => addDays(startOfWeek(new Date()), weekOffset * 7),
    [weekOffset],
  );
  const weekEnd = useMemo(() => addDays(weekStart, 6), [weekStart]);
  const weekStartIso = toISODate(weekStart);
  const weekEndIso = toISODate(weekEnd);

  const weeklyRows = useMemo(() => {
    const groups = new Map<string, Metric[]>();
    for (const metric of metrics) {
      const key = toISODate(startOfWeek(new Date(`${metric.recorded_at}T12:00:00`)));
      groups.set(key, [...(groups.get(key) ?? []), metric]);
    }

    const sessionCounts = new Map<string, number>();
    for (const s of sessions) {
      const key = toISODate(startOfWeek(new Date(s.started_at)));
      sessionCounts.set(key, (sessionCounts.get(key) ?? 0) + 1);
    }

    return [...groups.keys()]
      .concat([...sessionCounts.keys()])
      .filter((v, i, arr) => arr.indexOf(v) === i)
      .sort()
      .map((week) => {
        const rows = groups.get(week) ?? [];
        const weights = rows
          .map((r) => r.weight_kg)
          .filter((v): v is number => v != null);
        const waists = rows
          .map((r) => r.waist_cm)
          .filter((v): v is number => v != null);
        const end = addDays(new Date(`${week}T12:00:00`), 6);
        return {
          week,
          label: `${formatDay(week, locale)} – ${formatDay(toISODate(end), locale)}`,
          weight: avg(weights),
          waist: avg(waists),
          entries: rows.length,
          workouts: sessionCounts.get(week) ?? 0,
        };
      });
  }, [metrics, sessions, locale]);

  const chartData = useMemo(
    () =>
      weeklyRows.map((row) => ({
        week: row.week,
        label: row.label,
        weight: row.weight,
        waist: row.waist,
        workouts: row.workouts,
      })),
    [weeklyRows],
  );

  const weekMetrics = useMemo(
    () =>
      metrics.filter(
        (m) => m.recorded_at >= weekStartIso && m.recorded_at <= weekEndIso,
      ),
    [metrics, weekStartIso, weekEndIso],
  );

  const weekSessions = useMemo(
    () =>
      sessions.filter((s) => {
        const d = s.started_at.slice(0, 10);
        return d >= weekStartIso && d <= weekEndIso;
      }),
    [sessions, weekStartIso, weekEndIso],
  );

  const thisWeek = weeklyRows.find((r) => r.week === weekStartIso);
  const prevWeek = weeklyRows.find(
    (r) => r.week === toISODate(addDays(weekStart, -7)),
  );
  const weightDelta = deltaLabel(thisWeek?.weight ?? null, prevWeek?.weight ?? null);
  const waistDelta = deltaLabel(thisWeek?.waist ?? null, prevWeek?.waist ?? null);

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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-4xl text-accent-strong">{t("title")}</h1>
        <div className="flex items-center gap-2 rounded-xl border border-border bg-white/70 px-2 py-1">
          <button
            type="button"
            className="rounded-lg p-2 hover:bg-black/5"
            onClick={() => setWeekOffset((v) => v - 1)}
            aria-label="prev"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="min-w-[160px] text-center text-sm font-semibold">
            {formatDay(weekStartIso, locale)} – {formatDay(weekEndIso, locale)}
          </div>
          <button
            type="button"
            className="rounded-lg p-2 hover:bg-black/5 disabled:opacity-40"
            onClick={() => setWeekOffset((v) => Math.min(0, v + 1))}
            disabled={weekOffset >= 0}
            aria-label="next"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t("weight")}
          value={thisWeek?.weight != null ? `${thisWeek.weight} kg` : "—"}
          delta={weightDelta}
        />
        <StatCard
          label={t("waist")}
          value={thisWeek?.waist != null ? `${thisWeek.waist} cm` : "—"}
          delta={waistDelta}
        />
        <StatCard
          label={locale === "tr" ? "Antrenman" : "Workouts"}
          value={String(weekSessions.length)}
        />
        <StatCard
          label={t("adherence")}
          value={t("adherenceDays", {
            hit: adherence.hit,
            total: Math.min(7, adherence.total),
          })}
        />
      </div>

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
        <Button className="mt-3" onClick={() => void addMetric()}>
          {t("addMetric")}
        </Button>
      </div>

      <div className="glass rounded-2xl p-4">
        <h2 className="font-display text-2xl">
          {locale === "tr" ? "Haftalık trend" : "Weekly trend"}
        </h2>
        <div className="mt-3 h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,26,20,0.08)" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11 }}
                interval="preserveStartEnd"
              />
              <YAxis tick={{ fontSize: 11 }} domain={["auto", "auto"]} />
              <Tooltip
                labelFormatter={(_, payload) =>
                  (payload?.[0]?.payload?.label as string) ?? ""
                }
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="weight"
                stroke="#1f6b4a"
                strokeWidth={2.5}
                dot={{ r: 4 }}
                connectNulls
                name={`${t("weight")} (kg)`}
                animationDuration={650}
              />
              <Line
                type="monotone"
                dataKey="waist"
                stroke="#e8a317"
                strokeWidth={2}
                dot={{ r: 3 }}
                connectNulls
                name={`${t("waist")} (cm)`}
                animationDuration={650}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <section className="glass rounded-2xl p-4">
        <h2 className="font-display text-2xl">
          {locale === "tr" ? "Haftalık tablo" : "Weekly table"}
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-2 py-2">{locale === "tr" ? "Tarih" : "Dates"}</th>
                <th className="px-2 py-2">{t("weight")}</th>
                <th className="px-2 py-2">{t("waist")}</th>
                <th className="px-2 py-2">{locale === "tr" ? "Antrenman" : "Workouts"}</th>
                <th className="px-2 py-2">{locale === "tr" ? "Ölçüm" : "Logs"}</th>
              </tr>
            </thead>
            <tbody>
              {weeklyRows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-2 py-6 text-muted">
                    —
                  </td>
                </tr>
              )}
              {[...weeklyRows].reverse().slice(0, 12).map((row, i, arr) => {
                const older = arr[i + 1];
                const wDelta = deltaLabel(row.weight, older?.weight ?? null);
                const waistD = deltaLabel(row.waist, older?.waist ?? null);
                return (
                  <tr
                    key={row.week}
                    className={`border-b border-border/60 last:border-0 ${
                      row.week === weekStartIso ? "bg-accent/5" : ""
                    }`}
                  >
                    <td className="px-2 py-3 font-medium">{row.label}</td>
                    <td className="px-2 py-3">
                      {row.weight ?? "—"}
                      {wDelta ? (
                        <span className="ml-2 text-xs text-muted">{wDelta}</span>
                      ) : null}
                    </td>
                    <td className="px-2 py-3">
                      {row.waist ?? "—"}
                      {waistD ? (
                        <span className="ml-2 text-xs text-muted">{waistD}</span>
                      ) : null}
                    </td>
                    <td className="px-2 py-3">{row.workouts}</td>
                    <td className="px-2 py-3 text-muted">{row.entries}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="glass rounded-2xl p-4">
        <h2 className="font-display text-2xl">
          {locale === "tr" ? "Bu haftanın kayıtları" : "This week’s logs"}
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted">
              <tr>
                <th className="px-2 py-2">{locale === "tr" ? "Tarih" : "Date"}</th>
                <th className="px-2 py-2">{t("weight")}</th>
                <th className="px-2 py-2">{t("waist")}</th>
                <th className="px-2 py-2">{t("notes")}</th>
              </tr>
            </thead>
            <tbody>
              {weekMetrics.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-2 py-6 text-muted">
                    —
                  </td>
                </tr>
              )}
              {[...weekMetrics].reverse().map((m) => (
                <tr key={m.id} className="border-b border-border/60 last:border-0">
                  <td className="px-2 py-3 font-medium">
                    {formatFull(m.recorded_at, locale)}
                  </td>
                  <td className="px-2 py-3">{m.weight_kg ?? "—"}</td>
                  <td className="px-2 py-3">{m.waist_cm ?? "—"}</td>
                  <td className="px-2 py-3 text-muted">{m.notes || "—"}</td>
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

function StatCard({
  label,
  value,
  delta,
}: {
  label: string;
  value: string;
  delta?: string | null;
}) {
  return (
    <div className="glass rounded-2xl p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">
        {label}
      </p>
      <p className="mt-2 font-display text-3xl text-accent-strong">{value}</p>
      {delta ? <p className="mt-1 text-xs text-muted">{delta}</p> : null}
    </div>
  );
}
