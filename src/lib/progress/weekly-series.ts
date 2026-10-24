export type BodyMetricPoint = {
  recorded_at: string;
  weight_kg: number | null;
  waist_cm: number | null;
};

export type WeeklyAvg = {
  weekStart: string;
  weekEnd: string;
  weight: number | null;
  waist: number | null;
  entries: number;
};

export type InsightWindow = 2 | 4 | 8;

export type SeriesPoint = {
  weekStart: string;
  weekEnd: string;
  /** Relative label key: "today" | "weeksAgo" with count */
  weeksAgo: number;
  value: number | null;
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

export function toISODate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function avg(nums: number[]) {
  if (!nums.length) return null;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
}

/** Build Monday-based weekly averages from raw body metrics. */
export function buildWeeklyAverages(metrics: BodyMetricPoint[]): WeeklyAvg[] {
  const groups = new Map<string, BodyMetricPoint[]>();
  for (const m of metrics) {
    const key = toISODate(startOfWeek(new Date(`${m.recorded_at}T12:00:00`)));
    const list = groups.get(key) ?? [];
    list.push(m);
    groups.set(key, list);
  }

  return [...groups.keys()]
    .sort()
    .map((weekStart) => {
      const rows = groups.get(weekStart) ?? [];
      const weights = rows
        .map((r) => r.weight_kg)
        .filter((v): v is number => v != null);
      const waists = rows
        .map((r) => r.waist_cm)
        .filter((v): v is number => v != null);
      const weekEnd = toISODate(addDays(new Date(`${weekStart}T12:00:00`), 6));
      return {
        weekStart,
        weekEnd,
        weight: avg(weights),
        waist: avg(waists),
        entries: rows.length,
      };
    });
}

/**
 * Last `windowWeeks + 1` weekly points ending at current week
 * (window=2 → 3 points: 2 weeks ago, 1 week ago, today).
 */
export function insightSeries(
  weekly: WeeklyAvg[],
  metric: "weight" | "waist",
  windowWeeks: InsightWindow,
  now = new Date(),
): SeriesPoint[] {
  const currentStart = toISODate(startOfWeek(now));
  const byWeek = new Map(weekly.map((w) => [w.weekStart, w]));
  const points: SeriesPoint[] = [];

  for (let ago = windowWeeks; ago >= 0; ago--) {
    const weekStart = toISODate(addDays(new Date(`${currentStart}T12:00:00`), -ago * 7));
    const row = byWeek.get(weekStart);
    const weekEnd = toISODate(addDays(new Date(`${weekStart}T12:00:00`), 6));
    points.push({
      weekStart,
      weekEnd,
      weeksAgo: ago,
      value: row ? row[metric] : null,
    });
  }
  return points;
}

/** Delta: latest − oldest in series (signed). Null if either end missing. */
export function seriesDelta(points: SeriesPoint[]): number | null {
  if (points.length < 2) return null;
  const first = points.find((p) => p.value != null);
  const last = [...points].reverse().find((p) => p.value != null);
  if (!first || !last || first.weekStart === last.weekStart) return null;
  // Prefer window endpoints when both exist
  const start = points[0]?.value ?? null;
  const end = points[points.length - 1]?.value ?? null;
  if (start == null || end == null) return null;
  return Math.round((end - start) * 10) / 10;
}

/** Fixed 2-week delta from current week vs week−2. */
export function twoWeekDelta(
  weekly: WeeklyAvg[],
  metric: "weight" | "waist",
  now = new Date(),
): number | null {
  return seriesDelta(insightSeries(weekly, metric, 2, now));
}

export function formatSignedDelta(
  delta: number | null,
  unit: string,
  locale = "tr",
): string {
  if (delta == null) return "—";
  const sign = delta > 0 ? "+" : "";
  const n = delta.toLocaleString(locale === "en" ? "en-US" : "tr-TR", {
    maximumFractionDigits: 1,
  });
  return `${sign}${n} ${unit}`;
}

export function formatDateRange(
  weekStart: string,
  weekEnd: string,
  locale: string,
) {
  const fmt = (iso: string) =>
    new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "short",
    }).format(new Date(`${iso}T12:00:00`));
  return `${fmt(weekStart)} – ${fmt(weekEnd)}`;
}
