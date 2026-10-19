import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "static.exercisedb.dev" },
    ],
  },
  // Prefer PostCSS Tailwind pipeline over turbopack CSS loader quirks
  turbopack: {},
};

export default withNextIntl(nextConfig);
