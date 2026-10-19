"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getExercise } from "@/lib/exercises/data";
import { ExerciseDemo } from "@/components/exercise/exercise-demo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { motion, AnimatePresence } from "framer-motion";

type QueueItem = {
  exerciseId: string;
  targetSets: number;
  targetReps: string;
  restSec: number;
};

type DraftSet = {
  set_number: number;
  weight_kg: string;
  reps: string;
  completed: boolean;
};

export function WorkoutPlayer({
  title,
  queue,
  programId,
}: {
  title: string;
  queue: QueueItem[];
  programId?: string | null;
}) {
  const t = useTranslations("workout");
  const tc = useTranslations("cta");
  const locale = useLocale() as "tr" | "en";
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sets, setSets] = useState<DraftSet[]>([]);
  const [restLeft, setRestLeft] = useState(0);
  const [prFlash, setPrFlash] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [prevHint, setPrevHint] = useState<string | null>(null);

  const current = queue[index];
  const exercise = current ? getExercise(current.exerciseId) : undefined;

  const initSets = useCallback((item: QueueItem) => {
    setSets(
      Array.from({ length: item.targetSets }, (_, i) => ({
        set_number: i + 1,
        weight_kg: "",
        reps: item.targetReps.split("-")[0] || "10",
        completed: false,
      })),
    );
  }, []);

  useEffect(() => {
    if (!current) return;
    initSets(current);
  }, [current, initSets]);

  useEffect(() => {
    let cancelled = false;
    async function boot() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || cancelled) return;
      const { data, error } = await supabase
        .from("workout_sessions")
        .insert({
          user_id: user.id,
          title,
          program_id: programId ?? null,
        })
        .select("id")
        .single();
      if (!error && data && !cancelled) setSessionId(data.id);
    }
    void boot();
    return () => {
      cancelled = true;
    };
  }, [title, programId]);

  useEffect(() => {
    if (!current) return;
    let cancelled = false;
    async function loadPrev() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("set_logs")
        .select("weight_kg, reps")
        .eq("user_id", user.id)
        .eq("exercise_id", current.exerciseId)
        .eq("completed", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!cancelled && data) {
        setPrevHint(`${data.weight_kg ?? 0} kg × ${data.reps ?? 0}`);
      } else if (!cancelled) setPrevHint(null);
    }
    void loadPrev();
    return () => {
      cancelled = true;
    };
  }, [current]);

  useEffect(() => {
    if (restLeft <= 0) return;
    const id = window.setInterval(() => {
      setRestLeft((r) => Math.max(0, r - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [restLeft]);

  const name = useMemo(() => {
    if (!exercise) return "";
    return locale === "tr" ? exercise.name_tr : exercise.name_en;
  }, [exercise, locale]);

  async function completeSet(i: number) {
    if (!sessionId || !current) return;
    const draft = sets[i];
    const weight = Number(draft.weight_kg) || 0;
    const reps = Number(draft.reps) || 0;
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("set_logs").insert({
      session_id: sessionId,
      user_id: user.id,
      exercise_id: current.exerciseId,
      set_number: draft.set_number,
      weight_kg: weight,
      reps,
      completed: true,
    });
    if (error) {
      toast.error(error.message);
      return;
    }

    // PR check: heaviest weight for same or higher reps
    const { data: best } = await supabase
      .from("personal_records")
      .select("weight_kg, reps")
      .eq("user_id", user.id)
      .eq("exercise_id", current.exerciseId)
      .order("weight_kg", { ascending: false })
      .limit(1)
      .maybeSingle();

    const isPr = !best || weight > Number(best.weight_kg);
    if (isPr && weight > 0) {
      await supabase.from("personal_records").insert({
        user_id: user.id,
        exercise_id: current.exerciseId,
        weight_kg: weight,
        reps,
      });
      setPrFlash(true);
      window.setTimeout(() => setPrFlash(false), 1800);
    }

    setSets((prev) =>
      prev.map((s, idx) => (idx === i ? { ...s, completed: true } : s)),
    );
    setRestLeft(current.restSec);
  }

  async function finish() {
    if (!sessionId) {
      router.push("/dashboard");
      return;
    }
    setFinishing(true);
    const supabase = createClient();
    await supabase
      .from("workout_sessions")
      .update({ finished_at: new Date().toISOString() })
      .eq("id", sessionId);
    toast.success(t("finishedTitle"));
    router.push("/dashboard");
    router.refresh();
  }

  function nextExercise() {
    if (index >= queue.length - 1) {
      void finish();
      return;
    }
    setIndex((i) => i + 1);
    setRestLeft(0);
  }

  if (!current || !exercise) {
    return (
      <div className="glass rounded-2xl p-8 text-center">
        <h1 className="font-display text-3xl">{t("finishedTitle")}</h1>
        <p className="mt-2 text-muted">{t("finishedSub")}</p>
        <Button className="mt-6" onClick={() => router.push("/dashboard")}>
          OK
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {index + 1}/{queue.length} · {title}
          </p>
          <h1 className="font-display text-3xl text-accent-strong">{name}</h1>
          {prevHint && (
            <p className="text-sm text-muted">
              {t("prev")}: {prevHint}
            </p>
          )}
        </div>
        <Button variant="secondary" onClick={() => void finish()} disabled={finishing}>
          {tc("finish")}
        </Button>
      </div>

      <ExerciseDemo exercise={exercise} active className="aspect-[16/9]" />

      <AnimatePresence>
        {prFlash && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="rounded-2xl bg-[var(--warn)] px-4 py-3 text-center text-sm font-bold text-accent-strong"
          >
            {t("pr")}
          </motion.div>
        )}
      </AnimatePresence>

      {restLeft > 0 && (
        <div className="glass flex items-center justify-between rounded-2xl px-4 py-3">
          <div>
            <p className="text-xs font-semibold uppercase text-muted">{t("rest")}</p>
            <p className="font-display text-3xl text-accent">{restLeft}s</p>
          </div>
          <Button variant="outline" onClick={() => setRestLeft(0)}>
            {t("skipRest")}
          </Button>
        </div>
      )}

      <div className="space-y-2">
        {sets.map((s, i) => (
          <div
            key={s.set_number}
            className="glass flex flex-wrap items-center gap-2 rounded-2xl p-3"
          >
            <span className="w-14 text-xs font-bold text-muted">
              {t("set")} {s.set_number}
            </span>
            <Input
              className="w-24"
              inputMode="decimal"
              placeholder={t("weight")}
              value={s.weight_kg}
              disabled={s.completed}
              onChange={(e) =>
                setSets((prev) =>
                  prev.map((x, idx) =>
                    idx === i ? { ...x, weight_kg: e.target.value } : x,
                  ),
                )
              }
            />
            <Input
              className="w-24"
              inputMode="numeric"
              placeholder={t("reps")}
              value={s.reps}
              disabled={s.completed}
              onChange={(e) =>
                setSets((prev) =>
                  prev.map((x, idx) =>
                    idx === i ? { ...x, reps: e.target.value } : x,
                  ),
                )
              }
            />
            <Button
              size="sm"
              className="ml-auto"
              disabled={s.completed}
              onClick={() => void completeSet(i)}
            >
              {s.completed ? "✓" : t("complete")}
            </Button>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <Button
          variant="secondary"
          className="flex-1"
          onClick={() =>
            setSets((prev) => [
              ...prev,
              {
                set_number: prev.length + 1,
                weight_kg: prev[prev.length - 1]?.weight_kg ?? "",
                reps: prev[prev.length - 1]?.reps ?? "10",
                completed: false,
              },
            ])
          }
        >
          {tc("addSet")}
        </Button>
        <Button className="flex-1" onClick={nextExercise}>
          {index >= queue.length - 1 ? tc("finish") : "Next →"}
        </Button>
      </div>
    </div>
  );
}
