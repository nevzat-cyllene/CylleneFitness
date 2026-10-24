import { getTranslations, setRequestLocale } from "next-intl/server";
import { LandingHero } from "@/components/landing/landing-hero";

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  return (
    <main>
      <LandingHero
        brand={t("brand")}
        tagline={t("tagline")}
        sub={t("heroSub")}
        start={t("cta.start")}
        login={t("cta.login")}
        eyebrow={t("landing.eyebrow")}
        progress={t("landing.progress")}
        nutrition={t("landing.nutrition")}
        privateLabel={t("landing.private")}
        preview={t("landing.preview")}
        trend={t("landing.trend")}
      />
    </main>
  );
}
