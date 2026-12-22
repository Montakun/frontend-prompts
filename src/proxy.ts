import createIntlProxy from "next-intl/middleware";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { chosenPath, LANG_CHOICE_KEY, routing } from "./i18n/routing";
import { pickBackend } from "./lib/backend-pool";
import { backendApiUrl } from "./lib/backend-url";
import { forwardedHeaders } from "./lib/edge";
import { refreshSupabaseSession } from "./lib/supabase/proxy";

const intl = createIntlProxy(routing);

export default async function proxy(req: NextRequest, event: NextFetchEvent) {
  // The browser calls /api/* on this site; forward it (cookies included) to the backend.
  // BACKEND_URL is read here, per request, not baked into the build. A dead primary backend is
  // replaced by BACKEND_FALLBACK_URL (lib/backend-pool.ts); each call is forwarded only once.
  const { pathname, search } = req.nextUrl;
  if (backendApiUrl(pathname, search)) {
    const { base, role } = await pickBackend((work) => event.waitUntil(work));
    const target = backendApiUrl(pathname, search, base);
    if (target)
      return NextResponse.rewrite(target, {
        request: { headers: forwardedHeaders(req.headers, new URL(target)) },
        headers: { "x-montakun-backend": role },
      });
  }

  // An address without a language is English, unless the visitor picked Vietnamese by hand.
  const chosen = chosenPath(pathname, req.cookies.get(LANG_CHOICE_KEY)?.value);
  const res = chosen
    ? NextResponse.redirect(new URL(`${chosen}${search}`, req.nextUrl))
    : intl(req);
  return refreshSupabaseSession(req, res);
}

export const config = {
  // /api/* (forwarded above) and every page; not the auth callback, Next internals or static files.
  matcher: ["/api/:path*", "/((?!api/|auth/|_next/|_vercel/|.*\\..*).*)"],
};
