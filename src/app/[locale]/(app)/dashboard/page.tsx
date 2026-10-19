import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { getProgram } from "@/lib/programs/data";
import { calcStreak } from "@/lib/fitness";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { DashboardMotion } from "@/components/dashboard/dashboard-motion";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("dashboard");
  const tc = await getTranslations("cta");
  const tn = await getTranslations("nutrition");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: {
    display_name?: string | null;
    active_program_id?: string | null;
  } | null = null;
  let sessions: {
    id: string;
    title: string;
    started_at: string;
    finished_at: string | null;
  }[] = [];
  let metric: { weight_kg: number | null; waist_cm: number | null } | null =
    null;
  let targets: { calories: number; protein: number } | null = null;
  let todayCals = 0;
  let todayProtein = 0;

  const today = new Date().toISOString().slice(0, 10);

  if (user) {
    const [p, s, m, tg, logs] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase
        .from("workout_sessions")
        .select("id, title, started_at, finished_at")
        .eq("user_id", user.id)
        .order("started_at", { ascending: false })
        .limit(8),
      supabase
        .from("body_metrics")
        .select("*")
        .eq("user_id", user.id)
        .order("recorded_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("nutrition_targets")
        .select("calories, protein")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("nutrition_logs")
        .select("calories, protein")
        .eq("user_id", user.id)
        .eq("logged_on", today),
    ]);
    profile = p.data;
    sessions = s.data ?? [];
    metric = m.data;
    targets = tg.data;
    todayCals = (logs.data ?? []).reduce(
      (a, row) => a + (row.calories ?? 0),
      0,
    );
    todayProtein = (logs.data ?? []).reduce(
      (a, row) => a + (row.protein ?? 0),
      0,
    );
  }

  const streak = calcStreak(sessions.map((s) => s.started_at));
  const program = getProgram(profile?.active_program_id ?? "full-body-3");
  const todayDay = program?.days[0];
  const calTarget = targets?.calories ?? 2200;
  const proteinTarget = targets?.protein ?? 160;
  const calLeft = Math.max(0, calTarget - todayCals);
  const proteinPct = Math.min(
    100,
    Math.round((todayProtein / Math.max(proteinTarget, 1)) * 100),
  );

  return (
    <DashboardMotion>
      <div className="space-y-6">
        <div>
          <p className="text-sm font-semibold text-muted">
            {t("greeting")}
            {profile?.display_name ? `, ${profile.display_name}` : ""}
          </p>
          <h1 className="font-display text-4xl text-accent-strong">
            CylleneFitness
          </h1>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="glass rounded-2xl p-4 sm:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              {t("today")}
            </p>
            {program && todayDay ? (
              <>
                <h2 className="mt-1 font-display text-2xl">
                  {locale === "tr" ? program.name_tr : program.name_en}
                </h2>
                <p className="text-sm text-muted">
                  {locale === "tr" ? todayDay.title_tr : todayDay.title_en} ·{" "}
                  {todayDay.exerciseIds.length} exercises
                </p>
                <Link
                  href={`/workout?program=${program.id}&day=${todayDay.day}`}
                  className="mt-4 inline-block"
                  prefetch
                >
                  <Button>{tc("startWorkout")}</Button>
                </Link>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm">{t("noProgram")}</p>
                <Link href="/programs" className="mt-4 inline-block">
                  <Button variant="outline">{t("quickStart")}</Button>
                </Link>
              </>
            )}
          </div>

          <div className="glass rounded-2xl p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              {t("streak")}
            </p>
            <p className="mt-2 font-display text-5xl text-accent">{streak}</p>
            <p className="text-sm text-muted">{t("streakUnit")}</p>
          </div>
        </div>

        <div className="glass rounded-2xl p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                {t("nutritionToday")}
              </p>
              <p className="mt-1 font-display text-4xl tabular-nums text-accent-strong">
                {calLeft}
              </p>
              <p className="text-sm text-muted">{t("caloriesLeft")}</p>
            </div>
            <div className="text-right text-sm">
              <p className="font-semibold">
                {todayCals}/{calTarget} {tn("calories").toLowerCase()}
              </p>
              <p className="mt-1 text-muted">
                {t("proteinHit")}: {todayProtein}/{proteinTarget}g
              </p>
              <div className="mt-2 h-1.5 w-36 overflow-hidden rounded-full bg-black/10">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${proteinPct}%` }}
                />
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/nutrition">
              <Button size="sm">{t("logFood")}</Button>
            </Link>
            <Link href="/progress">
              <Button size="sm" variant="secondary">
                {t("weighIn")}
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="glass rounded-2xl p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              {t("lastMetric")}
            </p>
            {metric ? (
              <p className="mt-2 text-sm font-semibold">
                {metric.weight_kg ?? "—"} kg · bel {metric.waist_cm ?? "—"} cm
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted">—</p>
            )}
            <Link
              href="/progress"
              className="mt-3 inline-block text-sm font-semibold text-accent"
            >
              →
            </Link>
          </div>
          <div className="glass rounded-2xl p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              {t("quickStart")}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/library">
                <Button size="sm" variant="secondary">
                  Library
                </Button>
              </Link>
              <Link href="/nutrition">
                <Button size="sm" variant="secondary">
                  Nutrition
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <section>
          <h2 className="font-display text-2xl">{t("recent")}</h2>
          <div className="mt-3 space-y-2">
            {sessions.length === 0 && (
              <p className="text-sm text-muted">{t("emptySessions")}</p>
            )}
            {sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-border bg-white/60 px-3 py-3 text-sm"
              >
                <span className="font-semibold">{s.title}</span>
                <span className="text-muted">
                  {new Date(s.started_at).toLocaleDateString(
                    locale === "tr" ? "tr-TR" : "en-US",
                  )}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </DashboardMotion>
  );
}
