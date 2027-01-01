import { Avatar, buttonClass, cx } from "@montakun/ui";
import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";
import { MarkReadButton } from "@/components/mark-read-button";
import { Link } from "@/i18n/navigation";
import { one } from "@/lib/query";
import { backend, getViewer } from "@/server/backend";
import type { Notification } from "@/server/api-types";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("notifications"), robots: { index: false } };
}

export default async function NotificationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const cursor = one((await searchParams).cursor);
  // Asked together with the viewer, not after it: signed out, the backend answers 401 → null.
  const [t, tst, format, viewer, page] = await Promise.all([
    getTranslations("notifications"),
    getTranslations("status"),
    getFormatter(),
    getViewer(),
    backend.notifications(cursor),
  ]);

  const line = (n: Notification): ReactNode => {
    // report_result carries the desk's action; moderation carries the ticket's new status.
    const ACTION_STATUS: Record<string, string> = {
      approve: "published",
      restore: "published",
      hide: "hidden",
      remove: "removed",
    };
    const action = n.data?.action as string | undefined;
    const raw =
      n.type === "report_result"
        ? (ACTION_STATUS[action ?? ""] ?? "noChange")
        : ((n.data?.status as string | undefined) ?? ACTION_STATUS[action ?? ""]);
    const result =
      raw && ["draft", "pending_review", "published", "hidden", "removed"].includes(raw)
        ? tst(raw as "published")
        : t("noChange");
    // Decisions about a blog post carry the post itself instead of a prompt.
    const article = n.data?.article as { slug: string; title: string } | undefined;
    const about = article
      ? { href: `/blog/${article.slug}`, title: article.title }
      : n.prompt
        ? { href: `/p/${n.prompt.slug}`, title: n.prompt.title }
        : null;
    const comment = n.data?.comment as { excerpt: string } | undefined;
    const key =
      n.type !== "report_result" && n.type !== "moderation"
        ? n.type
        : comment
          ? (`${n.type}_comment` as const)
          : article && n.type === "report_result"
            ? "report_result_article"
            : n.type;
    return t.rich(key, {
      excerpt: comment?.excerpt ?? "",
      actorName: n.actor?.displayName ?? t("someone"),
      promptTitle: about?.title ?? t("aTicket"),
      result,
      likes: format.number(Number(n.data?.milestone ?? n.data?.validLikes ?? 0)),
      actor: (chunks) =>
        n.actor ? (
          <Link href={`/u/${n.actor.handle}`} className="font-semibold hover:underline">
            {chunks}
          </Link>
        ) : (
          chunks
        ),
      prompt: (chunks) =>
        about ? (
          <Link href={about.href} className="font-semibold underline underline-offset-4">
            {chunks}
          </Link>
        ) : (
          chunks
        ),
    });
  };

  return (
    <section className="wrap py-10 md:py-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-[40px] font-extrabold tracking-tight md:text-[44px]">
          {t("title")}
        </h1>
        {page?.items.some((n) => !n.readAt) ? <MarkReadButton /> : null}
      </div>
      {!viewer || !page ? (
        <Link href="/sign-in" className={buttonClass("son", "mt-6")}>
          {t("signIn")}
        </Link>
      ) : page.items.length === 0 ? (
        <p className="brush text-ink-muted mt-10 max-w-[30ch] text-[28px]">{t("empty")}</p>
      ) : (
        <>
          <ol className="border-ink mt-8 max-w-[760px] border-t">
            {page.items.map((n) => (
              <li
                key={n.id}
                className={cx(
                  "border-rule flex items-start gap-3 border-b py-4",
                  !n.readAt && "bg-paper-raised -mx-3 px-3",
                )}
              >
                {n.actor ? (
                  <Avatar name={n.actor.displayName} src={n.actor.avatarUrl} size={36} />
                ) : (
                  <span
                    aria-hidden
                    className="border-ink-muted h-9 w-9 shrink-0 border border-dashed"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p>{line(n)}</p>
                  <p className="text-ink-muted mt-0.5 text-[13px]">
                    <time dateTime={n.createdAt}>{format.relativeTime(new Date(n.createdAt))}</time>
                    {!n.readAt ? (
                      <>
                        {" · "}
                        <span className="text-ink font-semibold">{t("unread")}</span>
                      </>
                    ) : null}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          {page.nextCursor ? (
            <Link
              href={{ pathname: "/notifications", query: { cursor: page.nextCursor } }}
              className={buttonClass("vien", "mt-6")}
            >
              {t("more")}
            </Link>
          ) : null}
        </>
      )}
    </section>
  );
}
