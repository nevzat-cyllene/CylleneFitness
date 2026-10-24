"use client";

import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Minus,
  Plus,
  Ruler,
  Scale,
  Sparkles,
  Target,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import {
  buildWeeklyAverages,
  formatDateRange,
  formatSignedDelta,
  type BodyMetricPoint,
} from "@/lib/progress/weekly-series";
import type { Goal } from "@/lib/types";

type MetricKind = "weight" | "waist";

type ChartPoint = {
  weekStart: string;
  weekEnd: string;
  value: number;
};

type DashboardProgressOverviewProps = {
  name: string | null;
  goal: Goal | null;
  targetWeightKg: number | null;
  metrics: BodyMetricPoint[];
};

function localeTag(locale: string) {
  return locale === "tr" ? "tr-TR" : "en-US";
}

function formatNumber(value: number, locale: string) {
  return value.toLocaleString(localeTag(locale), {
    maximumFractionDigits: 1,
  });
}

function formatFullDate(date: string, locale: string) {
  return new Intl.DateTimeFormat(localeTag(locale), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00`));
}

function chartPoints(
  weekly: ReturnType<typeof buildWeeklyAverages>,
  metric: MetricKind,
) {
  return weekly
    .map((week) => ({
      weekStart: week.weekStart,
      weekEnd: week.weekEnd,
      value: week[metric],
    }))
    .filter((point): point is ChartPoint => point.value != null)
    .slice(-12);
}

function directionIcon(delta: number | null) {
  if (delta == null || delta === 0) return Minus;
  return delta > 0 ? ArrowUpRight : ArrowDownRight;
}

function deltaClass(
  metric: MetricKind,
  goal: Goal | null,
  delta: number | null,
) {
  if (delta == null || delta === 0) {
    return "border-black/8 bg-black/[0.035] text-muted";
  }

  const alignedWithGoal =
    (metric === "waist" && delta < 0) ||
    (metric === "weight" && goal === "fat_loss" && delta < 0) ||
    (metric === "weight" && goal === "muscle" && delta > 0);

  if (alignedWithGoal) {
    return "border-emerald-500/20 bg-emerald-50 text-emerald-800";
  }

  if (
    (metric === "waist" && delta > 0) ||
    (metric === "weight" && goal === "fat_loss" && delta > 0) ||
    (metric === "weight" && goal === "muscle" && delta < 0)
  ) {
    return "border-amber-500/25 bg-amber-50 text-amber-800";
  }

  return "border-sky-500/20 bg-sky-50 text-sky-800";
}

export function DashboardProgressOverview({
  name,
  goal,
  targetWeightKg,
  metrics,
}: DashboardProgressOverviewProps) {
  const t = useTranslations("dashboard");
  const goalT = useTranslations("onboarding.goals");
  const locale = useLocale();

  const weekly = useMemo(() => buildWeeklyAverages(metrics), [metrics]);
  const weight = useMemo(() => chartPoints(weekly, "weight"), [weekly]);
  const waist = useMemo(() => chartPoints(weekly, "waist"), [weekly]);
  const latestRecordedAt = metrics.at(-1)?.recorded_at ?? null;

  const goalLabel = goal
    ? {
        muscle: goalT("muscle"),
        fat_loss: goalT("fat_loss"),
        strength: goalT("strength"),
        general: goalT("general"),
      }[goal]
    : null;

  return (
    <div className="space-y-5 sm:space-y-6">
      <section className="relative isolate overflow-hidden rounded-[1.75rem] bg-accent-strong px-5 py-6 text-white shadow-xl shadow-[rgba(13,61,42,0.18)] sm:px-7 sm:py-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-emerald-300/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-[35%] h-56 w-56 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-12 left-[42%] h-32 w-32 rounded-full border border-white/10" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.16em] text-emerald-100/75">
              {t("progressEyebrow")}
            </p>
            <h1 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
              {t("greeting")}
              {name ? `, ${name}` : ""}.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-50/80 sm:text-base">
              {t("progressDescription")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            {goalLabel && (
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-emerald-50">
                <Target className="h-3.5 w-3.5" />
                {goalLabel}
              </span>
            )}
            {latestRecordedAt && (
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-emerald-50">
                <CalendarDays className="h-3.5 w-3.5" />
                {t("lastMeasurement")}: {formatFullDate(latestRecordedAt, locale)}
              </span>
            )}
            <Link
              href="/progress"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-accent-strong transition hover:-translate-y-0.5 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <Plus className="h-4 w-4" />
              {t("recordMeasurement")}
            </Link>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <MetricTrendCard
          metric="weight"
          title={t("weightTrend")}
          unit="kg"
          points={weight}
          goal={goal}
          targetWeightKg={targetWeightKg}
        />
        <MetricTrendCard
          metric="waist"
          title={t("waistTrend")}
          unit="cm"
          points={waist}
          goal={goal}
          targetWeightKg={null}
        />
      </div>
    </div>
  );
}

function MetricTrendCard({
  metric,
  title,
  unit,
  points,
  goal,
  targetWeightKg,
}: {
  metric: MetricKind;
  title: string;
  unit: string;
  points: ChartPoint[];
  goal: Goal | null;
  targetWeightKg: number | null;
}) {
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const latest = points.at(-1)?.value ?? null;
  const first = points[0]?.value ?? null;
  const delta =
    latest != null && first != null && points.length > 1
      ? Math.round((latest - first) * 10) / 10
      : null;
  const DirectionIcon = directionIcon(delta);
  const hasTrend = points.length >= 2;
  const isWeight = metric === "weight";
  const color = isWeight ? "#16845B" : "#D97721";
  const gradientId = `${metric}-trend-fill`;
  const range =
    points.length > 0
      ? formatDateRange(points[0]!.weekStart, points.at(-1)!.weekEnd, locale)
      : null;
  const emptyTitle = latest == null ? t("noMeasurements") : t("oneMoreMeasurement");
  const emptyBody =
    latest == null ? t("noMeasurementsBody") : t("oneMoreMeasurementBody");

  return (
    <section
      aria-labelledby={`${metric}-trend-title`}
      className="relative overflow-hidden rounded-[1.5rem] border border-border bg-white/78 p-5 shadow-[0_14px_34px_rgba(15,26,20,0.06)] backdrop-blur sm:p-6"
    >
      <div
        className={cn(
          "pointer-events-none absolute -right-12 -top-10 h-40 w-40 rounded-full blur-3xl",
          isWeight ? "bg-emerald-200/40" : "bg-orange-200/45",
        )}
      />
      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-lg",
                  isWeight
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-orange-100 text-orange-800",
                )}
              >
                {isWeight ? (
                  <Scale className="h-4 w-4" />
                ) : (
                  <Ruler className="h-4 w-4" />
                )}
              </span>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                {title}
              </p>
            </div>
            <p
              id={`${metric}-trend-title`}
              className="mt-3 font-display text-4xl font-semibold tabular-nums text-accent-strong"
            >
              {latest != null ? formatNumber(latest, locale) : "—"}
              <span className="ml-1 text-lg font-semibold text-muted">{unit}</span>
            </p>
          </div>

          {delta != null && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-bold tabular-nums",
                deltaClass(metric, goal, delta),
              )}
            >
              <DirectionIcon className="h-3.5 w-3.5" />
              {formatSignedDelta(delta, unit, locale)}
            </span>
          )}
        </div>

        <div className="mt-4 h-52 sm:h-60">
          {hasTrend ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={points} margin={{ top: 10, right: 2, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.26} />
                    <stop offset="96%" stopColor={color} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="rgba(15,26,20,0.08)"
                  strokeDasharray="4 5"
                />
                <XAxis
                  dataKey="weekStart"
                  axisLine={false}
                  tickLine={false}
                  minTickGap={28}
                  tick={{ fill: "#66756c", fontSize: 11 }}
                  tickFormatter={(value) =>
                    new Intl.DateTimeFormat(localeTag(locale), {
                      day: "2-digit",
                      month: "short",
                    }).format(new Date(`${value}T12:00:00`))
                  }
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#66756c", fontSize: 11 }}
                  tickFormatter={(value) => formatNumber(Number(value), locale)}
                  domain={["auto", "auto"]}
                  width={42}
                />
                <Tooltip
                  cursor={{ stroke: color, strokeDasharray: "4 4", strokeOpacity: 0.45 }}
                  contentStyle={{
                    border: "1px solid rgba(15, 26, 20, 0.1)",
                    borderRadius: "14px",
                    boxShadow: "0 12px 28px rgba(15, 26, 20, 0.12)",
                  }}
                  labelFormatter={(_, payload) => {
                    const point = payload?.[0]?.payload as ChartPoint | undefined;
                    return point
                      ? formatDateRange(point.weekStart, point.weekEnd, locale)
                      : "";
                  }}
                  formatter={(value) => [
                    `${formatNumber(Number(value), locale)} ${unit}`,
                    title,
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={color}
                  strokeWidth={3}
                  fill={`url(#${gradientId})`}
                  dot={{ r: 3.5, fill: color, stroke: "#fff", strokeWidth: 2 }}
                  activeDot={{ r: 5, fill: color, stroke: "#fff", strokeWidth: 2 }}
                  animationDuration={650}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-border bg-black/[0.025] px-6 text-center">
              <div className="max-w-xs">
                <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-white text-accent shadow-sm">
                  <Sparkles className="h-4 w-4" />
                </span>
                <p className="mt-3 text-sm font-bold text-accent-strong">{emptyTitle}</p>
                <p className="mt-1 text-xs leading-5 text-muted">{emptyBody}</p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-3 text-xs text-muted">
          <span>
            {hasTrend
              ? `${t("measurementWeeks", { count: points.length })} · ${t("trendChange")}`
              : t("latestValue")}
          </span>
          {isWeight && targetWeightKg != null ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-accent-strong">
              <Target className="h-3.5 w-3.5 text-accent" />
              {t("targetWeight")}: {formatNumber(targetWeightKg, locale)} kg
            </span>
          ) : (
            range && <span className="font-medium">{range}</span>
          )}
        </div>
      </div>
    </section>
  );
}
