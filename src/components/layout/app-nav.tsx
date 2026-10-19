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
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:gap-2 lg:border-r lg:border-border lg:bg-white/50 lg:p-4 lg:backdrop-blur">
        <Link href="/dashboard" className="mb-4 px-2 font-display text-2xl text-accent-strong">
          CylleneFitness
        </Link>
        {items.map(({ href, key, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              prefetch
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                active
                  ? "bg-accent text-white shadow-md shadow-[var(--glow)]"
                  : "text-muted hover:bg-black/5 hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {t(key)}
            </Link>
          );
        })}
      </aside>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/90 px-2 py-2 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-stretch justify-between gap-1">
          {items.map(({ href, key, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                prefetch
                className={cn(
                  "flex flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-semibold",
                  active ? "text-accent" : "text-muted",
                )}
              >
                <Icon className={cn("h-5 w-5", active && "scale-110")} />
                {t(key)}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
