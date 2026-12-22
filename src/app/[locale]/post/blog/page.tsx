import { buttonClass } from "@montakun/ui";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArticleForm } from "@/components/post/article-form";
import { ShareTabs } from "@/components/post/share-tabs";
import { Link } from "@/i18n/navigation";
import { one } from "@/lib/query";
import { backend, getViewer } from "@/server/backend";

export const dynamic = "force-dynamic";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("postBlog"), robots: { index: false } };
}

/** Write a blog post. Signed-in only; ?edit=<slug> opens one's own post. */
export default async function PostBlogPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const edit = one((await searchParams).edit);
  const [t, viewer] = await Promise.all([getTranslations("blog"), getViewer()]);
  const found = viewer && edit ? await backend.article(edit).catch(() => null) : null;
  const article = found && found.author.id === viewer?.id ? found : null;

  return (
    <section className="wrap py-10 pb-20 md:py-14">
      <ShareTabs current="blog" />
      <h1 className="font-display text-[40px] font-extrabold tracking-tight md:text-[48px]">
        {t(article ? "editTitle" : "writeTitle")}
      </h1>
      <p className="text-ink-muted mt-2 max-w-[60ch]">{t("writeIntro")}</p>
      {viewer ? (
        <ArticleForm key={article?.id ?? "new"} viewerId={viewer.id} article={article} />
      ) : (
        <Link href="/sign-in" className={buttonClass("son", "mt-8")}>
          {t("signIn")}
        </Link>
      )}
    </section>
  );
}
