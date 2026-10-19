"use client";

import Image from "next/image";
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
    <section
      style={{
        position: "relative",
        minHeight: "100dvh",
        overflow: "hidden",
        background: "#07110e",
        color: "#ffffff",
      }}
    >
      <Image
        src="https://images.unsplash.com/photo-1576678927484-cc907957088c?auto=format&fit=crop&w=2400&q=80"
        alt=""
        fill
        priority
        sizes="100vw"
        style={{ objectFit: "cover", objectPosition: "center 30%", zIndex: 0 }}
      />

      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          background:
            "linear-gradient(115deg, rgba(5,12,10,0.94) 0%, rgba(5,12,10,0.78) 48%, rgba(5,12,10,0.35) 100%)",
        }}
      />
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          background:
            "linear-gradient(to top, rgba(5,12,10,0.92) 0%, transparent 50%)",
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 2,
          margin: "0 auto",
          maxWidth: 1100,
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "96px 24px 64px",
          boxSizing: "border-box",
        }}
      >
        <div style={{ maxWidth: 720 }}>
          <h1
            className="font-display"
            style={{
              margin: 0,
              color: "#ffffff",
              fontSize: "clamp(3.2rem, 11vw, 7rem)",
              lineHeight: 0.92,
              letterSpacing: "-0.04em",
              fontWeight: 600,
              textShadow: "0 8px 40px rgba(0,0,0,0.45)",
            }}
          >
            {brand}
          </h1>

          <p
            className="font-display"
            style={{
              margin: "22px 0 0",
              color: "#c8f0d9",
              fontSize: "clamp(1.35rem, 3.2vw, 2.1rem)",
              lineHeight: 1.2,
              fontWeight: 500,
            }}
          >
            {tagline}
          </p>

          <p
            style={{
              margin: "16px 0 0",
              maxWidth: 440,
              color: "rgba(255,255,255,0.78)",
              fontSize: "1.05rem",
              lineHeight: 1.55,
            }}
          >
            {sub}
          </p>

          <div
            style={{
              marginTop: 36,
              display: "flex",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <Link
              href="/signup"
              prefetch
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: 56,
                padding: "0 28px",
                borderRadius: 16,
                background: "#2bb673",
                color: "#04160f",
                fontWeight: 800,
                fontSize: "1rem",
              }}
            >
              {start}
            </Link>
            <Link
              href="/login"
              prefetch
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: 56,
                padding: "0 28px",
                borderRadius: 16,
                border: "1px solid rgba(255,255,255,0.35)",
                background: "rgba(255,255,255,0.08)",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "1rem",
              }}
            >
              {login}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
