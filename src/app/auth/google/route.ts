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

/**
 * Server-side Google OAuth start so the PKCE code-verifier Set-Cookie
 * is on the same response as the redirect to Google (SSR-safe).
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const next = searchParams.get("next") ?? "/tr/onboarding";
  const safeNext = next.startsWith("/") ? next : "/tr/onboarding";
  const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;

  const cookieStore = await cookies();
  const projectRef = getSupabaseProjectRef();
  const pendingCookies: CookieToSet[] = [];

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
              /* attach on response below */
            }
            pendingCookies.push({ name, value, options: opts });
          });
        },
      },
    },
  );

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      queryParams: {
        access_type: "offline",
        prompt: "select_account",
      },
    },
  });

  const failUrl = `${origin}/tr/login?error=oauth_start`;
  const target = error || !data.url ? failUrl : data.url;
  const response = NextResponse.redirect(target, 303);
  pendingCookies.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });

  return response;
}
