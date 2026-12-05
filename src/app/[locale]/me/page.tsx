import { formatSerial } from "@montaku/core";
import { buttonClass } from "@montaku/ui";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { LanguageSwitch } from "@/components/language-switch";
import { Link } from "@/i18n/navigation";
import { backend, getViewer } from "@/server/backend";

// Owner-only: depends on the session cookie, never prerender.
export const dynamic = "force-dynamic";

export default async function MePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tn, viewer, latestSerial] = await Promise.all([
    getTranslations("me"),
    getTranslations("nav"),
    getViewer(),
    backend.latestSerial(),
  ]);
  const next = formatSerial(latestSerial + 1);
  return (
    <section className="wrap py-10 md:py-16">
      <h1 className="font-display text-[44px] font-extrabold tracking-tight">
        {viewer ? viewer.displayName : t("title")}
      </h1>
      {viewer ? (
        <p className="brush mt-6 max-w-[24ch] text-[30px]">{t("empty", { next })}</p>
      ) : (
        <Link href="/sign-in" className={buttonClass("son", "mt-6")}>
          {tn("signIn")}
        </Link>
      )}
      <h2 className="mt-12 mb-3 text-lg font-bold">{t("language")}</h2>
      <Suspense>
        <LanguageSwitch className="flex items-center gap-1.5" />
      </Suspense>
    </section>
  );
}
