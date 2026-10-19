import { setRequestLocale } from "next-intl/server";
import { ProgramsClient } from "@/components/programs/programs-client";

export default async function ProgramsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ProgramsClient />;
}
