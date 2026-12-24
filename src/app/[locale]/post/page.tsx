import { buttonClass } from "@montakun/ui";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PostWizard } from "@/components/post/post-wizard";
import { ShareTabs } from "@/components/post/share-tabs";
import { Link } from "@/i18n/navigation";
import { one } from "@/lib/query";
import { backend, getViewer } from "@/server/backend";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("post"), robots: { index: false } };
}

/** Post a ticket (UC-PR-02). Signed-in only; ?draft=<slug> resumes a server draft. */
export default async function PostPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const draftSlug = one((await searchParams).draft);
  const [t, viewer, latestSerial] = await Promise.all([
    getTranslations("post"),
    getViewer(),
    backend.latestSerial(),
  ]);
  const draft = viewer && draftSlug ? await backend.ticket(draftSlug).catch(() => null) : null;
  const ownDraft =
    draft && draft.author.id === viewer?.id && draft.status === "draft" ? draft : null;

  return (
    <section className="wrap py-10 pb-20 md:py-14">
      <ShareTabs current="prompt" />
      <h1 className="font-display text-[40px] font-extrabold tracking-tight md:text-[48px]">
        {t("title")}
      </h1>
      <p className="text-ink-muted mt-2 max-w-[60ch]">{t("intro")}</p>
      {viewer ? (
        <PostWizard
          key={ownDraft?.id ?? "new"}
          viewer={viewer}
          latestSerial={latestSerial}
          serverDraft={ownDraft}
        />
      ) : (
        <Link href="/sign-in" className={buttonClass("son", "mt-8")}>
          {t("signIn")}
        </Link>
      )}
    </section>
  );
}
