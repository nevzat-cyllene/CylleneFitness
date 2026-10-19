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

const appPathsNeedingOnboarding = [
  "/dashboard",
  "/library",
  "/programs",
  "/progress",
  "/nutrition",
  "/settings",
  "/workout",
];

export async function middleware(request: NextRequest) {
  const { supabaseResponse, user, supabase } = await updateSession(request);
  const intlResponse = intlMiddleware(request);

  supabaseResponse.cookies.getAll().forEach((cookie) => {
    intlResponse.cookies.set(cookie.name, cookie.value);
  });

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
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value);
    });
    return redirectResponse;
  }

  if (user && isProtected) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_done")
      .eq("id", user.id)
      .maybeSingle();

    const done = profile?.onboarding_done === true;
    const onOnboarding =
      pathWithoutLocale === "/onboarding" ||
      pathWithoutLocale.startsWith("/onboarding/");
    const needsOnboarding = appPathsNeedingOnboarding.some(
      (p) =>
        pathWithoutLocale === p || pathWithoutLocale.startsWith(`${p}/`),
    );

    if (!done && needsOnboarding) {
      const url = request.nextUrl.clone();
      url.pathname = `/${locale ?? routing.defaultLocale}/onboarding`;
      const redirectResponse = NextResponse.redirect(url);
      supabaseResponse.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie.name, cookie.value);
      });
      return redirectResponse;
    }

    if (done && onOnboarding) {
      const url = request.nextUrl.clone();
      url.pathname = `/${locale ?? routing.defaultLocale}/dashboard`;
      const redirectResponse = NextResponse.redirect(url);
      supabaseResponse.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie.name, cookie.value);
      });
      return redirectResponse;
    }
  }

  return intlResponse;
}

export const config = {
  matcher: ["/((?!_next|api|auth/callback|.*\\..*).*)"],
};
