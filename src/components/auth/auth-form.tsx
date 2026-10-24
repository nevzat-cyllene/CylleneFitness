"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Check, LoaderCircle, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, useRouter } from "@/i18n/navigation";

function GoogleGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.997 8.997 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z"
      />
    </svg>
  );
}

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const err = new URLSearchParams(window.location.search).get("error");
    if (!err) return;
    toast.error(
      locale === "tr"
        ? "Google girişi başarısız. Cookie’leri temizleyip tekrar dene."
        : "Google sign-in failed. Clear site cookies and try again.",
    );
  }, [locale]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();

    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name, locale },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/${locale}/onboarding`,
          },
        });
        if (error) throw error;
        toast.success(locale === "tr" ? "Hesap oluşturuldu" : "Account created");
        router.push("/onboarding");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        let dest = "/dashboard";
        if (data.user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("onboarding_done")
            .eq("id", data.user.id)
            .maybeSingle();
          if (!profile?.onboarding_done) dest = "/onboarding";
        }
        router.push(dest);
        router.refresh();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }

  function google() {
    setLoading(true);
    const next = mode === "signup" ? `/${locale}/onboarding` : `/${locale}/dashboard`;
    const url = `/auth/google?next=${encodeURIComponent(next)}`;
    // OAuth intentionally performs a full navigation to the server route.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(url);
  }

  const features = [
    t("auth.featureProgress"),
    t("auth.featureNutrition"),
    t("auth.featurePrivate"),
  ];

  return (
    <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-black/10 bg-white/86 shadow-[0_32px_90px_rgba(0,0,0,0.2)] backdrop-blur-2xl lg:grid-cols-[1.08fr_0.92fr]">
      <section className="titanium-dark metal-shine soft-grid relative flex min-h-[270px] flex-col justify-between overflow-hidden border-0 p-7 sm:p-9 lg:min-h-[650px] lg:p-11">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#2878ff]/25 blur-[90px]" />
        <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-[#00c2ff]/10 blur-[90px]" />

        <Link href="/" className="relative flex items-center gap-3 text-white">
          <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-white text-sm font-black text-black shadow-[0_10px_30px_rgba(255,255,255,0.14)]">
            C
          </span>
          <span className="font-display text-xl">{t("brand")}</span>
        </Link>

        <div className="relative mt-10 max-w-md lg:mt-0">
          <p className="text-xs font-bold tracking-[0.18em] text-white/45">
            {t("auth.panelEyebrow")}
          </p>
          <h2 className="mt-3 font-display text-4xl leading-[1.02] text-white sm:text-5xl">
            {t("auth.panelTitle")}
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-6 text-white/58">
            {t("auth.panelBody")}
          </p>

          <div className="mt-7 hidden space-y-3 lg:block">
            {features.map((feature) => (
              <div key={feature} className="flex items-center gap-3 text-sm text-white/72">
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-white/10">
                  <Check className="h-3.5 w-3.5 text-[#65a3ff]" />
                </span>
                {feature}
              </div>
            ))}
          </div>
        </div>

        <p className="relative mt-8 flex items-center gap-2 text-xs text-white/40">
          <LockKeyhole className="h-3.5 w-3.5" />
          {t("auth.secureNote")}
        </p>
      </section>

      <section className="flex items-center bg-[linear-gradient(145deg,rgba(255,255,255,0.98),rgba(231,234,237,0.92))] p-6 sm:p-10 lg:p-12">
        <div className="mx-auto w-full max-w-sm">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
            {mode === "login" ? t("cta.login") : t("cta.signup")}
          </p>
          <h1 className="mt-2 font-display text-3xl text-black sm:text-4xl">
            {mode === "login" ? t("auth.loginTitle") : t("auth.signupTitle")}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">{t("auth.magicHint")}</p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            {mode === "signup" && (
              <label className="block space-y-1.5 text-xs font-semibold text-[#34373c]">
                <span>{t("auth.name")}</span>
                <Input
                  placeholder={t("auth.name")}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="h-12"
                />
              </label>
            )}
            <label className="block space-y-1.5 text-xs font-semibold text-[#34373c]">
              <span>{t("auth.email")}</span>
              <Input
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="h-12"
              />
            </label>
            <label className="block space-y-1.5 text-xs font-semibold text-[#34373c]">
              <span>{t("auth.password")}</span>
              <Input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                className="h-12"
              />
            </label>
            <Button type="submit" className="h-12 w-full" disabled={loading}>
              {loading && <LoaderCircle className="h-4 w-4 animate-spin" />}
              {mode === "login" ? t("cta.login") : t("cta.signup")}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.14em] text-muted/70">
            <div className="h-px flex-1 bg-black/10" />
            {t("auth.or")}
            <div className="h-px flex-1 bg-black/10" />
          </div>

          <button
            type="button"
            onClick={google}
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-black/10 bg-white text-sm font-semibold text-[#2f3237] shadow-[inset_0_1px_0_white,0_8px_22px_rgba(0,0,0,0.06)] transition hover:-translate-y-0.5 hover:border-black/20 hover:shadow-md disabled:opacity-50"
          >
            <GoogleGlyph />
            {t("cta.google")}
          </button>

          <p className="mt-7 text-center text-sm text-muted">
            {mode === "login" ? t("auth.noAccount") : t("auth.hasAccount")} {" "}
            <Link
              href={mode === "login" ? "/signup" : "/login"}
              className="font-bold text-black underline decoration-black/20 underline-offset-4 transition hover:decoration-black"
            >
              {mode === "login" ? t("cta.signup") : t("cta.login")}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
