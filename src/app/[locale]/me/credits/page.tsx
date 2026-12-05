import { buttonClass, CreditStamp } from "@montaku/ui";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getViewer } from "@/server/backend";

/** Owner-only wallet. View only: no exchange, transfer or withdrawal (UC-PR-06). */
// Owner-only: depends on the session cookie, never prerender.
export const dynamic = "force-dynamic";

export default async function CreditsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tn, tf, format, viewer] = await Promise.all([
    getTranslations("credit"),
    getTranslations("nav"),
    getTranslations("footer"),
    getFormatter(),
    getViewer(),
  ]);
  return (
    <section className="wrap py-10 md:py-16">
      <h1 className="font-display text-[44px] font-extrabold tracking-tight">{t("title")}</h1>
      {!viewer ? (
        <Link href="/sign-in" className={buttonClass("son", "mt-6")}>
          {tn("signIn")}
        </Link>
      ) : viewer.credit.available === 0 && viewer.credit.pending === 0 ? (
        <p className="brush mt-6 max-w-[28ch] text-[30px]">{t("empty")}</p>
      ) : (
        <dl className="mt-8 flex flex-wrap items-center gap-10">
          <CreditStamp amount={format.number(viewer.credit.available)} title={t("stampTitle")} />
          <div>
            <dt className="text-ink-muted text-sm">{t("available")}</dt>
            <dd className="font-mono text-2xl">{format.number(viewer.credit.available)}</dd>
          </div>
          <div>
            <dt className="text-ink-muted text-sm">{t("pending")}</dt>
            <dd className="font-mono text-2xl">{format.number(viewer.credit.pending)}</dd>
          </div>
        </dl>
      )}
      <p className="text-ink-muted border-rule mt-12 border-t pt-4 text-sm">{tf("credit")}</p>
    </section>
  );
}
