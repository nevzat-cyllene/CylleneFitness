import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { updateSession } from "./lib/supabase/middleware";

const intlMiddleware = createMiddleware(routing);

const protectedPaths = [
  "/dashboard",
  "/library",
  "/programs",
  "/progress",
  "/nutrition",
  "/settings",
  "/workout",
  "/onboarding",
];

export async function middleware(request: NextRequest) {
  const { supabaseResponse, user } = await updateSession(request);

  const pathname = request.nextUrl.pathname;
  const locale = routing.locales.find(
    (l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`),
  );
  const pathWithoutLocale = locale
    ? pathname.replace(new RegExp(`^/${locale}`), "") || "/"
    : pathname;

  const isProtected = protectedPaths.some(
    (p) => pathWithoutLocale === p || pathWithoutLocale.startsWith(`${p}/`),
  );

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = `/${locale ?? routing.defaultLocale}/login`;
    const redirectResponse = NextResponse.redirect(url);
    // Preserve any refreshed auth cookies (with options)
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  const intlResponse = intlMiddleware(request);
  // Copy refreshed auth cookies onto the intl response (keep path/sameSite/etc.)
  supabaseResponse.cookies.getAll().forEach((cookie) => {
    intlResponse.cookies.set(cookie);
  });

  return intlResponse;
}

export const config = {
  matcher: ["/((?!_next|api|auth/callback|.*\\..*).*)"],
};
