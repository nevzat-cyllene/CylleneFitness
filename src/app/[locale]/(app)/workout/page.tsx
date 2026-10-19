import { setRequestLocale } from "next-intl/server";
import { WorkoutPlayer } from "@/components/workout/workout-player";
import { getProgram } from "@/lib/programs/data";
import { getExercise } from "@/lib/exercises/data";

export default async function WorkoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    program?: string;
    day?: string;
    exercise?: string;
  }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  if (sp.exercise) {
    const ex = getExercise(sp.exercise);
    if (!ex) {
      return <p>Exercise not found</p>;
    }
    return (
      <WorkoutPlayer
        title={locale === "tr" ? ex.name_tr : ex.name_en}
        queue={[
          {
            exerciseId: ex.id,
            targetSets: 3,
            targetReps: "10",
            restSec: 60,
          },
        ]}
      />
    );
  }

  const program = getProgram(sp.program ?? "full-body-3");
  const dayIndex = Math.max(0, Number(sp.day ?? "1") - 1);
  const day = program?.days[dayIndex] ?? program?.days[0];

  if (!program || !day) {
    return <p>Program not found</p>;
  }

  return (
    <WorkoutPlayer
      title={`${locale === "tr" ? program.name_tr : program.name_en} · ${locale === "tr" ? day.title_tr : day.title_en}`}
      programId={program.id}
      queue={day.exerciseIds.map((id) => ({
        exerciseId: id,
        targetSets: day.sets,
        targetReps: day.reps,
        restSec: day.restSec,
      }))}
    />
  );
}
