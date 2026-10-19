"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Link } from "@/i18n/navigation";

type Props = {
  brand: string;
  tagline: string;
  sub: string;
  start: string;
  login: string;
};

export function LandingHero({ brand, tagline, sub, start, login }: Props) {
  return (
    <section className="relative min-h-[100dvh] overflow-hidden bg-[#0a1210] text-white">
      <Image
        src="https://images.unsplash.com/photo-1576678927484-cc907957088c?auto=format&fit=crop&w=2400&q=80"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-[center_30%] scale-105"
      />

      <div className="absolute inset-0 bg-[linear-gradient(105deg,rgba(6,14,12,0.92)_0%,rgba(6,14,12,0.72)_42%,rgba(6,14,12,0.28)_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(6,14,12,0.9)_0%,transparent_45%)]" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.12] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      <motion.div
        aria-hidden
        className="pointer-events-none absolute -right-16 top-1/4 h-[420px] w-[420px] rounded-full border border-[#3d9b6e]/35"
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -right-4 top-[28%] h-[280px] w-[280px] rounded-full bg-[#1f6b4a]/25 blur-3xl"
        animate={{ y: [0, -14, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-6xl flex-col justify-end px-6 pb-16 pt-24 sm:justify-center sm:pb-24 sm:pt-20">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl"
        >
          <h1 className="font-display text-[clamp(3.4rem,12vw,7.5rem)] leading-[0.9] tracking-[-0.04em] text-white">
            {brand}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.6 }}
            className="mt-5 max-w-xl font-display text-[clamp(1.4rem,3.4vw,2.15rem)] leading-tight text-[#d7f0e4]"
          >
            {tagline}
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28, duration: 0.55 }}
            className="mt-4 max-w-md text-base leading-relaxed text-white/70 sm:text-lg"
          >
            {sub}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.55 }}
            className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <Link
              href="/signup"
              prefetch
              className="inline-flex h-14 items-center justify-center rounded-2xl bg-[#2bb673] px-8 text-base font-bold text-[#062016] transition hover:bg-[#49d08f] active:scale-[0.98]"
            >
              {start}
            </Link>
            <Link
              href="/login"
              prefetch
              className="inline-flex h-14 items-center justify-center rounded-2xl border border-white/25 bg-white/5 px-8 text-base font-semibold text-white backdrop-blur-md transition hover:bg-white/12 active:scale-[0.98]"
            >
              {login}
            </Link>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
