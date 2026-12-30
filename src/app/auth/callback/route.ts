import { NextResponse, type NextRequest } from "next/server";
import { SIGNUP_COOKIE } from "@/lib/analytics";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** An account this young is new: it was made by the sign-in that is just ending. */
const NEW_ACCOUNT_MS = 10 * 60_000;

/** OAuth / magic-link return URL. Only same-site relative paths are accepted for `next`. */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next") ?? "/en";
  const next =
    /^\/(en|vi)(\/|$)/.test(nextParam) && !nextParam.startsWith("//") ? nextParam : "/en";
  if (code) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const res = NextResponse.redirect(new URL(next, url.origin));
      if (Date.now() - Date.parse(data.user.created_at) < NEW_ACCOUNT_MS) {
        // Read once by <Analytics />, which counts the sign-up. Holds the method, not the person.
        const method = data.user.app_metadata.provider ?? "email";
        res.cookies.set(SIGNUP_COOKIE, method, { path: "/", maxAge: 300, sameSite: "lax" });
      }
      return res;
    }
  }
  return NextResponse.redirect(new URL(`${next.slice(0, 3)}/sign-in?error=1`, url.origin));
}
