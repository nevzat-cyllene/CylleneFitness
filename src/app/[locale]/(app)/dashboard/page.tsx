import { setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { DashboardMotion } from "@/components/dashboard/dashboard-motion";
import { DashboardProgressOverview } from "@/components/dashboard/dashboard-progress-overview";
import type { Goal } from "@/lib/types";

type DashboardProfile = {
  display_name: string | null;
  goal: Goal | null;
  height_cm: number | null;
  target_weight_kg: number | null;
};

type DashboardMetric = {
  id: string;
  recorded_at: string;
  weight_kg: number | null;
  height_cm: number | null;
  waist_cm: number | null;
  notes: string | null;
  created_at: string;
};

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: DashboardProfile | null = null;
  let metrics: DashboardMetric[] = [];

  if (user) {
    const [profileResult, metricsResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("display_name, goal, height_cm, target_weight_kg")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("body_metrics")
        .select("id, recorded_at, weight_kg, height_cm, waist_cm, notes, created_at")
        .eq("user_id", user.id)
        .order("recorded_at", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

    profile = profileResult.data as DashboardProfile | null;
    metrics = ((metricsResult.data ?? []) as DashboardMetric[]).reverse();
  }

  return (
    <DashboardMotion>
      <DashboardProgressOverview
        name={profile?.display_name ?? null}
        goal={profile?.goal ?? null}
        heightCm={profile?.height_cm ?? null}
        targetWeightKg={profile?.target_weight_kg ?? null}
        metrics={metrics}
      />
    </DashboardMotion>
  );
}
