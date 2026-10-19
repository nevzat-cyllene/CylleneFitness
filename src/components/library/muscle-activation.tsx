"use client";

import { useTranslations } from "next-intl";
import type { Exercise, Locale } from "@/lib/types";
import {
  evidenceForIds,
  type EmgEvidence,
} from "@/lib/exercises/emg-evidence";

export function MuscleActivationPanel({
  exercise,
  locale,
  labels,
}: {
  exercise: Exercise;
  locale: Locale;
  labels: {
    title: string;
    scoreOf: string;
    noData: string;
    disclaimer: string;
    mvicHint: string;
    sources: string;
  };
}) {
  const tMuscles = useTranslations("library.muscles");
  const rows = exercise.muscle_activation;
  const evidenceIds = rows?.flatMap((r) => r.evidenceIds) ?? [];
  const sources = evidenceForIds(evidenceIds);

  return (
    <div className="glass rounded-2xl p-5">
      <h2 className="font-display text-xl">{labels.title}</h2>

      {!rows?.length ? (
        <p className="mt-3 text-sm text-muted">{labels.noData}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((row) => (
            <li key={row.muscle}>
              <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                <span className="font-semibold">
                  {tMuscles(row.muscle)}
                </span>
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
              <p className="mt-1 text-[11px] text-muted">
                {labels.mvicHint.replace("{pct}", row.mvic_pct.toFixed(1))}
              </p>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 text-[11px] leading-relaxed text-muted">
        {labels.disclaimer}
      </p>

      {sources.length > 0 && (
        <div className="mt-3 border-t border-black/8 pt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            {labels.sources}
          </p>
          <ul className="mt-2 space-y-2">
            {sources.map((s) => (
              <EvidenceLine key={s.id} evidence={s} locale={locale} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function EvidenceLine({
  evidence,
  locale,
}: {
  evidence: EmgEvidence;
  locale: Locale;
}) {
  const note = locale === "tr" ? evidence.note_tr : evidence.note_en;
  return (
    <li className="text-[11px] leading-snug text-muted">
      <a
        href={evidence.url}
        target="_blank"
        rel="noreferrer"
        className="font-medium text-accent-strong underline underline-offset-2"
      >
        {evidence.citation}
      </a>
      <span className="block opacity-80">{note}</span>
    </li>
  );
}
