"use client";

import { useState } from "react";
import type { Exercise } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ExerciseDemo({
  exercise,
  active = false,
  className,
  showMuscles = true,
}: {
  exercise: Exercise;
  active?: boolean;
  className?: string;
  showMuscles?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const gif = exercise.gif_url;
  const loadGif = Boolean(gif && !failed);

  const muscles = [
    exercise.muscle_group,
    ...(exercise.secondary_muscles ?? []).slice(0, 2),
  ];

  return (
    <div className={cn("space-y-2", className)}>
      <div
        className="relative overflow-hidden rounded-2xl aspect-[4/3] bg-[#e8e8e8]"
        style={{ backgroundColor: "#ececec" }}
      >
        {loadGif && gif ? (
          // Native img keeps GIF animation reliable (next/image often freezes loops)
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={gif}
            alt={exercise.name_en}
            loading={active ? "eager" : "lazy"}
            decoding="async"
            className="absolute inset-0 h-full w-full object-contain"
            onError={() => setFailed(true)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm font-medium text-black/40">
            Demo
          </div>
        )}
      </div>

      {showMuscles && (
        <div className="flex flex-wrap gap-1.5">
          {muscles.map((m) => (
            <span
              key={m}
              className="rounded-md bg-black/[0.065] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-foreground"
            >
              {m.replace("_", " ")}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
