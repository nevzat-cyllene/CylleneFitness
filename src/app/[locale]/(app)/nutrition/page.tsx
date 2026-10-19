import { setRequestLocale } from "next-intl/server";
import { NutritionClient } from "@/components/nutrition/nutrition-client";

export default async function NutritionPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <NutritionClient />;
}
