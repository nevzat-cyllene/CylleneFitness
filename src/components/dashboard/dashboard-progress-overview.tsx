"use client";

import { FormEvent, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  Minus,
  Plus,
  Ruler,
  Scale,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import type { Goal } from "@/lib/types";

type DashboardMetric = {
  id: string;
  recorded_at: string;
  weight_kg: number | null;
  height_cm: number | null;
  waist_cm: number | null;
  notes: string | null;
  created_at: string;
};

type DashboardProgressOverviewProps = {
  name: string | null;
  goal: Goal | null;
  heightCm: number | null;
  targetWeightKg: number | null;
  metrics: DashboardMetric[];
};

type ChangeTone = "positive" | "negative" | "neutral";

type MetricKind = "weight" | "waist";

function localeTag(locale: string) {
  return locale === "tr" ? "tr-TR" : "en-US";
}

function localDateISO(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatNumber(value: number, locale: string) {
  return value.toLocaleString(localeTag(locale), { maximumFractionDigits: 1 });
}

function formatDate(date: string, locale: string, long = false) {
  return new Intl.DateTimeFormat(localeTag(locale), {
    day: "2-digit",
    month: long ? "long" : "short",
    ...(long ? { year: "numeric" as const } : {}),
  }).format(new Date(`${date}T12:00:00`));
}

function parseOptionalNumber(value: string) {
  if (!value.trim()) return null;
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeMetrics(metrics: DashboardMetric[]) {
  const latestByDate = new Map<string, DashboardMetric>();
  [...metrics]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .forEach((metric) => latestByDate.set(metric.recorded_at, metric));
  return [...latestByDate.values()].sort((a, b) =>
    a.recorded_at.localeCompare(b.recorded_at),
  );
}

function weightChangeTone(
  previousWeight: number | null | undefined,
  currentWeight: number | null,
  heightCm: number | null,
  targetWeightKg: number | null,
): ChangeTone {
  if (previousWeight == null || currentWeight == null || heightCm == null || heightCm <= 0) {
    return "neutral";
  }

  const delta = currentWeight - previousWeight;
  if (Math.abs(delta) < 0.05) return "neutral";

  const bmi = currentWeight / Math.pow(heightCm / 100, 2);
  if (bmi >= 25) return delta < 0 ? "positive" : "negative";
  if (bmi < 18.5) return delta > 0 ? "positive" : "negative";

  if (targetWeightKg != null) {
    const closerToTarget =
      Math.abs(currentWeight - targetWeightKg) <
      Math.abs(previousWeight - targetWeightKg);
    const fartherFromTarget =
      Math.abs(currentWeight - targetWeightKg) >
      Math.abs(previousWeight - targetWeightKg);
    if (closerToTarget) return "positive";
    if (fartherFromTarget) return "negative";
  }

  return "neutral";
}

function ChangeIcon({
  delta,
  className,
}: {
  delta: number | null;
  className?: string;
}) {
  if (delta == null || Math.abs(delta) < 0.05) {
    return <Minus className={className} />;
  }
  return delta > 0 ? (
    <ArrowUpRight className={className} />
  ) : (
    <ArrowDownRight className={className} />
  );
}

export function DashboardProgressOverview({
  name,
  goal,
  heightCm,
  targetWeightKg,
  metrics,
}: DashboardProgressOverviewProps) {
  const t = useTranslations("dashboard");
  const goalT = useTranslations("onboarding.goals");
  const locale = useLocale();
  const router = useRouter();
  const [rows, setRows] = useState(() => normalizeMetrics(metrics));
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    date: localDateISO(),
    weight: "",
    waist: "",
    notes: "",
  });

  const today = localDateISO();
  const last30 = useMemo(() => {
    const cutoff = new Date();
    cutoff.setHours(12, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - 29);
    const cutoffISO = localDateISO(cutoff);
    return rows.filter(
      (row) => row.recorded_at >= cutoffISO && row.recorded_at <= today,
    );
  }, [rows, today]);

  const latest = rows.at(-1) ?? null;
  const recordedHeight = [...rows]
    .reverse()
    .find((row) => row.height_cm != null)?.height_cm ?? null;
  const bmiHeightCm = heightCm ?? recordedHeight;
  const firstWeight = last30.find((row) => row.weight_kg != null)?.weight_kg ?? null;
  const latestWeight = [...last30].reverse().find((row) => row.weight_kg != null)?.weight_kg ?? null;
  const firstWaist = last30.find((row) => row.waist_cm != null)?.waist_cm ?? null;
  const latestWaist = [...last30].reverse().find((row) => row.waist_cm != null)?.waist_cm ?? null;
  const weightDelta =
    firstWeight != null && latestWeight != null
      ? Math.round((latestWeight - firstWeight) * 10) / 10
      : null;
  const waistDelta =
    firstWaist != null && latestWaist != null
      ? Math.round((latestWaist - firstWaist) * 10) / 10
      : null;

  const goalLabel = goal ? goalT(goal) : null;
  const targetDistance =
    latestWeight != null && targetWeightKg != null
      ? Math.round(Math.abs(latestWeight - targetWeightKg) * 10) / 10
      : null;

  function formForDate(date: string) {
    const existing = rows.find((row) => row.recorded_at === date);
    return {
      date,
      weight: existing?.weight_kg?.toString() ?? "",
      waist: existing?.waist_cm?.toString() ?? "",
      notes: existing?.notes ?? "",
    };
  }

  function openMeasurement(date = today) {
    setForm(formForDate(date));
    setDialogOpen(true);
  }

  async function saveMeasurement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const weight = parseOptionalNumber(form.weight);
    const waist = parseOptionalNumber(form.waist);

    if (weight == null && waist == null) {
      toast.error(t("measurementRequired"));
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) throw userError ?? new Error("Missing user");

      const { data: existing, error: lookupError } = await supabase
        .from("body_metrics")
        .select("id, recorded_at, weight_kg, height_cm, waist_cm, notes, created_at")
        .eq("user_id", user.id)
        .eq("recorded_at", form.date)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (lookupError) throw lookupError;

      const payload = {
        recorded_at: form.date,
        weight_kg: weight ?? existing?.weight_kg ?? null,
        waist_cm: waist ?? existing?.waist_cm ?? null,
        height_cm: existing?.height_cm ?? null,
        notes: form.notes.trim() || existing?.notes || null,
      };

      const result = existing
        ? await supabase
            .from("body_metrics")
            .update(payload)
            .eq("id", existing.id)
            .select("id, recorded_at, weight_kg, height_cm, waist_cm, notes, created_at")
            .single()
        : await supabase
            .from("body_metrics")
            .insert({ user_id: user.id, ...payload })
            .select("id, recorded_at, weight_kg, height_cm, waist_cm, notes, created_at")
            .single();

      if (result.error) throw result.error;
      const saved = result.data as DashboardMetric;
      setRows((current) =>
        normalizeMetrics([
          ...current.filter((row) => row.recorded_at !== saved.recorded_at),
          saved,
        ]),
      );
      setDialogOpen(false);
      router.refresh();
      toast.success(t("measurementSaved"));
    } catch (error) {
      console.error(error);
      toast.error(t("measurementSaveError"));
    } finally {
      setSaving(false);
    }
  }

  const tableRows = useMemo(() => {
    return last30
      .map((row, index) => {
        const previousWeight = [...last30]
          .slice(0, index)
          .reverse()
          .find((item) => item.weight_kg != null)?.weight_kg;
        return {
          ...row,
          delta:
            row.weight_kg != null && previousWeight != null
              ? Math.round((row.weight_kg - previousWeight) * 10) / 10
              : null,
          tone: weightChangeTone(
            previousWeight,
            row.weight_kg,
            bmiHeightCm,
            targetWeightKg,
          ),
        };
      })
      .reverse();
  }, [bmiHeightCm, last30, targetWeightKg]);

  return (
    <div className="min-w-0 space-y-4 pb-6 sm:space-y-6 sm:pb-8">
      <section className="titanium-dark metal-shine soft-grid relative isolate overflow-hidden rounded-[1.5rem] px-4 py-5 text-white shadow-[0_24px_70px_rgba(0,0,0,0.24)] sm:rounded-[2rem] sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-[var(--electric)]/25 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-[22%] h-px w-52 bg-gradient-to-r from-transparent via-white/45 to-transparent" />
        <div className="relative grid gap-4 sm:gap-7 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="min-w-0 max-w-2xl">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/55 sm:text-[11px] sm:tracking-[0.2em]">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              {t("progressEyebrow")}
            </div>
            <h1 className="mt-2.5 text-2xl font-semibold leading-[1.08] tracking-[-0.045em] sm:mt-4 sm:text-5xl sm:leading-[1.05]">
              {t("greeting")}{name ? `, ${name}` : ""}.
            </h1>
            <p className="mt-2 line-clamp-2 max-w-xl text-sm leading-5 text-white/62 sm:mt-3 sm:line-clamp-none sm:leading-6 sm:text-base">
              {t("progressDescription")}
            </p>
          </div>

          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:max-w-md lg:justify-end">
            <div className="flex flex-wrap gap-2">
              {goalLabel && (
                <span className="inline-flex h-9 items-center gap-2 rounded-full border border-white/12 bg-white/[0.07] px-3 text-xs font-semibold text-white/75 backdrop-blur sm:h-10 sm:px-3.5">
                  <Target className="h-3.5 w-3.5 text-cyan-300" />
                  {goalLabel}
                </span>
              )}
              {latest && (
                <button
                  type="button"
                  onClick={() => openMeasurement(latest.recorded_at)}
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-white/12 bg-white/[0.07] px-3 text-xs font-semibold text-white/75 transition hover:bg-white/12 sm:h-10 sm:px-3.5"
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  {formatDate(latest.recorded_at, locale, true)}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => openMeasurement()}
              className="group inline-flex h-11 w-full items-center justify-center gap-3 rounded-full bg-white pl-4 pr-2 text-sm font-bold text-black shadow-[0_10px_30px_rgba(0,0,0,0.25)] transition hover:-translate-y-0.5 sm:h-12 sm:w-auto"
            >
              <CalendarDays className="h-4 w-4" />
              {t("recordMeasurement")}
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black text-white transition group-hover:rotate-6">
                <Plus className="h-4 w-4" />
              </span>
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
        <SummaryCard
          label={t("currentWeight")}
          value={latestWeight != null ? `${formatNumber(latestWeight, locale)} kg` : "—"}
          icon={<Scale className="h-4 w-4" />}
        />
        <SummaryCard
          label={t("currentWaist")}
          value={latestWaist != null ? `${formatNumber(latestWaist, locale)} cm` : "—"}
          icon={<Ruler className="h-4 w-4" />}
        />
        <SummaryCard
          label={t("thirtyDayChange")}
          value={weightDelta != null ? `${weightDelta > 0 ? "+" : ""}${formatNumber(weightDelta, locale)} kg` : "—"}
          icon={<ChangeIcon delta={weightDelta} className="h-4 w-4" />}
        />
        <SummaryCard
          label={t("targetDistance")}
          value={targetDistance != null ? `${formatNumber(targetDistance, locale)} kg` : "—"}
          icon={<Target className="h-4 w-4" />}
          note={targetWeightKg != null ? `${t("targetWeight")}: ${formatNumber(targetWeightKg, locale)} kg` : undefined}
        />
      </section>

      <section className="grid min-w-0 gap-3 sm:gap-4 xl:grid-cols-2">
        <MetricBarCard
          kind="weight"
          title={t("weightTrend")}
          unit="kg"
          rows={last30}
          locale={locale}
          delta={weightDelta}
        />
        <MetricBarCard
          kind="waist"
          title={t("waistTrend")}
          unit="cm"
          rows={last30}
          locale={locale}
          delta={waistDelta}
        />
      </section>

      <section className="titanium-panel min-w-0 overflow-hidden rounded-[1.35rem] sm:rounded-[1.65rem]">
        <div className="flex flex-col gap-3 border-b border-black/[0.07] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
              {t("last30Days")}
            </p>
            <h2 className="mt-1 text-lg font-semibold tracking-[-0.03em] sm:text-xl">
              {t("measurementHistory")}
            </h2>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-black/[0.05] px-3 py-1.5 text-xs font-semibold text-muted">
            <Check className="h-3.5 w-3.5 text-[var(--success)]" />
            {t("trackedDays", { count: last30.length })}
          </span>
        </div>

        {tableRows.length ? (
          <>
            <div className="divide-y divide-black/[0.06] sm:hidden">
              {tableRows.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => openMeasurement(row.recorded_at)}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition active:bg-black/[0.03]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{formatDate(row.recorded_at, locale, true)}</p>
                    <p className="mt-1 text-xs tabular-nums text-muted">
                      {row.weight_kg != null ? `${formatNumber(row.weight_kg, locale)} kg` : "—"}
                      {" · "}
                      {row.waist_cm != null ? `${formatNumber(row.waist_cm, locale)} cm` : "—"}
                    </p>
                  </div>
                  <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold tabular-nums ${row.tone === "positive" ? "bg-emerald-500/12 text-emerald-700" : row.tone === "negative" ? "bg-rose-500/12 text-rose-700" : "bg-black/[0.045] text-muted"}`}>
                    <ChangeIcon delta={row.delta} className="h-3 w-3" />
                    {row.delta != null ? `${row.delta > 0 ? "+" : ""}${formatNumber(row.delta, locale)}` : "—"}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
                </button>
              ))}
            </div>
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[620px] border-collapse text-left">
                <thead>
                  <tr className="text-[11px] font-bold uppercase tracking-[0.13em] text-muted">
                    <th className="px-5 py-3.5 sm:px-6">{t("date")}</th>
                    <th className="px-4 py-3.5">{t("weight")}</th>
                    <th className="px-4 py-3.5">{t("waist")}</th>
                    <th className="px-4 py-3.5">{t("change")}</th>
                    <th className="px-5 py-3.5 text-right sm:px-6"><span className="sr-only">{t("edit")}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row) => (
                    <tr key={row.id} className="group border-t border-black/[0.055] text-sm transition hover:bg-white/65">
                      <td className="px-5 py-4 font-semibold sm:px-6">{formatDate(row.recorded_at, locale, true)}</td>
                      <td className="px-4 py-4 tabular-nums">{row.weight_kg != null ? `${formatNumber(row.weight_kg, locale)} kg` : "—"}</td>
                      <td className="px-4 py-4 tabular-nums text-muted">{row.waist_cm != null ? `${formatNumber(row.waist_cm, locale)} cm` : "—"}</td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${row.tone === "positive" ? "bg-emerald-500/12 text-emerald-700" : row.tone === "negative" ? "bg-rose-500/12 text-rose-700" : "bg-black/[0.045] text-muted"}`}>
                          <ChangeIcon delta={row.delta} className="h-3.5 w-3.5" />
                          {row.delta != null ? `${row.delta > 0 ? "+" : ""}${formatNumber(row.delta, locale)} kg` : "—"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right sm:px-6">
                        <button
                          type="button"
                          onClick={() => openMeasurement(row.recorded_at)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-black hover:text-white"
                          aria-label={t("edit")}
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <EmptyMeasurements onAdd={() => openMeasurement()} />
        )}
      </section>

      <AnimatePresence>
        {dialogOpen && (
          <MeasurementDialog
            form={form}
            setForm={setForm}
            onDateChange={(date) => setForm(formForDate(date))}
            onClose={() => !saving && setDialogOpen(false)}
            onSubmit={saveMeasurement}
            saving={saving}
            today={today}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  note,
  icon,
}: {
  label: string;
  value: string;
  note?: string;
  icon: React.ReactNode;
}) {
  return (
    <article className="titanium-panel group rounded-[1.2rem] p-3.5 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(0,0,0,0.09)] sm:rounded-[1.35rem] sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[11px] font-semibold text-muted sm:text-xs">{label}</p>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black text-white shadow-sm sm:h-8 sm:w-8">{icon}</span>
      </div>
      <p className="mt-3 text-xl font-semibold tracking-[-0.04em] tabular-nums sm:mt-5 sm:text-2xl">{value}</p>
      {note && <p className="mt-1 truncate text-[10px] text-muted sm:text-[11px]">{note}</p>}
    </article>
  );
}

function MetricBarCard({
  kind,
  title,
  unit,
  rows,
  locale,
  delta,
}: {
  kind: MetricKind;
  title: string;
  unit: string;
  rows: DashboardMetric[];
  locale: string;
  delta: number | null;
}) {
  const t = useTranslations("dashboard");
  const isWeight = kind === "weight";
  const data = rows
    .filter((row) => (isWeight ? row.weight_kg : row.waist_cm) != null)
    .map((row) => ({
      date: row.recorded_at,
      label: formatDate(row.recorded_at, locale),
      value: (isWeight ? row.weight_kg : row.waist_cm) as number,
    }));
  const values = data.map((point) => point.value);
  const minimum = values.length ? Math.floor(Math.min(...values) - 1) : 0;
  const maximum = values.length ? Math.ceil(Math.max(...values) + 1) : 100;
  const color = isWeight ? "#161719" : "#1478ff";
  const latest = data.at(-1)?.value ?? null;

  return (
    <article className="titanium-panel relative min-w-0 overflow-hidden rounded-[1.35rem] p-4 sm:rounded-[1.65rem] sm:p-6">
      <div className={`pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full blur-3xl ${isWeight ? "bg-black/8" : "bg-blue-400/15"}`} />
      <div className="relative flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
            {isWeight ? <Scale className="h-3.5 w-3.5" /> : <Ruler className="h-3.5 w-3.5 text-[var(--electric)]" />}
            {title}
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-[-0.045em] tabular-nums sm:text-3xl">
            {latest != null ? formatNumber(latest, locale) : "—"}
            <span className="ml-1 text-sm font-medium text-muted sm:text-base">{unit}</span>
          </p>
        </div>
        {delta != null && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-black/[0.07] bg-white/65 px-2.5 py-1.5 text-xs font-bold tabular-nums text-muted shadow-sm">
            <ChangeIcon delta={delta} className="h-3.5 w-3.5" />
            {delta > 0 ? "+" : ""}{formatNumber(delta, locale)} {unit}
          </span>
        )}
      </div>

      <div className="mt-4 h-48 min-w-0 w-full sm:mt-5 sm:h-56">
        {data.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 8, right: 2, left: -18, bottom: 0 }}
            >
              <CartesianGrid vertical={false} stroke="rgba(16,17,19,0.08)" strokeDasharray="4 6" />
              <XAxis dataKey="label" axisLine={false} tickLine={false} minTickGap={24} tick={{ fill: "#71747a", fontSize: 10 }} />
              <YAxis axisLine={false} tickLine={false} domain={[minimum, maximum]} width={46} tick={{ fill: "#71747a", fontSize: 10 }} tickFormatter={(value) => formatNumber(Number(value), locale)} />
              <Tooltip
                cursor={{ stroke: "rgba(15,16,18,0.18)", strokeWidth: 1 }}
                contentStyle={{ border: "1px solid rgba(0,0,0,.09)", borderRadius: 14, boxShadow: "0 14px 35px rgba(0,0,0,.12)" }}
                labelFormatter={(_, payload) => {
                  const point = payload?.[0]?.payload as { date: string } | undefined;
                  return point ? formatDate(point.date, locale, true) : "";
                }}
                formatter={(value) => [`${formatNumber(Number(value), locale)} ${unit}`, title]}
              />
              <Line
                dataKey="value"
                type="monotone"
                stroke={color}
                strokeWidth={3}
                dot={{ r: 4.5, fill: color, stroke: "#fff", strokeWidth: 2 }}
                activeDot={{ r: 6, fill: color, stroke: "#fff", strokeWidth: 2 }}
                connectNulls
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-black/10 bg-white/40 px-6 text-center">
            <div>
              <Sparkles className="mx-auto h-5 w-5 text-muted" />
              <p className="mt-2 text-sm font-semibold">{t("noMeasurements")}</p>
              <p className="mt-1 text-xs text-muted">{t("noMeasurementsBody")}</p>
            </div>
          </div>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-black/[0.06] pt-3 text-xs text-muted">
        <span>{t("last30Days")}</span>
        <span>{t("trackedDays", { count: data.length })}</span>
      </div>
    </article>
  );
}

function EmptyMeasurements({ onAdd }: { onAdd: () => void }) {
  const t = useTranslations("dashboard");
  return (
    <div className="px-5 py-12 text-center sm:px-6">
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-black text-white">
        <Scale className="h-5 w-5" />
      </span>
      <h3 className="mt-4 text-lg font-semibold">{t("noMeasurements")}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted">{t("noMeasurementsBody")}</p>
      <Button type="button" onClick={onAdd} className="mt-5">
        <Plus className="h-4 w-4" />
        {t("recordMeasurement")}
      </Button>
    </div>
  );
}

function MeasurementDialog({
  form,
  setForm,
  onDateChange,
  onClose,
  onSubmit,
  saving,
  today,
}: {
  form: { date: string; weight: string; waist: string; notes: string };
  setForm: React.Dispatch<React.SetStateAction<{ date: string; weight: string; waist: string; notes: string }>>;
  onDateChange: (date: string) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  saving: boolean;
  today: string;
}) {
  const t = useTranslations("dashboard");
  return (
    <motion.div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="measurement-dialog-title"
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 380, damping: 32 }}
        className="w-full max-w-xl overflow-hidden rounded-t-[2rem] border border-white/10 bg-[#f3f4f5] shadow-2xl sm:rounded-[2rem]"
      >
        <div className="titanium-dark relative overflow-hidden px-5 py-5 text-white sm:px-6">
          <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-blue-500/25 blur-3xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">{t("measurementEntry")}</p>
              <h2 id="measurement-dialog-title" className="mt-1.5 text-2xl font-semibold tracking-[-0.04em]">{t("addMeasurementTitle")}</h2>
              <p className="mt-1 text-sm text-white/55">{t("addMeasurementBody")}</p>
            </div>
            <button type="button" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/75 transition hover:bg-white hover:text-black" aria-label={t("cancel")}>
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-5 p-5 sm:p-6">
          <label className="block text-xs font-bold text-muted">
            {t("date")}
            <Input
              type="date"
              value={form.date}
              max={today}
              onChange={(event) => onDateChange(event.target.value)}
              required
              className="mt-2"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <MeasurementField label={t("weight")} unit="kg" value={form.weight} onChange={(value) => setForm((current) => ({ ...current, weight: value }))} />
            <MeasurementField label={t("waist")} unit="cm" value={form.waist} onChange={(value) => setForm((current) => ({ ...current, waist: value }))} />
          </div>
          <label className="block text-xs font-bold text-muted">
            {t("notes")}
            <textarea
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
              placeholder={t("notesPlaceholder")}
              rows={3}
              className="mt-2 w-full resize-none rounded-xl border border-black/10 bg-white/80 px-3 py-3 text-sm outline-none transition placeholder:text-muted/65 focus:border-black/30 focus:bg-white focus:ring-4 focus:ring-black/[0.055]"
            />
          </label>
          <div className="flex flex-col-reverse gap-2 border-t border-black/[0.07] pt-5 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>{t("cancel")}</Button>
            <Button type="submit" disabled={saving}>
              {saving ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" /> : <Check className="h-4 w-4" />}
              {saving ? t("saving") : t("saveMeasurement")}
            </Button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

function MeasurementField({ label, unit, value, onChange }: { label: string; unit: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-xs font-bold text-muted">
      {label}
      <div className="relative mt-2">
        <Input type="number" min="1" max="300" step="0.1" inputMode="decimal" value={value} onChange={(event) => onChange(event.target.value)} className="pr-11 tabular-nums" />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-semibold text-muted">{unit}</span>
      </div>
    </label>
  );
}
