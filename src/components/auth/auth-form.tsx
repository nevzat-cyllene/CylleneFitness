"use client";

import { useEffect, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, useRouter } from "@/i18n/navigation";
import { toast } from "sonner";

function GoogleGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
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
    const next = `/${locale}/onboarding`;
    const url = `/auth/google?next=${encodeURIComponent(next)}`;
    // Full navigation: server sets PKCE verifier cookie + redirects to Google.
    window.location.assign(url);
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <Link href="/" className="font-display text-3xl text-accent-strong">
        {t("brand")}
      </Link>
      <h1 className="mt-6 font-display text-3xl">
        {mode === "login" ? t("auth.loginTitle") : t("auth.signupTitle")}
      </h1>
      <p className="mt-2 text-sm text-muted">{t("auth.magicHint")}</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-3">
        {mode === "signup" && (
          <Input
            placeholder={t("auth.name")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        )}
        <Input
          type="email"
          placeholder={t("auth.email")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
        <Input
          type="password"
          placeholder={t("auth.password")}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
        />
        <Button type="submit" className="w-full" disabled={loading}>
          {mode === "login" ? t("cta.login") : t("cta.signup")}
        </Button>
      </form>

      <div className="my-4 flex items-center gap-3 text-xs text-muted">
        <div className="h-px flex-1 bg-border" />
        OR
        <div className="h-px flex-1 bg-border" />
      </div>

      <button
        type="button"
        onClick={google}
        disabled={loading}
        className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-[#dadce0] bg-white text-sm font-semibold text-[#3c4043] shadow-sm transition hover:bg-[#f8f9fa] hover:shadow disabled:opacity-50"
      >
        <GoogleGlyph />
        {t("cta.google")}
      </button>

      <p className="mt-6 text-sm text-muted">
        {mode === "login" ? t("auth.noAccount") : t("auth.hasAccount")}{" "}
        <Link
          href={mode === "login" ? "/signup" : "/login"}
          className="font-semibold text-accent"
        >
          {mode === "login" ? t("cta.signup") : t("cta.login")}
        </Link>
      </p>
    </div>
  );
}
