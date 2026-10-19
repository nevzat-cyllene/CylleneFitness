"use client";

import type { Exercise } from "@/lib/types";
import { ExerciseDemo } from "@/components/exercise/exercise-demo";
import { MuscleActivationPanel } from "@/components/library/muscle-activation";
import { ScienceSourcesFooter } from "@/components/science-sources";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export function ExerciseDetail({
  exercise,
  locale,
  labels,
}: {
  exercise: Exercise;
  locale: "tr" | "en";
  labels: {
    demo: string;
    steps: string;
    cues: string;
    muscle: string;
    activationTitle: string;
    scoreOf: string;
    noActivationData: string;
    activationDisclaimer: string;
    mvicHint: string;
    sources: string;
  };
}) {
  const name = locale === "tr" ? exercise.name_tr : exercise.name_en;
  const steps =
    locale === "tr" ? exercise.instructions_tr : exercise.instructions_en;
  const cues = locale === "tr" ? exercise.cues_tr : exercise.cues_en;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">
            {labels.muscle}
          </p>
          <h1 className="font-display text-4xl text-accent-strong">{name}</h1>
        </div>
        <Link href={`/workout?exercise=${exercise.id}`}>
          <Button>Start</Button>
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-semibold text-muted">{labels.demo}</p>
          <ExerciseDemo exercise={exercise} active className="aspect-video" />
        </div>
        <div className="space-y-4">
          <div className="glass rounded-2xl p-5">
            <h2 className="font-display text-xl">{labels.steps}</h2>
            <ol className="mt-3 space-y-2 text-sm">
              {steps.map((s, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
          <div className="glass rounded-2xl p-5">
            <h2 className="font-display text-xl">{labels.cues}</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {cues.map((c, i) => (
                <li key={i}>• {c}</li>
              ))}
            </ul>
          </div>
          <MuscleActivationPanel
            exercise={exercise}
            locale={locale}
            labels={{
              title: labels.activationTitle,
              scoreOf: labels.scoreOf,
              noData: labels.noActivationData,
              disclaimer: labels.activationDisclaimer,
              mvicHint: labels.mvicHint,
              sources: labels.sources,
            }}
          />
        </div>
      </div>

      <ScienceSourcesFooter locale={locale} />
    </motion.div>
  );
}
