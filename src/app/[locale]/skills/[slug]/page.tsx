import { buttonClass, LinkIcon } from "@montakun/ui";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { FeedGrid } from "@/components/feed-grid";
import { purposeLine } from "@/components/format";
import { NeedsLine } from "@/components/needs-tag";
import { Link } from "@/i18n/navigation";
import { safeFileHref, safeHttpUrl } from "@/lib/format";
import { alternatesFor } from "@/lib/seo";
import { backend, getViewer } from "@/server/backend";

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const data = await backend.skill(slug).catch(() => null);
  if (!data) return {};
  return {
    title: data.skill.name,
    description: (purposeLine(data.skill, locale)?.text || data.skill.description).slice(0, 160),
    alternates: alternatesFor(locale, `/skills/${slug}`),
  };
}

/** Skill page (SRS screen 6, T-SK-01): name, type, description, file/link, tickets using it. */
export default async function SkillPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [data, viewer, t] = await Promise.all([
    backend.skill(slug),
    getViewer(),
    getTranslations("skills"),
  ]);
  if (!data) notFound();
  const { skill, prompts } = data;
  const purpose = purposeLine(skill, locale);
  const url = skill.url ? safeHttpUrl(skill.url) : null;
  const fileHref = safeFileHref(skill.fileUrl);

  return (
    <section className="wrap py-10 md:py-16">
      <Link
        href="/skills"
        className="mb-6 inline-flex font-mono text-[13px] tracking-[0.06em] uppercase"
      >
        ← {t("title")}
      </Link>
      <div className="grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div>
          <p className="text-ink-muted font-mono text-xs tracking-[0.12em] uppercase">
            {t(`type_${skill.type}`)}
          </p>
          <h1 className="font-display mt-2 text-[40px] leading-tight font-extrabold tracking-[-0.02em] md:text-[52px]">
            {skill.name}
          </h1>
          {purpose ? (
            <p
              lang={purpose.lang}
              className="mt-4 max-w-[48ch] text-[20px] leading-snug font-medium"
            >
              {purpose.text}
            </p>
          ) : null}
          {skill.needs ? <NeedsLine needs={skill.needs} className="mt-4" /> : null}
          {skill.description && skill.description !== purpose?.text ? (
            <p
              className={
                purpose
                  ? "text-ink-muted mt-3 max-w-[62ch] whitespace-pre-line"
                  : "mt-4 max-w-[62ch] text-[17px] whitespace-pre-line"
              }
            >
              {skill.description}
            </p>
          ) : null}
        </div>
        <aside className="border-ink flex flex-col gap-3 self-start border-y py-4">
          {skill.author?.url ? (
            <p className="text-sm">
              {t("colAuthor")}:{" "}
              <a
                href={skill.author.url}
                rel="nofollow noopener noreferrer"
                className="font-medium hover:underline"
              >
                {skill.author.name}
              </a>
            </p>
          ) : null}
          {skill.source ? (
            <p className="text-ink-muted font-mono text-xs">
              {skill.source.repo ?? skill.source.host}
              {skill.source.stars != null ? ` · ★ ${skill.source.stars}` : ""}
              {skill.source.license ? ` · ${skill.source.license}` : ""}
            </p>
          ) : null}
          {skill.createdBy ? (
            <p className="text-sm">
              <Link href={`/u/${skill.createdBy.handle}`} className="hover:underline">
                {t("by", { name: skill.createdBy.displayName })}
              </Link>
            </p>
          ) : null}
          <p className="font-mono text-sm">{t("usedBy", { count: skill.promptCount })}</p>
          {url ? (
            <a href={url} rel="nofollow ugc noopener noreferrer" className={buttonClass("muc")}>
              <LinkIcon />
              {t("open")}
            </a>
          ) : null}
          {fileHref ? (
            <a href={fileHref} download className={buttonClass("vien")}>
              {t("download")}
            </a>
          ) : null}
        </aside>
      </div>
      <h2 className="font-display border-ink mt-14 border-b pb-4 text-[26px] font-extrabold tracking-tight">
        {t("prompts")}
      </h2>
      <FeedGrid
        initial={prompts}
        endpoint={`/skills/${encodeURIComponent(slug)}/prompts`}
        signedIn={Boolean(viewer)}
        emptyText={t("promptsEmpty")}
        endText={null}
      />
    </section>
  );
}
