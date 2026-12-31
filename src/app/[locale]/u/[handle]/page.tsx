import { Avatar, buttonClass } from "@montakun/ui";
import type { Metadata } from "next";
import Image from "next/image";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleResults } from "@/components/article-results";
import { CheckReasons } from "@/components/check-reasons";
import { FeedGrid } from "@/components/feed-grid";
import { FollowButton } from "@/components/follow-button";
import { optimizable } from "@/components/format";
import { LanguageSwitch } from "@/components/language-switch";
import { SignOutButton } from "@/components/sign-out-button";
import { SkillList } from "@/components/skill-list";
import { Link } from "@/i18n/navigation";
import { promptNumber, safeHttpUrl } from "@/lib/format";
import { one } from "@/lib/query";
import { alternatesFor } from "@/lib/seo";
import { backend, getHealth, getViewer } from "@/server/backend";

type Params = Promise<{ locale: string; handle: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, handle } = await params;
  const p = await backend.user(handle).catch(() => null);
  if (!p) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  // Public profile: never Credit numbers (NFR-UI-08).
  return {
    title: t("profile", { name: p.displayName, handle: p.handle }),
    description: p.bio || t("profileDescription", { count: p.promptCount }),
    alternates: alternatesFor(locale, `/u/${p.handle}`),
    openGraph: { type: "profile", images: p.avatarUrl ? [{ url: p.avatarUrl }] : [] },
  };
}

