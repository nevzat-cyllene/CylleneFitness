import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import {
  redirectWithCookies,
  updateSession,
} from "./lib/supabase/middleware";
import {
  getSupabaseProjectRef,
  isCurrentProjectAuthCookie,
} from "./lib/supabase/project";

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
  const pathname = request.nextUrl.pathname;

  // If OAuth landed on Site URL / login with ?code=, forward to callback.
  const oauthCode = request.nextUrl.searchParams.get("code");
  if (
    oauthCode &&
    !pathname.startsWith("/auth/callback") &&
    !pathname.startsWith("/auth/google")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/callback";
    const next =
      request.nextUrl.searchParams.get("next") ??
      `/${routing.defaultLocale}/onboarding`;
    url.search = `?code=${encodeURIComponent(oauthCode)}&next=${encodeURIComponent(next)}`;
    return NextResponse.redirect(url);
  }

  // next-intl first — keep its rewrite/locale response; write auth cookies onto it.
  const intlResponse = intlMiddleware(request);

  // Clear foreign-project sb-* cookies on the response (login loops / PKCE breaks).
  const projectRef = getSupabaseProjectRef();
  request.cookies.getAll().forEach((c) => {
    if (
      c.name.startsWith("sb-") &&
      !isCurrentProjectAuthCookie(c.name, projectRef)
    ) {
      intlResponse.cookies.set(c.name, "", { path: "/", maxAge: 0 });
    }
  });

  const { response, user, supabase, pendingCookies } = await updateSession(
    request,
    intlResponse,
  );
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
  // Keep /auth/* out of middleware (callback + google OAuth start).
  matcher: ["/((?!_next|api|auth/|.*\\..*).*)"],
};
