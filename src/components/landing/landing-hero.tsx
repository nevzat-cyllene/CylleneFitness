"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  ChartNoAxesCombined,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Link } from "@/i18n/navigation";

type Props = {
  brand: string;
  tagline: string;
  sub: string;
  start: string;
  login: string;
  eyebrow: string;
  progress: string;
  nutrition: string;
  privateLabel: string;
  preview: string;
  trend: string;
};

const bars = [62, 72, 66, 81, 76, 88, 84, 91, 86, 96, 92, 100];

export function LandingHero({
  brand,
  tagline,
  sub,
  start,
  login,
  eyebrow,
  progress,
  nutrition,
  privateLabel,
  preview,
  trend,
}: Props) {
  return (
    <section className="relative min-h-dvh overflow-hidden bg-[#070708] text-white">
      <Image
        src="https://images.unsplash.com/photo-1576678927484-cc907957088c?auto=format&fit=crop&w=2400&q=85"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-[64%_center] opacity-55 grayscale contrast-125"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,#070708_0%,rgba(7,7,8,.96)_36%,rgba(7,7,8,.52)_70%,rgba(7,7,8,.75)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_28%,rgba(45,124,255,.32),transparent_23%),linear-gradient(to_top,#070708_0%,transparent_48%)]" />
      <div className="soft-grid absolute inset-0 opacity-35" />
      <motion.div
        aria-hidden
        className="absolute -right-40 top-[18%] h-[34rem] w-[34rem] rounded-full border border-white/10"
        animate={{ rotate: 360 }}
        transition={{ duration: 60, ease: "linear", repeat: Infinity }}
      >
        <div className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_24px_#67e8f9]" />
      </motion.div>

      <div className="relative z-10 mx-auto flex min-h-dvh max-w-[1440px] flex-col px-5 sm:px-8 lg:px-12">
        <nav className="flex h-20 items-center justify-between border-b border-white/10">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-sm font-bold shadow-[inset_0_1px_0_rgba(255,255,255,.2)] backdrop-blur">C</span>
            <span className="text-sm font-semibold tracking-[-0.02em]">{brand}</span>
          </Link>
          <Link
            href="/login"
            prefetch
            className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 text-sm font-semibold text-white/80 backdrop-blur transition hover:bg-white hover:text-black"
          >
            {login}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </nav>

        <div className="grid flex-1 items-center gap-10 py-8 sm:gap-14 sm:py-14 lg:grid-cols-[1.03fr_.97fr] lg:py-20">
          <motion.section
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/60 backdrop-blur sm:py-2">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              {eyebrow}
            </div>
            <h1 className="mt-5 max-w-3xl text-[2.25rem] font-semibold leading-[0.98] tracking-[-0.06em] sm:mt-7 sm:text-[clamp(3.5rem,7.2vw,7.3rem)] sm:leading-[0.88] sm:tracking-[-0.07em]">
              {tagline}
            </h1>
            <p className="mt-4 max-w-xl text-[0.95rem] leading-6 text-white/58 sm:mt-7 sm:text-lg sm:leading-7">{sub}</p>

            <div className="mt-7 flex flex-col gap-3 min-[430px]:flex-row sm:mt-9">
              <Link
                href="/signup"
                prefetch
                className="group inline-flex h-14 items-center justify-center gap-3 rounded-full bg-white pl-6 pr-2 text-sm font-bold text-black shadow-[0_16px_45px_rgba(0,0,0,.35)] transition hover:-translate-y-0.5"
              >
                {start}
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-white transition group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
              <Link
                href="/login"
                prefetch
                className="inline-flex h-14 items-center justify-center rounded-full border border-white/18 bg-white/[0.055] px-6 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/12"
              >
                {login}
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-4 gap-y-2 text-[11px] font-medium text-white/48 sm:mt-10 sm:gap-x-5 sm:gap-y-3 sm:text-xs">
              <Feature icon={<ChartNoAxesCombined className="h-3.5 w-3.5" />} label={progress} />
              <Feature icon={<Activity className="h-3.5 w-3.5" />} label={nutrition} />
              <Feature icon={<ShieldCheck className="h-3.5 w-3.5" />} label={privateLabel} />
            </div>
          </motion.section>

          <motion.aside
            initial={false}
            animate={{ opacity: 1, x: 0, rotateY: 0 }}
            className="relative mx-auto w-full max-w-xl lg:mx-0 lg:ml-auto"
          >
            <div className="absolute -inset-12 rounded-full bg-blue-500/20 blur-[90px]" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[linear-gradient(145deg,rgba(48,51,57,.82),rgba(8,8,9,.88))] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,.18),0_35px_100px_rgba(0,0,0,.48)] backdrop-blur-2xl sm:p-7">
              <div className="pointer-events-none absolute -right-10 -top-24 h-64 w-64 rounded-full bg-blue-500/22 blur-3xl" />
              <div className="relative flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/38">{preview}</p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-[-0.045em]">{trend}</h2>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black">
                  <ChartNoAxesCombined className="h-4 w-4" />
                </span>
              </div>

              <div className="relative mt-8 flex h-56 items-end gap-2 rounded-2xl border border-white/[0.07] bg-black/25 px-4 pb-4 pt-7 sm:gap-3">
                <div className="pointer-events-none absolute inset-x-4 top-1/3 border-t border-dashed border-white/10" />
                <div className="pointer-events-none absolute inset-x-4 top-2/3 border-t border-dashed border-white/10" />
                {bars.map((height, index) => (
                  <motion.div
                    key={index}
                    initial={false}
                    animate={{ height: `${height}%`, opacity: 1 }}
                    className="relative z-10 flex-1 rounded-t-md bg-gradient-to-t from-white/45 to-white shadow-[0_0_20px_rgba(255,255,255,.08)]"
                  />
                ))}
              </div>

              <div className="relative mt-4 grid grid-cols-3 gap-2">
                <PreviewStat label="30D" value="12" accent="text-white" />
                <PreviewStat label="KG" value="−2.4" accent="text-cyan-300" />
                <PreviewStat label="CM" value="−3.1" accent="text-blue-300" />
              </div>
            </div>
          </motion.aside>
        </div>
      </div>
    </section>
  );
}

function Feature({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="text-cyan-300">{icon}</span>
      {label}
    </span>
  );
}

function PreviewStat({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.055] p-3">
      <p className="text-[9px] font-bold tracking-[0.15em] text-white/35">{label}</p>
      <p className={`mt-1 text-lg font-semibold tabular-nums ${accent}`}>{value}</p>
    </div>
  );
}