/** Creator profile (SRS screen 4, T-PF-01). Never shows Credit. */
export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, handle } = await params;
  setRequestLocale(locale);
  const [profile, viewer] = await Promise.all([backend.user(handle), getViewer()]);
  if (!profile) notFound();
  const isOwner = viewer?.id === profile.id;
  const tabRaw = one((await searchParams).tab);
  const tab =
    tabRaw === "skills" || tabRaw === "blog"
      ? tabRaw
      : tabRaw === "saved" && isOwner
        ? "saved"
        : "prompts";
  const articlesEndpoint = `/articles?author=${encodeURIComponent(profile.handle)}&locale=${locale}`;

  const [
    t,
    tb,
    tn,
    ts,
    format,
    latestSerial,
    health,
    drafts,
    pending,
    prompts,
    skills,
    articles,
    waiting,
  ] = await Promise.all([
    getTranslations("profile"),
    getTranslations("blog"),
    getTranslations("nav"),
    getTranslations("status"),
    getFormatter(),
    isOwner ? backend.latestSerial() : 0,
    isOwner ? getHealth() : null,
    isOwner ? backend.myPrompts("draft").catch(() => null) : null,
    isOwner ? backend.myPrompts("pending_review").catch(() => null) : null,
    tab === "skills" || tab === "blog"
      ? null
      : backend.userPrompts(profile.handle, tab).catch(() => null),
    tab === "skills" ? backend.userSkills(profile.handle).catch(() => null) : null,
    tab === "blog" ? backend.articles({ author: profile.handle, locale }).catch(() => null) : null,
    tab === "blog" && isOwner ? backend.waitingArticles().catch(() => null) : null,
  ]);
  const enc = encodeURIComponent(profile.handle);

  const stats = [
    { n: profile.following, label: t("following") },
    { n: profile.validLikes, label: t("validLikes") },
    { n: profile.promptCount, label: t("tickets", { count: profile.promptCount }) },
  ];
  const tabs = [
    { key: "prompts", label: t("tabPrompts") },
    ...(isOwner ? [{ key: "saved", label: t("tabSaved") }] : []),
    { key: "skills", label: t("tabSkills") },
    { key: "blog", label: t("tabBlog") },
  ];

  return (
    <div className="pb-20">
      <div className="bg-paper-deep border-ink relative h-[160px] overflow-hidden border-b md:h-[240px]">
        {profile.coverUrl ? (
          <Image
            src={profile.coverUrl}
            alt=""
            fill
            sizes="100vw"
            priority
            unoptimized={!optimizable(profile.coverUrl)}
            className="object-cover"
          />
        ) : (
          <div aria-hidden className="profile-cover-blank absolute inset-0" />
        )}
      </div>
      <section className="wrap">
        <div className="flex flex-col gap-6 pt-4 md:flex-row md:items-end md:justify-between">
          <div className="flex items-end gap-5">
            <Avatar
              name={profile.displayName}
              src={profile.avatarUrl}
              size={112}
              alt={t("avatarOf", { name: profile.displayName })}
              className="bg-paper-raised relative -mt-16 shrink-0 rotate-[-2deg] border-2 shadow-[0_12px_24px_-14px_rgb(60_40_20/0.5)] md:-mt-20"
            />
            <div className="min-w-0 pb-1">
              <h1 className="font-display text-[34px] leading-tight font-extrabold tracking-[-0.02em] md:text-[44px]">
                {profile.displayName}
              </h1>
              <p className="text-ink-muted font-mono text-sm">@{profile.handle}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isOwner ? (
              <>
                <span className="text-sm">
                  <b className="font-mono text-base">{format.number(profile.followers)}</b>{" "}
                  <span className="text-ink-muted">
                    {t("followers", { count: profile.followers })}
                  </span>
                </span>
                <Link href="/me/settings" className={buttonClass("vien")}>
                  {t("edit")}
                </Link>
                <SignOutButton mode={health?.auth ?? "supabase"} />
              </>
            ) : (
              <FollowButton
                handle={profile.handle}
                name={profile.displayName}
                initialFollowing={profile.followedByViewer}
                initialFollowers={profile.followers}
                signedIn={Boolean(viewer)}
              />
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            {profile.bio ? <p className="max-w-[60ch] text-[17px]">{profile.bio}</p> : null}
            {profile.links?.length ? (
              <ul aria-label={t("links")} className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                {profile.links.map((l) => {
                  const url = safeHttpUrl(l.url);
                  return url ? (
                    <li key={url}>
                      <a
                        href={url}
                        rel="nofollow ugc noopener noreferrer"
                        className="underline underline-offset-4"
                      >
                        {l.label || new URL(url).hostname}
                      </a>
                    </li>
                  ) : null;
                })}
              </ul>
            ) : null}
            <p className="text-ink-muted mt-3 text-sm">
              {t("joined", {
                date: format.dateTime(new Date(profile.joinedAt), {
                  month: "long",
                  year: "numeric",
                }),
              })}
            </p>
          </div>
          <dl className="border-ink grid grid-cols-3 border-y py-3 text-center md:text-left">
            {stats.map((s) => (
              <div key={s.label} className="px-2">
                <dd className="font-mono text-xl">{format.number(s.n)}</dd>
                <dt className="text-ink-muted text-[13px] leading-snug">{s.label}</dt>
              </div>
            ))}
            <div className="col-span-3 mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 px-2 text-left">
              <dt className="text-ink-muted text-[13px]" title={t("trustHint")}>
                {t("trust")}
              </dt>
              <dd className="font-mono">{format.number(profile.trustScore)}</dd>
              {profile.badges?.length ? (
                <>
                  <dt className="sr-only">{t("badges")}</dt>
                  {profile.badges.map((b) => (
                    <dd key={b} className="tag">
                      {b}
                    </dd>
                  ))}
                </>
              ) : null}
            </div>
          </dl>
        </div>

        {isOwner && (drafts?.items.length || pending?.items.length) ? (
          <aside
            className="border-ink-muted mt-8 border border-dashed p-4"
            aria-label={t("drafts")}
          >
            {drafts?.items.length ? (
              <>
                <h2 className="font-semibold">
                  {t("draftsCount", { count: drafts.items.length })}
                </h2>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {drafts.items.map((d) => (
                    <li key={d.id}>
                      <Link href={{ pathname: "/post", query: { draft: d.slug } }} className="tag">
                        {d.title || promptNumber(d.serial)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            {pending?.items.length ? (
              <p className="text-ink-muted mt-2 text-sm">
                {t("pendingReview", { count: pending.items.length })}
              </p>
            ) : null}
          </aside>
        ) : null}

        {isOwner ? (
          <div className="mt-6 md:hidden">
            <Suspense>
              <LanguageSwitch className="flex items-center gap-1.5" />
            </Suspense>
          </div>
        ) : null}

        <nav aria-label={t("tabs")} className="tabs mt-10">
          {tabs.map((x) => (
            <Link
              key={x.key}
              href={{
                pathname: `/u/${profile.handle}`,
                query: x.key === "prompts" ? {} : { tab: x.key },
              }}
              scroll={false}
              aria-current={tab === x.key ? "page" : undefined}
            >
              {x.label}
            </Link>
          ))}
        </nav>

        {tab === "skills" ? (
          skills?.items.length ? (
            <div className="mt-6">
              <SkillList items={skills.items} />
            </div>
          ) : (
            <p className="text-ink-muted py-12">{t("skillsEmpty")}</p>
          )
        ) : tab === "blog" ? (
          <div className="mt-6">
            {waiting?.items.length ? (
              <section className="mb-10 max-w-[760px]">
                <h2 className="font-semibold">{tb("notPublic")}</h2>
                <ul className="mt-2">
                  {waiting.items.map((a) => (
                    <li key={a.id} className="border-rule border-t py-4">
                      <p>
                        <Link
                          href={`/blog/${a.slug}`}
                          className="font-semibold underline underline-offset-4"
                        >
                          {a.title}
                        </Link>{" "}
                        <span className="text-ink-muted text-sm">{ts(a.status)}</span>
                      </p>
                      <div className="mt-1 text-sm">
                        {a.status === "pending_review" ? (
                          <CheckReasons check={a.check} />
                        ) : (
                          <p>{tb("takenDown")}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {articles?.items.length ? (
              <ArticleResults initial={articles} endpoint={articlesEndpoint} byline={false} />
            ) : (
              <p className="text-ink-muted py-6">{t("blogEmpty")}</p>
            )}
            {isOwner ? (
              <Link href="/post/blog" className={buttonClass("vien", "mt-6")}>
                {tb("write_post")}
              </Link>
            ) : null}
          </div>
        ) : prompts && prompts.items.length === 0 && tab === "prompts" ? (
          <div className="flex max-w-[26ch] flex-col items-start gap-6 py-14">
            <p className="brush text-[30px]">
              {isOwner ? t("empty") : t("emptyOther", { name: profile.displayName })}
            </p>
            {isOwner ? (
              <>
                {latestSerial ? (
                  <p>{t("emptyNext", { serial: promptNumber(latestSerial + 1) })}</p>
                ) : null}
                <Link href="/post" className={buttonClass("son")}>
                  {tn("post")}
                </Link>
              </>
            ) : null}
          </div>
        ) : (
          <FeedGrid
            key={tab}
            initial={prompts}
            endpoint={`/users/${enc}/prompts?tab=${tab}`}
            signedIn={Boolean(viewer)}
            emptyText={
              tab === "saved" ? t("savedEmpty") : t("emptyOther", { name: profile.displayName })
            }
            endText={null}
          />
        )}
      </section>
    </div>
  );
}
