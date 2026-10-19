"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { getExercise } from "@/lib/exercises/data";
import { motion } from "framer-motion";

type Metric = {
  id: string;
  recorded_at: string;
  weight_kg: number | null;
  height_cm: number | null;
  waist_cm: number | null;
};

type PR = {
  id: string;
  exercise_id: string;
  weight_kg: number;
  reps: number;
  achieved_at: string;
};

export function ProgressClient() {
  const t = useTranslations("progress");
  const locale = useLocale() as "tr" | "en";
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [prs, setPrs] = useState<PR[]>([]);
  const [weight, setWeight] = useState("");
  const [waist, setWaist] = useState("");
  const [height, setHeight] = useState("");
  const [notes, setNotes] = useState("");

  async function load() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const [{ data: m }, { data: p }] = await Promise.all([
      supabase
        .from("body_metrics")
        .select("*")
        .eq("user_id", user.id)
        .order("recorded_at", { ascending: true })
        .limit(60),
      supabase
        .from("personal_records")
        .select("*")
        .eq("user_id", user.id)
        .order("achieved_at", { ascending: false })
        .limit(20),
    ]);
    setMetrics((m as Metric[]) ?? []);
    setPrs((p as PR[]) ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  const chartData = useMemo(
    () =>
      metrics.map((m) => ({
        date: m.recorded_at.slice(5),
        weight: m.weight_kg,
        waist: m.waist_cm,
      })),
    [metrics],
  );

  async function addMetric() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("body_metrics").insert({
      user_id: user.id,
      weight_kg: weight ? Number(weight) : null,
      waist_cm: waist ? Number(waist) : null,
      height_cm: height ? Number(height) : null,
      notes: notes || null,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("OK");
      setWeight("");
      setWaist("");
      setHeight("");
      setNotes("");
      void load();
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <h1 className="font-display text-4xl text-accent-strong">{t("title")}</h1>

      <div className="glass rounded-2xl p-4">
        <div className="grid gap-2 sm:grid-cols-4">
          <Input
            placeholder={t("weight")}
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            inputMode="decimal"
          />
          <Input
            placeholder={t("waist")}
            value={waist}
            onChange={(e) => setWaist(e.target.value)}
            inputMode="decimal"
          />
          <Input
            placeholder={t("height")}
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            inputMode="decimal"
          />
          <Input
            placeholder={t("notes")}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        <Button className="mt-3" onClick={() => void addMetric()}>
          {t("addMetric")}
        </Button>
      </div>

      <div className="glass h-72 rounded-2xl p-4">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,26,20,0.08)" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="weight"
              stroke="#1f6b4a"
              strokeWidth={2.5}
              dot={false}
              name={t("weight")}
              animationDuration={700}
            />
            <Line
              type="monotone"
              dataKey="waist"
              stroke="#e8a317"
              strokeWidth={2}
              dot={false}
              name={t("waist")}
              animationDuration={700}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <section>
        <h2 className="font-display text-2xl">{t("prs")}</h2>
        <div className="mt-3 space-y-2">
          {prs.length === 0 && (
            <p className="text-sm text-muted">—</p>
          )}
          {prs.map((pr) => {
            const ex = getExercise(pr.exercise_id);
            const name = ex
              ? locale === "tr"
                ? ex.name_tr
                : ex.name_en
              : pr.exercise_id;
            return (
              <div
                key={pr.id}
                className="flex items-center justify-between rounded-xl border border-border bg-white/60 px-3 py-3 text-sm"
              >
                <span className="font-semibold">{name}</span>
                <span>
                  {pr.weight_kg} kg × {pr.reps}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}
