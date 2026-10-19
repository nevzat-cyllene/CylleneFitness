"use client";

import {
  SCIENCE_CONTEXT,
  allEmgEvidence,
} from "@/lib/exercises/emg-evidence";

export function ScienceSourcesFooter({
  locale = "en",
  className,
}: {
  locale?: "tr" | "en";
  className?: string;
}) {
  const sources = allEmgEvidence();
  const who = SCIENCE_CONTEXT.who;
  const title =
    locale === "tr" ? "Bilimsel kaynaklar" : "Science sources";
  const media =
    locale === "tr"
      ? "Görseller: AscendAPI / ExerciseDB (ticari olmayan kullanım)."
      : "Media: AscendAPI / ExerciseDB (non-commercial).";
  const whoNote = locale === "tr" ? who.note_tr : who.note_en;
  const emgNote =
    locale === "tr"
      ? "Kas puanları yalnızca yayınlanmış EMG/%MVIC verisi olan hareketlerde gösterilir; uydurma puan yoktur. EMG hipertrofi garantisi değildir."
      : "Muscle scores appear only where published EMG/%MVIC data exist — nothing is invented. EMG is not a hypertrophy guarantee.";

  return (
    <div
      className={
        className ??
        "space-y-2 border-t border-black/8 pt-4 text-[11px] leading-relaxed text-muted"
      }
    >
      <p className="font-semibold uppercase tracking-wide">{title}</p>
      <p>{media}</p>
      <p>{emgNote}</p>
      <ul className="space-y-1.5">
        <li>
          <a
            href={who.url}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2"
          >
            {who.citation}
          </a>
          <span className="block opacity-80">{whoNote}</span>
        </li>
        {sources.map((s) => (
          <li key={s.id}>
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
  );
}
