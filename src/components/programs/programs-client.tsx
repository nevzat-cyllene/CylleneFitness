"use client";

import { useLocale, useTranslations } from "next-intl";
import { PROGRAMS } from "@/lib/programs/data";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

export function ProgramsClient() {
  const t = useTranslations("programs");
  const locale = useLocale() as "tr" | "en";
  const router = useRouter();

  async function setActive(programId: string) {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase
      .from("profiles")
      .update({ active_program_id: programId })
      .eq("id", user.id);
    if (error) toast.error(error.message);
    else {
      toast.success(locale === "tr" ? "Program seçildi" : "Program selected");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl text-accent-strong">{t("title")}</h1>
      <div className="grid gap-4">
        {PROGRAMS.map((p) => (
          <article key={p.id} className="glass rounded-2xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl">
                  {locale === "tr" ? p.name_tr : p.name_en}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {locale === "tr" ? p.description_tr : p.description_en}
                </p>
                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-accent">
                  {p.daysPerWeek} {t("days")} · {p.level}
                </p>
              </div>
              <Button variant="outline" onClick={() => void setActive(p.id)}>
                {t("select")}
              </Button>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {p.days.map((d) => (
                <div
                  key={d.day}
                  className="rounded-xl border border-border bg-white/60 p-3"
                >
                  <p className="text-sm font-bold">
                    {locale === "tr" ? d.title_tr : d.title_en}
                  </p>
                  <p className="text-xs text-muted">
                    {d.exerciseIds.length} exercises · {d.sets}×{d.reps}
                  </p>
                  <Link
                    href={`/workout?program=${p.id}&day=${d.day}`}
                    className="mt-2 inline-block"
                  >
                    <Button size="sm">{t("startDay")}</Button>
                  </Link>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
