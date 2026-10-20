"use client";

import { useTranslations } from "next-intl";
import type { Exercise } from "@/lib/types";
import { evidenceForIds } from "@/lib/exercises/emg-evidence";

export function MuscleActivationPanel({
  exercise,
  labels,
}: {
  exercise: Exercise;
  labels: {
    title: string;
    scoreOf: string;
    sources: string;
  };
}) {
  const tMuscles = useTranslations("library.muscles");
  const rows = exercise.muscle_activation;
  if (!rows?.length) return null;

  const sources = evidenceForIds(rows.flatMap((r) => r.evidenceIds));

  return (
    <div className="glass rounded-2xl p-5">
      <h2 className="font-display text-xl">{labels.title}</h2>
      <ul className="mt-4 space-y-3">
        {rows.map((row) => (
          <li key={row.muscle}>
            <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
              <span className="font-semibold">{tMuscles(row.muscle)}</span>
              <span className="tabular-nums font-bold text-accent-strong">
                {labels.scoreOf
                  .replace("{score}", String(row.score))
                  .replace("{max}", String(row.max))}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-black/8">
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${(row.score / row.max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>

      {sources.length > 0 && (
        <div className="mt-4 border-t border-black/8 pt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            {labels.sources}
          </p>
          <ul className="mt-2 space-y-1.5">
            {sources.map((s) => (
              <li key={s.id} className="text-[11px] leading-snug text-muted">
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2"
                >
                  {s.citation}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
