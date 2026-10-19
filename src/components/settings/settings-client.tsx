"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePathname, useRouter } from "@/i18n/navigation";
import { toast } from "sonner";

export function SettingsClient() {
  const t = useTranslations("settings");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [name, setName] = useState("");
  const [units, setUnits] = useState<"metric" | "imperial">("metric");

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("profiles")
        .select("display_name, unit_system")
        .eq("id", user.id)
        .maybeSingle();
      if (data) {
        setName(data.display_name ?? "");
        setUnits((data.unit_system as "metric" | "imperial") ?? "metric");
      }
    }
    void load();
  }, []);

  async function save() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: name, unit_system: units, locale })
      .eq("id", user.id);
    if (error) toast.error(error.message);
    else toast.success("OK");
  }

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  function switchLocale(next: "tr" | "en") {
    router.replace(pathname, { locale: next });
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="font-display text-4xl text-accent-strong">{t("title")}</h1>

      <section className="glass space-y-3 rounded-2xl p-4">
        <p className="text-sm font-semibold">{t("profile")}</p>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
        <Button onClick={() => void save()}>Save</Button>
      </section>

      <section className="glass space-y-3 rounded-2xl p-4">
        <p className="text-sm font-semibold">{t("language")}</p>
        <div className="flex gap-2">
          <Button
            variant={locale === "tr" ? "default" : "secondary"}
            onClick={() => switchLocale("tr")}
          >
            Türkçe
          </Button>
          <Button
            variant={locale === "en" ? "default" : "secondary"}
            onClick={() => switchLocale("en")}
          >
            English
          </Button>
        </div>
      </section>

      <section className="glass space-y-3 rounded-2xl p-4">
        <p className="text-sm font-semibold">{t("units")}</p>
        <div className="flex gap-2">
          <Button
            variant={units === "metric" ? "default" : "secondary"}
            onClick={() => setUnits("metric")}
          >
            {t("metric")}
          </Button>
          <Button
            variant={units === "imperial" ? "default" : "secondary"}
            onClick={() => setUnits("imperial")}
          >
            {t("imperial")}
          </Button>
        </div>
      </section>

      <Button variant="danger" className="w-full" onClick={() => void logout()}>
        {t("logout")}
      </Button>

      <p className="text-center text-[11px] leading-relaxed text-muted">
        Exercise media: AscendAPI / ExerciseDB (non-commercial).{" "}
        <a
          href="https://ascendapi.com"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          ascendapi.com
        </a>
      </p>
    </div>
  );
}
