"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import {
  Dumbbell,
  Home,
  Salad,
  Settings,
  ChartLine,
  LayoutGrid,
} from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", key: "dashboard", icon: Home },
  { href: "/library", key: "library", icon: Dumbbell },
  { href: "/programs", key: "programs", icon: LayoutGrid },
  { href: "/progress", key: "progress", icon: ChartLine },
  { href: "/nutrition", key: "nutrition", icon: Salad },
  { href: "/settings", key: "settings", icon: Settings },
] as const;

export function AppNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();

  return (
    <>
      <aside className="titanium-dark sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-1.5 border-y-0 border-l-0 p-4 lg:flex">
        <Link href="/dashboard" className="mb-6 flex items-center gap-3 px-2 py-2 text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white text-sm font-black text-black shadow-[0_8px_22px_rgba(255,255,255,0.12)]">
            C
          </span>
          <span className="font-display text-xl tracking-[-0.04em]">CylleneFitness</span>
        </Link>
        {items.map(({ href, key, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              prefetch
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all duration-200",
                active
                  ? "bg-white text-black shadow-[0_12px_30px_rgba(0,0,0,0.28)]"
                  : "text-white/58 hover:bg-white/[0.075] hover:text-white",
              )}
            >
              <Icon className={cn("h-4 w-4 transition-transform", active ? "text-black" : "group-hover:scale-110")} />
              {t(key)}
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#2878ff]" />}
            </Link>
          );
        })}
      </aside>

      <nav className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-xl rounded-2xl border border-white/10 bg-[#0c0d0f]/92 p-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] shadow-[0_18px_48px_rgba(0,0,0,0.32)] backdrop-blur-2xl lg:hidden">
        <div className="flex items-stretch justify-between gap-0.5">
          {items.map(({ href, key, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                prefetch
                className={cn(
                  "relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-0.5 py-2 text-[10px] font-semibold leading-tight transition",
                  active ? "bg-white text-black shadow-[0_8px_20px_rgba(0,0,0,0.2)]" : "text-white/55 hover:text-white",
                )}
              >
                <Icon className={cn("h-5 w-5 shrink-0 transition-transform", active && "scale-105")} />
                <span className="w-full truncate text-center">{t(key)}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
