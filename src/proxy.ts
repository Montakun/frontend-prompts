import createIntlProxy from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { backendApiUrl } from "./lib/backend-url";
import { refreshSupabaseSession } from "./lib/supabase/proxy";

const intl = createIntlProxy(routing);

export default async function proxy(req: NextRequest) {
  // The browser calls /api/* on this site; forward it (cookies included) to the backend.
  // BACKEND_URL is read here, per request, not baked into the build.
  const target = backendApiUrl(req.nextUrl.pathname, req.nextUrl.search);
  if (target) return NextResponse.rewrite(target);

  const res = intl(req);
  return refreshSupabaseSession(req, res);
}

export const config = {
  // /api/* (forwarded above) and every page; not the auth callback, Next internals or static files.
  matcher: ["/api/:path*", "/((?!api/|auth/|_next/|_vercel/|.*\\..*).*)"],
};
