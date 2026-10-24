import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getSupabaseProjectRef,
  isCurrentProjectAuthCookie,
} from "@/lib/supabase/project";

type CookieToSet = {
  name: string;
  value: string;
  options?: Parameters<NextResponse["cookies"]["set"]>[2];
};

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  let next = searchParams.get("next") ?? "/tr/dashboard";
  if (!next.startsWith("/")) next = "/tr/dashboard";

  if (!code) {
    return NextResponse.redirect(`${origin}/tr/login?error=auth`);
  }

  const cookieStore = await cookies();
  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocal = process.env.NODE_ENV === "development";
  const base = isLocal
    ? origin
    : forwardedHost
      ? `https://${forwardedHost}`
      : origin;

  const projectRef = getSupabaseProjectRef();
  const pendingCookies: CookieToSet[] = [];

  // Expire foreign-project auth cookies so they cannot shadow the session.
  cookieStore.getAll().forEach((c) => {
    if (
      c.name.startsWith("sb-") &&
      !isCurrentProjectAuthCookie(c.name, projectRef)
    ) {
      pendingCookies.push({
        name: c.name,
        value: "",
        options: { path: "/", maxAge: 0 },
      });
    }
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            const opts = {
              path: "/",
              sameSite: "lax" as const,
              ...options,
            };
            try {
              cookieStore.set(name, value, opts);
            } catch {
              // redirect response carries Set-Cookie
            }
            pendingCookies.push({ name, value, options: opts });
          });
        },
      },
    },
  );

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(`${origin}/tr/login?error=auth`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let redirectPath = next;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_done, locale")
      .eq("id", user.id)
      .maybeSingle();

    const locale =
      profile?.locale === "en" || profile?.locale === "tr"
        ? profile.locale
        : next.startsWith("/en")
          ? "en"
          : "tr";

    redirectPath = profile?.onboarding_done
      ? `/${locale}/dashboard`
      : `/${locale}/onboarding`;
  }

  const response = NextResponse.redirect(`${base}${redirectPath}`);
  pendingCookies.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });
  return response;
}
