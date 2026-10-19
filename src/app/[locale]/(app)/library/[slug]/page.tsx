import { setRequestLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { getExercise } from "@/lib/exercises/data";
import { ExerciseDetail } from "@/components/library/exercise-detail";

export default async function ExercisePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const exercise = getExercise(slug);
  if (!exercise) notFound();
  const t = await getTranslations("library");

  return (
    <ExerciseDetail
      exercise={exercise}
      locale={locale as "tr" | "en"}
      labels={{
        demo: t("demo"),
        steps: t("steps"),
        cues: t("cues"),
        muscle: t(`muscles.${exercise.muscle_group}`),
        activationTitle: t("activationTitle"),
        scoreOf: t("scoreOf"),
        noActivationData: t("noActivationData"),
        activationDisclaimer: t("activationDisclaimer"),
        mvicHint: t("mvicHint"),
        sources: t("sources"),
      }}
    />
  );
}
