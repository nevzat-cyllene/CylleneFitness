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
      />
    </main>
  );
}
