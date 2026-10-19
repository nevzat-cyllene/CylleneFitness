"use client";

import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, useRouter } from "@/i18n/navigation";
import { toast } from "sonner";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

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
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/${locale}/dashboard`,
          },
        });
        if (error) throw error;
        toast.success(locale === "tr" ? "Hesap oluşturuldu" : "Account created");
        router.push("/onboarding");
        router.refresh();
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }

  async function google() {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/${locale}/dashboard`,
      },
    });
    if (error) {
      toast.error(error.message);
      setLoading(false);
    }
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

      <Button
        type="button"
        variant="secondary"
        className="w-full"
        onClick={google}
        disabled={loading}
      >
        {t("cta.google")}
      </Button>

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
