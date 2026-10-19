"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { toast } from "sonner";
import type { Experience, Goal } from "@/lib/types";
import { cn } from "@/lib/utils";

export function OnboardingForm() {
  const t = useTranslations("onboarding");
  const tc = useTranslations("cta");
  const router = useRouter();
  const [goal, setGoal] = useState<Goal>("muscle");
  const [experience, setExperience] = useState<Experience>("beginner");
  const [days, setDays] = useState(3);
  const [loading, setLoading] = useState(false);

  const goals: Goal[] = ["muscle", "fat_loss", "strength", "general"];
  const levels: Experience[] = ["beginner", "intermediate", "advanced"];

  async function save() {
    setLoading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error("Auth required");
      setLoading(false);
      return;
    }
    const { error } = await supabase
      .from("profiles")
      .update({
        goal,
        experience,
        days_per_week: days,
        onboarding_done: true,
      })
      .eq("id", user.id);

    if (error) {
      toast.error(error.message);
      setLoading(false);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-lg space-y-8">
      <div>
        <h1 className="font-display text-4xl text-accent-strong">{t("title")}</h1>
      </div>

      <section>
        <p className="mb-3 text-sm font-semibold text-muted">{t("goal")}</p>
        <div className="grid grid-cols-2 gap-2">
          {goals.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGoal(g)}
              className={cn(
                "rounded-xl border px-3 py-3 text-left text-sm font-semibold",
                goal === g
                  ? "border-accent bg-accent-soft text-accent-strong"
                  : "border-border bg-white/70",
              )}
            >
              {t(`goals.${g}`)}
            </button>
          ))}
        </div>
      </section>

      <section>
        <p className="mb-3 text-sm font-semibold text-muted">{t("experience")}</p>
        <div className="flex flex-wrap gap-2">
          {levels.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setExperience(l)}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-semibold",
                experience === l ? "bg-accent text-white" : "bg-black/5",
              )}
            >
              {t(`levels.${l}`)}
            </button>
          ))}
        </div>
      </section>

      <section>
        <p className="mb-3 text-sm font-semibold text-muted">{t("days")}</p>
        <div className="flex gap-2">
          {[2, 3, 4, 5, 6].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={cn(
                "h-11 w-11 rounded-xl text-sm font-bold",
                days === d ? "bg-accent text-white" : "bg-white border border-border",
              )}
            >
              {d}
            </button>
          ))}
        </div>
      </section>

      <Button className="w-full" size="lg" onClick={save} disabled={loading}>
        {tc("continue")}
      </Button>
    </div>
  );
}
