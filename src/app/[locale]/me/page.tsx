import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getViewer } from "@/server/backend";

export const dynamic = "force-dynamic";

/** /me → your public profile, or the sign-in page. */
export default async function MePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await getViewer();
  return redirect({ href: viewer ? `/u/${viewer.handle}` : "/sign-in", locale });
}
