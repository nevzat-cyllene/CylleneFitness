"use client";

import type { MuscleGroup } from "@/lib/types";
import { cn } from "@/lib/utils";

type Part = { id: MuscleGroup; label: string; d: string };

const FRONT: Part[] = [
  { id: "shoulders", label: "Omuz", d: "M36 30c7-5 21-5 28 0l-3 9c-7-3-15-3-22 0z" },
  { id: "chest", label: "Göğüs", d: "M34 40c7-3 25-3 32 0v16c-8 7-24 7-32 0z" },
  { id: "biceps", label: "Biceps", d: "M24 42c3-1 7 1 8 6v16c-4 3-9 1-11-4zm44 0c-3-1-7 1-8 6v16c4 3 9 1 11-4z" },
  { id: "core", label: "Karın", d: "M40 58h20v24c-4 5-16 5-20 0z" },
  { id: "legs", label: "Bacak", d: "M38 84h9v38c-3 3-9 1-11-4zm15 0h9v38c2 5-2 7-8 4z" },
  { id: "full_body", label: "Full", d: "M48 118h4v6h-4z" },
];

const BACK: Part[] = [
  { id: "shoulders", label: "Omuz", d: "M36 30c7-5 21-5 28 0l-3 9c-7-3-15-3-22 0z" },
  { id: "back", label: "Sırt", d: "M34 40c7-3 25-3 32 0v26c-8 9-24 9-32 0z" },
  { id: "triceps", label: "Triceps", d: "M24 42c3-1 7 1 8 6v16c-4 3-9 1-11-4zm44 0c-3-1-7 1-8 6v16c4 3 9 1 11-4z" },
  { id: "glutes", label: "Kalça", d: "M38 70h24v16c-5 5-19 5-24 0z" },
  { id: "legs", label: "Bacak", d: "M38 88h9v34c-3 3-9 1-11-4zm15 0h9v34c2 5-2 7-8 4z" },
];

function Silhouette({
  parts,
  selected,
  onSelect,
  title,
}: {
  parts: Part[];
  selected: MuscleGroup | "all";
  onSelect: (m: MuscleGroup | "all") => void;
  title: string;
}) {
  return (
    <div className="flex flex-1 flex-col items-center">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
        {title}
      </p>
      <svg viewBox="0 0 100 130" className="h-52 w-auto max-w-full">
        <ellipse cx="50" cy="16" rx="9" ry="10" fill="rgba(15,26,20,0.1)" />
        <path
          d="M42 26h16c2 2 3 5 2 8H40c-1-3 0-6 2-8z"
          fill="rgba(15,26,20,0.08)"
        />
        {parts
          .filter((p) => p.id !== "full_body")
          .map((p) => {
            const active = selected === p.id;
            return (
              <path
                key={`${title}-${p.id}`}
                d={p.d}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(p.id)}
                onKeyDown={(e) => e.key === "Enter" && onSelect(p.id)}
                className="cursor-pointer transition duration-200"
                fill={active ? "#1f6b4a" : "rgba(15,26,20,0.16)"}
                opacity={selected === "all" || active ? 1 : 0.45}
              >
                <title>{p.label}</title>
              </path>
            );
          })}
      </svg>
    </div>
  );
}

export function BodyMap({
  selected,
  onSelect,
}: {
  selected: MuscleGroup | "all";
  onSelect: (m: MuscleGroup | "all") => void;
  /** kept for API compat — dual view no longer needs side switch */
  side?: "front" | "back";
  onSideChange?: (s: "front" | "back") => void;
}) {
  return (
    <div className="glass rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-accent-strong">Kas haritası</p>
        <button
          type="button"
          onClick={() => onSelect("all")}
          className={cn(
            "rounded-lg px-3 py-1 text-xs font-semibold",
            selected === "all" ? "bg-accent text-white" : "bg-black/5 text-muted",
          )}
        >
          Tümü
        </button>
      </div>

      <div className="flex items-start gap-2">
        <Silhouette
          title="Ön"
          parts={FRONT}
          selected={selected}
          onSelect={onSelect}
        />
        <div className="mt-10 h-36 w-px bg-border" />
        <Silhouette
          title="Arka"
          parts={BACK}
          selected={selected}
          onSelect={onSelect}
        />
      </div>
    </div>
  );
}
