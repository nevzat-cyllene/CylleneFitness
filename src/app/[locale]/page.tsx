import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { LandingMotion } from "@/components/landing-motion";

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
        <div className="absolute right-0 top-40 h-80 w-80 rounded-full bg-[var(--warn)]/20 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
        <LandingMotion>
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-accent">
            {t("brand")}
          </p>
          <h1 className="font-display text-5xl leading-[1.05] text-accent-strong sm:text-7xl">
            {t("brand")}
          </h1>
          <p className="mt-4 max-w-xl font-display text-2xl text-foreground/90 sm:text-3xl">
            {t("tagline")}
          </p>
          <p className="mt-4 max-w-lg text-base text-muted sm:text-lg">
            {t("heroSub")}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" prefetch>
              <Button size="lg">{t("cta.start")}</Button>
            </Link>
            <Link href="/login" prefetch>
              <Button size="lg" variant="secondary">
                {t("cta.login")}
              </Button>
            </Link>
          </div>
        </LandingMotion>

        <div className="mt-16 grid gap-3 sm:grid-cols-3">
          {[
            locale === "tr" ? "Loop form demoları" : "Looping form demos",
            locale === "tr" ? "Hızlı set kaydı" : "Lightning-fast set log",
            locale === "tr" ? "Kilo · bel · beslenme" : "Weight · waist · nutrition",
          ].map((item) => (
            <div
              key={item}
              className="glass rounded-2xl px-4 py-5 text-sm font-semibold text-accent-strong"
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
