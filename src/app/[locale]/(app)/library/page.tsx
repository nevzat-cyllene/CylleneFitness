import { setRequestLocale } from "next-intl/server";
import { LibraryClient } from "@/components/library/library-client";

export default async function LibraryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LibraryClient />;
}
