"use client";

import { useEffect, useRef, useState } from "react";
import type { Exercise } from "@/lib/types";
import { cn } from "@/lib/utils";

const patternClass: Record<string, string> = {
  press: "pattern-press",
  row: "pattern-row",
  curl: "pattern-curl",
  raise: "pattern-raise",
  squat: "pattern-squat",
  hinge: "pattern-hinge",
  lunge: "pattern-lunge",
  crunch: "pattern-crunch",
  plank: "pattern-plank",
  fly: "pattern-fly",
  kickback: "pattern-kickback",
  carry: "pattern-carry",
};

export function ExerciseDemo({
  exercise,
  active = false,
  className,
}: {
  exercise: Exercise;
  active?: boolean;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showVideo, setShowVideo] = useState(false);
  const hue = exercise.poster_hue;

  useEffect(() => {
    if (!active || !exercise.demo_mp4_url) {
      setShowVideo(false);
      return;
    }
    setShowVideo(true);
  }, [active, exercise.demo_mp4_url]);

  useEffect(() => {
    if (showVideo && videoRef.current) {
      void videoRef.current.play().catch(() => undefined);
    }
  }, [showVideo]);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl aspect-[4/3]",
        className,
      )}
      style={{
        background: `linear-gradient(145deg, hsl(${hue} 55% 42%), hsl(${(hue + 40) % 360} 45% 22%))`,
      }}
    >
      <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_30%_20%,white,transparent_45%)]" />

      {showVideo && exercise.demo_mp4_url ? (
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover"
          src={exercise.demo_mp4_url}
          muted
          loop
          playsInline
          poster=""
          preload="metadata"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className={cn(
              "relative h-28 w-16 rounded-full bg-white/90 shadow-xl",
              active ? patternClass[exercise.pattern] : "",
            )}
          >
            <div className="absolute -top-5 left-1/2 h-8 w-8 -translate-x-1/2 rounded-full bg-white/95" />
            <div className="absolute top-6 -left-6 h-3 w-10 rounded-full bg-white/85 origin-right" />
            <div className="absolute top-6 -right-6 h-3 w-10 rounded-full bg-white/85 origin-left" />
            <div className="absolute bottom-0 left-1 h-14 w-3 rounded-full bg-white/85" />
            <div className="absolute bottom-0 right-1 h-14 w-3 rounded-full bg-white/85" />
            <div
              className="absolute left-1/2 top-10 h-8 w-8 -translate-x-1/2 rounded-full blur-md"
              style={{ background: `hsl(${hue} 80% 60% / 0.7)` }}
            />
          </div>
        </div>
      )}

      <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
        <span className="rounded-full bg-black/35 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur">
          {exercise.muscle_group.replace("_", " ")}
        </span>
        {active && (
          <span className="rounded-full bg-white/90 px-2 py-1 text-[10px] font-bold text-accent-strong">
            LIVE
          </span>
        )}
      </div>
    </div>
  );
}
