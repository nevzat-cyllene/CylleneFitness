import { setRequestLocale } from "next-intl/server";
import { ProgressClient } from "@/components/progress/progress-client";

export default async function ProgressPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ProgressClient />;
}
