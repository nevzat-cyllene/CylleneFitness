import { setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { DashboardMotion } from "@/components/dashboard/dashboard-motion";
import { DashboardProgressOverview } from "@/components/dashboard/dashboard-progress-overview";
import type { Goal } from "@/lib/types";

type DashboardProfile = {
  display_name: string | null;
  goal: Goal | null;
  target_weight_kg: number | null;
};

type DashboardMetric = {
  recorded_at: string;
  weight_kg: number | null;
  waist_cm: number | null;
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
        .select("display_name, goal, target_weight_kg")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("body_metrics")
        .select("recorded_at, weight_kg, waist_cm")
        .eq("user_id", user.id)
        .order("recorded_at", { ascending: false })
        .limit(84),
    ]);

    profile = profileResult.data as DashboardProfile | null;
    metrics = ((metricsResult.data ?? []) as DashboardMetric[]).reverse();
  }

  return (
    <DashboardMotion>
      <DashboardProgressOverview
        name={profile?.display_name ?? null}
        goal={profile?.goal ?? null}
        targetWeightKg={profile?.target_weight_kg ?? null}
        metrics={metrics}
      />
    </DashboardMotion>
  );
}
