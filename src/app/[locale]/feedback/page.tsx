import { buttonClass } from "@montakun/ui";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FeedbackForm } from "@/components/feedback-form";
import { Link } from "@/i18n/navigation";
import { one } from "@/lib/query";
import { getViewer } from "@/server/backend";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("feedback"), robots: { index: false } };
}

/** Write to the admin about the site. ?from=<path> is the page the person came from. */
export default async function FeedbackPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, viewer, sp] = await Promise.all([
    getTranslations("feedback"),
    getViewer(),
    searchParams,
  ]);
  const from = one(sp.from);
  return (
    <section className="wrap py-10 pb-20 md:py-14">
      <h1 className="font-display text-[40px] font-extrabold tracking-tight md:text-[48px]">
        {t("title")}
      </h1>
      <p className="text-ink-muted mt-2 max-w-[60ch]">{t("intro")}</p>
      {viewer ? (
        <FeedbackForm from={from} />
      ) : (
        <Link href="/sign-in" className={buttonClass("son", "mt-8")}>
          {t("signIn")}
        </Link>
      )}
    </section>
  );
}
