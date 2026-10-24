import { AppNav } from "@/components/layout/app-nav";
import { setRequestLocale } from "next-intl/server";

export default async function AppLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="flex min-h-screen">
      <AppNav />
      <div className="flex-1 pb-24 lg:pb-0">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-7 sm:py-7 lg:px-9">{children}</div>
      </div>
    </div>
  );
}
