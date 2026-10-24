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
      <div className="min-w-0 flex-1 overflow-x-clip pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-7 sm:py-7 lg:px-9">{children}</div>
      </div>
    </div>
  );
}
