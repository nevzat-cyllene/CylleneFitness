import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export type CookieToSet = {
  name: string;
  value: string;
  options?: Parameters<NextResponse["cookies"]["set"]>[2];
};

/**
 * Refresh the auth session and write cookies onto the provided response
 * (e.g. next-intl's response) so options/path are not stripped.
 */
export async function updateSession(
  request: NextRequest,
  response: NextResponse,
) {
  const pendingCookies: CookieToSet[] = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            const opts = { path: "/", ...options };
            response.cookies.set(name, value, opts);
            pendingCookies.push({ name, value, options: opts });
          });
        },
      },
    },
  );

  // Do not use getSession() — validate JWT.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response, user, supabase, pendingCookies };
}

export function redirectWithCookies(
  url: URL,
  pendingCookies: CookieToSet[],
) {
  const redirectResponse = NextResponse.redirect(url);
  pendingCookies.forEach(({ name, value, options }) => {
    redirectResponse.cookies.set(name, value, options);
  });
  return redirectResponse;
}
