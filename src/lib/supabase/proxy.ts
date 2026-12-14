import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";

/** Supabase SSR keeps the session in `sb-<ref>-auth-token`, split into `.0`, `.1`… when large. */
const SESSION_COOKIE = /^sb-.+-auth-token(\.\d+)?$/;

/**
 * Refreshes the Supabase session cookie on the response produced by the i18n proxy.
 *
 * This runs before every page, so it must not wait on the network when it does not have to:
 * - no session cookie (anonymous visitor): nothing to refresh, return at once;
 * - otherwise `getClaims()` checks the access token locally against the project's JWKS (fetched
 *   once and cached per instance) and only calls Supabase Auth when the token has expired and
 *   needs a refresh. `getUser()` called the Auth server on every page view (~0.3–1 s each).
 */
export async function refreshSupabaseSession(req: NextRequest, res: NextResponse) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return res;
  if (!req.cookies.getAll().some((c) => SESSION_COOKIE.test(c.name))) return res;
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value, options } of list) res.cookies.set(name, value, options);
      },
    },
  });
  await supabase.auth.getClaims();
  return res;
}
