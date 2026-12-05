import createIntlProxy from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { refreshSupabaseSession } from "./lib/supabase/proxy";

const intl = createIntlProxy(routing);

export default async function proxy(req: NextRequest) {
  const res = intl(req);
  return refreshSupabaseSession(req, res);
}

export const config = {
  // Everything except API routes, the auth callback, Next internals and files with an extension.
  matcher: ["/((?!api/|auth/|_next/|_vercel/|.*\\..*).*)"],
};
