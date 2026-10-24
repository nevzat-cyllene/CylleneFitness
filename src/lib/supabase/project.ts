/** Project ref from NEXT_PUBLIC_SUPABASE_URL (sb-<ref>-auth-token…). */
export function getSupabaseProjectRef(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  try {
    return new URL(url).hostname.split(".")[0] ?? "";
  } catch {
    return "";
  }
}

export function isCurrentProjectAuthCookie(
  cookieName: string,
  projectRef: string,
): boolean {
  if (!projectRef) return cookieName.startsWith("sb-");
  return cookieName.startsWith(`sb-${projectRef}-`);
}
