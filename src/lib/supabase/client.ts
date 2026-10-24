import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: {
        // Server callback owns the PKCE exchange — avoid client race on ?code=.
        detectSessionInUrl: false,
        flowType: "pkce",
      },
    },
  );
}
