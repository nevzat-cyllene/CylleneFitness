"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { EXERCISES, MUSCLE_GROUPS } from "@/lib/exercises/data";
import type { MuscleGroup } from "@/lib/types";
import { BodyMap } from "@/components/exercise/body-map";
import { ExerciseDemo } from "@/components/exercise/exercise-demo";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export function LibraryClient() {
  const t = useTranslations("library");
  const locale = useLocale() as "tr" | "en";
  const [q, setQ] = useState("");
  const [muscle, setMuscle] = useState<MuscleGroup | "all">("all");
  const [side, setSide] = useState<"front" | "back">("front");
  const [activeId, setActiveId] = useState<string | null>(null);

  const list = useMemo(() => {
    return EXERCISES.filter((e) => {
      const name = locale === "tr" ? e.name_tr : e.name_en;
      const matchQ = !q || name.toLowerCase().includes(q.toLowerCase());
      const matchM =
        muscle === "all" ||
        e.muscle_group === muscle ||
        e.secondary_muscles?.includes(muscle);
      return matchQ && matchM;
    });
  }, [q, muscle, locale]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl text-accent-strong">{t("title")}</h1>
        <div className="mt-4">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("search")}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <BodyMap
          selected={muscle}
          onSelect={setMuscle}
          side={side}
          onSideChange={setSide}
        />

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Chip active={muscle === "all"} onClick={() => setMuscle("all")}>
              {t("all")}
            </Chip>
            {MUSCLE_GROUPS.map((m) => (
              <Chip key={m} active={muscle === m} onClick={() => setMuscle(m)}>
                {t(`muscles.${m}`)}
              </Chip>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {list.map((ex) => {
              const name = locale === "tr" ? ex.name_tr : ex.name_en;
              const active = activeId === ex.id;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onMouseEnter={() => setActiveId(ex.id)}
                  onFocus={() => setActiveId(ex.id)}
                  onClick={() => setActiveId(ex.id)}
                  className="glass rounded-2xl p-3 text-left transition hover:-translate-y-0.5"
                >
                  <ExerciseDemo exercise={ex} active={active} showMuscles={false} />
                  <div className="mt-3 flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">{name}</p>
                      <p className="text-xs text-muted">
                        {t(`muscles.${ex.muscle_group}`)} · {ex.equipment.join(", ")}
                      </p>
                    </div>
                    <Link
                      href={`/library/${ex.slug}`}
                      className="rounded-lg bg-accent-soft px-2 py-1 text-xs font-bold text-accent-strong"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {t("howTo")}
                    </Link>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="pt-2 text-[11px] text-muted">
            Exercise media: AscendAPI / ExerciseDB (non-commercial)
          </p>
        </div>
      </div>
    </div>
  );
}

function Chip({
  children,
  active,
  onClick,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full px-3 py-1 text-xs font-semibold",
        active ? "bg-accent text-white" : "bg-black/5 text-muted",
      )}
    >
      {children}
    </button>
  );
}
