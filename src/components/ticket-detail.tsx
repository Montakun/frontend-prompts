import { Avatar, CreditStamp, Ticket } from "@montakun/ui";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cardRatio } from "@/lib/masonry";
import type { Detail, Viewer } from "@/server/api-types";
import { TrackView } from "./analytics";
import { Comments } from "./comments";
import { localTitle, purposeLine } from "./format";
import { InvoiceTable } from "./invoice-table";
import { LastTried } from "./last-tried";
import { MediaCarousel } from "./media-carousel";
import { NeedsLine } from "./needs-tag";
import { PromptPrint } from "./prompt-print";
import { ReportButton } from "./report-dialog";
import { SaveButton } from "./save-button";
import { TryChat } from "./try-chat";
import { VerifyPanel } from "./verify-panel";
import { Masonry } from "./masonry";
import { PromptCard } from "./prompt-card";
import { promptNumber } from "@/lib/format";

/**
 * Prompt detail (SRS screen 2), shared by the SSR page /p/[slug] and the modal over the feed.
 * Concept A (2026-12-20): left = the result with its parameters and skills (sticky on desktop);
 * right = title, then the action row and a prompt box that scrolls past 340px.
 */
export async function TicketDetail({
  p,
  viewer,
  titleId,
}: {
  p: Detail;
  viewer: Viewer | null;
  titleId: string;
}) {
  const [t, tk, ts, format, locale] = await Promise.all([
    getTranslations("detail"),
    getTranslations("kind"),
    getTranslations("status"),
    getFormatter(),
    getLocale(),
  ]);
  const signedIn = Boolean(viewer);
  const isOwner = viewer?.id === p.author.id;
  const earned = isOwner ? p.creditEarned : undefined;
  const title = localTitle(p, locale);
  const purpose = purposeLine(p, locale);
  const serial = promptNumber(p.serial);
  const media = p.mediaAll?.length ? p.mediaAll : [p.media];
  const textOnly = !p.media.src && !p.mediaAll?.length;

  return (
    <>
      {!p.status || p.status === "published" ? <TrackView promptId={p.id} kind={p.kind} /> : null}
      <div
        className={
          textOnly
            ? "mx-auto grid max-w-[760px] items-start"
            : "grid items-start gap-7 md:grid-cols-[7fr_5fr] md:grid-rows-[auto_1fr] md:gap-x-12 md:gap-y-2"
        }
      >
        {/* A text-only prompt (app / agent) has no result: the prompt itself is the page. */}
        {textOnly ? null : (
          <div className="min-w-0">
            <Ticket kind={p.kind} kindLabel={tk(p.kind)} serial={serial} tilt={-0.6}>
              <MediaCarousel media={media} title={title} />
            </Ticket>
          </div>
        )}

        <div
          className={textOnly ? "min-w-0" : "min-w-0 md:col-start-2 md:row-span-2 md:row-start-1"}
        >
          <p className="text-ink-muted flex flex-wrap items-center gap-x-2 font-mono text-xs tracking-[0.12em]">
            <span>{serial}</span>·<span>{tk(p.kind)}</span>·<span>{t("postedBy")}</span>
            <Link
              href={`/u/${p.author.handle}`}
              className="text-ink inline-flex items-center gap-1.5 hover:underline"
            >
              <Avatar name={p.author.displayName} src={p.author.avatarUrl} size={20} />
              {p.author.displayName.toUpperCase()}
            </Link>
          </p>
          <h1
            id={titleId}
            className="font-display mt-2 mb-3 text-[32px] font-extrabold tracking-[-0.02em] text-balance md:text-[40px]"
          >
            {title}
          </h1>
          {purpose ? (
            <p lang={purpose.lang} className="mb-4 max-w-[56ch] text-[17px] leading-snug">
              {purpose.text}
            </p>
          ) : null}
          {p.needs ? <NeedsLine needs={p.needs} className="mb-4" /> : null}
          {p.status && p.status !== "published" ? (
            <p className="border-ink mb-2 inline-block border px-2 py-1 font-mono text-xs">
              {t("status", { status: ts(p.status) })}
            </p>
          ) : null}
          {p.remixOf ? (
            <p className="text-ink-muted text-sm">
              <Link href={`/p/${p.remixOf.slug}`} className="underline underline-offset-4">
                {t("remixOf", { serial: promptNumber(p.remixOf.serial) })}
              </Link>
            </p>
          ) : null}
          <PromptPrint
            promptId={p.id}
            kind={p.kind}
            text={p.promptText}
            lang={p.lang}
            translation={p.translation}
            canTranslate={p.canTranslate}
            negativePrompt={p.negativePrompt}
            videoNews={viewer?.videoNews}
            likeCount={p.likeCount}
            liked={p.likedByViewer}
            signedIn={signedIn}
            primaryActions={
              <TryChat
                variant="button"
                prompt={{
                  id: p.id,
                  kind: p.kind,
                  title,
                  model: p.model,
                  promptText: p.promptText,
                  author: p.author.handle,
                  cover: p.media.src
                    ? (p.media.poster ?? (p.media.kind === "video" ? undefined : p.media.src))
                    : undefined,
                }}
                signedIn={signedIn}
                credit={viewer?.credit.available}
              />
            }
            extraActions={
              <>
                <SaveButton
                  promptId={p.id}
                  initialSaved={p.savedByViewer}
                  signedIn={signedIn}
                  compact
                />
                {isOwner ? null : (
                  <ReportButton promptId={p.id} serial={serial} signedIn={signedIn} compact />
                )}
              </>
            }
          />
          {p.trials && (!p.status || p.status === "published") ? (
            <LastTried
              // A try-it run refreshes the page: start again from the new date.
              key={p.trials.lastTried?.at}
              promptId={p.id}
              promptModel={p.model}
              initial={p.trials}
              signedIn={signedIn}
            />
          ) : null}
          {isOwner ? (
            <div className="border-tem text-tem mt-6 flex items-center gap-4 border border-dashed p-3.5 text-sm">
              <CreditStamp amount={`+${format.number(earned ?? 0)}`} tilt={4} />
              <span>{t("ownerNote")}</span>
            </div>
          ) : null}
          {isOwner ? <VerifyPanel promptId={p.id} autoCheck={p.status === "published"} /> : null}
          {p.tags?.length ? (
            <div className="mt-5">
              <h2 className="mb-2 text-sm font-semibold">{t("tags")}</h2>
              <ul className="flex flex-wrap gap-2">
                {p.tags.map((tag) => (
                  <li key={tag}>
                    <Link
                      href={{ pathname: "/search", query: { q: tag } }}
                      className="tag"
                      lang={p.lang}
                    >
                      #{tag}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
        {/* Concept A: parameters and skills sit under the result on desktop and after the prompt on
            phones, so the right column is the prompt alone. */}
        <div className={textOnly ? "min-w-0" : "min-w-0 md:col-start-1 md:row-start-2"}>
          <InvoiceTable prompt={p} creditEarned={earned} />
          {p.skills?.length ? (
            <div className="mt-7">
              <h2 className="mb-2 text-sm font-semibold">{t("skills")}</h2>
              <ul className="flex flex-wrap gap-2">
                {p.skills.map((s) => (
                  <li key={s.id}>
                    <Link href={`/skills/${s.slug}`} className="chip chip-sm">
                      <i aria-hidden className="!h-4 !w-1.5" />
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      {p.remixChain?.length ? (
        <section className="mt-16">
          <h2 className="brush mb-5 text-[34px]">{t("remixChain")}</h2>
          <ol className="relative grid grid-cols-2 gap-6 md:grid-cols-4">
            <li
              aria-hidden
              className="border-ink-muted pointer-events-none absolute inset-x-0 top-1/2 -z-10 border-t-[1.5px] border-dashed"
            />
            {p.remixChain.map((c) => (
              <li key={`${c.id}-chain`}>
                <PromptCard
                  prompt={c}
                  ratio={3 / 4}
                  signedIn={signedIn}
                  sizes="(max-width: 860px) 50vw, 25vw"
                />
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <Comments promptId={p.id} signedIn={signedIn} />

      {p.related?.length ? (
        <section className="mt-16">
          <h2 className="font-display mb-6 text-[26px] font-extrabold tracking-tight">
            {t("related")}
          </h2>
          <Masonry
            items={p.related.slice(0, 6).map((c) => ({
              key: `${c.id}-rel`,
              ratio: cardRatio(c),
              node: <PromptCard prompt={c} signedIn={signedIn} />,
            }))}
          />
        </section>
      ) : null}
    </>
  );
}
