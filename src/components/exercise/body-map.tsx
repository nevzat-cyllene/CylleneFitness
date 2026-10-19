"use client";

import type { MuscleGroup } from "@/lib/types";
import { cn } from "@/lib/utils";

const FRONT: { id: MuscleGroup; label: string; d: string }[] = [
  { id: "shoulders", label: "Shoulders", d: "M38 28c8-6 16-6 24 0l-4 10c-5-3-11-3-16 0z" },
  { id: "chest", label: "Chest", d: "M34 40c6-4 26-4 32 0v18c-8 6-24 6-32 0z" },
  { id: "biceps", label: "Biceps", d: "M22 42c4-2 8 2 8 8v18c-5 2-10 0-12-6zM78 42c-4-2-8 2-8 8v18c5 2 10 0 12-6z" },
  { id: "core", label: "Core", d: "M40 60h20v22c-4 4-16 4-20 0z" },
  { id: "legs", label: "Legs", d: "M38 84h10v36c-4 2-10 0-12-6zm14 0h10v36c2 6-2 8-8 6z" },
];

const BACK: { id: MuscleGroup; label: string; d: string }[] = [
  { id: "shoulders", label: "Shoulders", d: "M38 28c8-6 16-6 24 0l-4 10c-5-3-11-3-16 0z" },
  { id: "back", label: "Back", d: "M34 40c6-4 26-4 32 0v28c-8 8-24 8-32 0z" },
  { id: "triceps", label: "Triceps", d: "M22 42c4-2 8 2 8 8v18c-5 2-10 0-12-6zM78 42c-4-2-8 2-8 8v18c5 2 10 0 12-6z" },
  { id: "glutes", label: "Glutes", d: "M38 72h24v16c-6 4-18 4-24 0z" },
  { id: "legs", label: "Legs", d: "M38 90h10v30c-4 2-10 0-12-6zm14 0h10v30c2 6-2 8-8 6z" },
];

export function BodyMap({
  selected,
  onSelect,
  side,
  onSideChange,
}: {
  selected: MuscleGroup | "all";
  onSelect: (m: MuscleGroup | "all") => void;
  side: "front" | "back";
  onSideChange: (s: "front" | "back") => void;
}) {
  const parts = side === "front" ? FRONT : BACK;

  return (
    <div className="glass rounded-2xl p-4">
      <div className="mb-3 flex gap-2">
        {(["front", "back"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onSideChange(s)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-semibold capitalize",
              side === s ? "bg-accent text-white" : "bg-black/5 text-muted",
            )}
          >
            {s}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onSelect("all")}
          className={cn(
            "ml-auto rounded-full px-3 py-1 text-xs font-semibold",
            selected === "all" ? "bg-accent text-white" : "bg-black/5 text-muted",
          )}
        >
          All
        </button>
      </div>
      <svg viewBox="0 0 100 130" className="mx-auto h-56 w-auto">
        <ellipse cx="50" cy="18" rx="8" ry="9" fill="rgba(15,26,20,0.12)" />
        {parts.map((p) => (
          <path
            key={p.id + side}
            d={p.d}
            role="button"
            tabIndex={0}
            onClick={() => onSelect(p.id)}
            onKeyDown={(e) => e.key === "Enter" && onSelect(p.id)}
            className="cursor-pointer transition"
            fill={
              selected === p.id
                ? "var(--accent)"
                : "rgba(15,26,20,0.14)"
            }
            opacity={selected === p.id || selected === "all" ? 1 : 0.55}
          >
            <title>{p.label}</title>
          </path>
        ))}
      </svg>
    </div>
  );
}
