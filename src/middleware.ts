import createMiddleware from "next-intl/middleware";
import { type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import {
  redirectWithCookies,
  updateSession,
} from "./lib/supabase/middleware";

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
  // next-intl first — keep its rewrite/locale response; write auth cookies onto it.
  const intlResponse = intlMiddleware(request);
  const { response, user, supabase, pendingCookies } = await updateSession(
    request,
    intlResponse,
  );

  const pathname = request.nextUrl.pathname;
  const locale = routing.locales.find(
    (l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`),
  );
  const pathWithoutLocale = locale
    ? pathname.replace(new RegExp(`^/${locale}`), "") || "/"
    : pathname;
  const loc = locale ?? routing.defaultLocale;

  const isProtected = protectedPaths.some(
    (p) => pathWithoutLocale === p || pathWithoutLocale.startsWith(`${p}/`),
  );

  const isAuthPage =
    pathWithoutLocale === "/login" ||
    pathWithoutLocale === "/signup" ||
    pathWithoutLocale.startsWith("/login/") ||
    pathWithoutLocale.startsWith("/signup/");

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = `/${loc}/login`;
    return redirectWithCookies(url, pendingCookies);
  }

  // Already signed in — don't leave the user stuck on login/signup.
  if (user && isAuthPage) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_done")
      .eq("id", user.id)
      .maybeSingle();

    const url = request.nextUrl.clone();
    url.pathname =
      profile?.onboarding_done === true
        ? `/${loc}/dashboard`
        : `/${loc}/onboarding`;
    return redirectWithCookies(url, pendingCookies);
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
      url.pathname = `/${loc}/onboarding`;
      return redirectWithCookies(url, pendingCookies);
    }

    if (done && onOnboarding) {
      const url = request.nextUrl.clone();
      url.pathname = `/${loc}/dashboard`;
      return redirectWithCookies(url, pendingCookies);
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next|api|auth/callback|.*\\..*).*)"],
};
