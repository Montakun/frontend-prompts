"use client";

import { cx } from "@montakun/ui";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useReducer, type FocusEvent } from "react";
import { Link } from "@/i18n/navigation";
import {
  galleryStills,
  initialPreview,
  previewModeOf,
  previewReducer,
  SLIDE_MS,
  type PreviewEnv,
  type PreviewEvent,
  type PreviewState,
} from "@/lib/card-preview";
import { promptNumber } from "@/lib/format";
import { cardRatio } from "@/lib/masonry";
import { useReducedMotion } from "@/lib/use-media-query";
import type { Card } from "@/server/api-types";
import { CardMedia, CardText } from "./card-media";
import { localTitle, specLine } from "./format";
import { LikeButton } from "./like-button";

interface Props {
  prompt: Card;
  /** Media only (hero collage). */
  bare?: boolean;
  /** Force a height/width ratio, e.g. 3/4 in the remix chain. */
  ratio?: number;
  signedIn?: boolean;
  priority?: boolean;
  sizes?: string;
  /** Post preview: not a link, no like button, no hover preview. */
  preview?: boolean;
  className?: string;
}

/**
 * A prompt card: result media (true aspect ratio), title, model line, author and likes. The
 * whole card opens the detail (a modal over the list on soft navigation). Hover or keyboard
 * focus previews several results as a carousel, or plays a video's muted loop.
 */
export function PromptCard({
  prompt: p,
  bare,
  ratio,
  signedIn = false,
  priority,
  sizes = "(max-width: 600px) 50vw, (max-width: 1140px) 33vw, 20vw",
  preview,
  className,
}: Props) {
  const t = useTranslations("ticket");
  const tk = useTranslations("kind");
  const tl = useTranslations("lang");
  const locale = useLocale();
  const number = promptNumber(p.serial);
  const title = localTitle(p, locale);
  const reducedMotion = useReducedMotion();
  const env: PreviewEnv = {
    mode: preview || bare ? "none" : previewModeOf(p),
    reducedMotion,
  };
  const [state, dispatch] = useReducer(
    (s: PreviewState, e: PreviewEvent) => previewReducer(s, e, env),
    initialPreview,
  );
  const total = galleryStills(p.gallery).length;

  useEffect(() => {
    if (!state.active || env.mode !== "gallery") return;
    const id = window.setInterval(() => dispatch({ type: "tick", total }), SLIDE_MS);
    return () => window.clearInterval(id);
  }, [state.active, env.mode, total]);

  const textOnly = !p.media.src && Boolean(p.excerpt);
  const media = textOnly ? (
    <CardText
      text={p.excerpt!}
      lang={p.lang}
      ratio={ratio ?? cardRatio(p)}
      kindLabel={bare ? undefined : tk(p.kind)}
    />
  ) : (
    <CardMedia
      media={p.media}
      gallery={p.gallery}
      alt={title}
      ratio={ratio ?? cardRatio(p)}
      sizes={sizes}
      priority={priority}
      mode={env.mode}
      preview={state}
      kindLabel={bare ? undefined : tk(p.kind)}
    />
  );

  if (bare) return <div className={cx("card card-bare", className)}>{media}</div>;

  return (
    <article
      className={cx("card", className)}
      data-kind={p.kind}
      data-preview={textOnly ? "none" : env.mode}
      data-active={state.active ? "" : undefined}
      onPointerEnter={(e) => dispatch({ type: "pointerenter", pointerType: e.pointerType })}
      onPointerLeave={() => dispatch({ type: "pointerleave" })}
      onFocus={(e) =>
        dispatch({
          type: "focus",
          focusVisible: (e.target as HTMLElement).matches(":focus-visible"),
        })
      }
      onBlur={(e: FocusEvent<HTMLElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) dispatch({ type: "blur" });
      }}
    >
      {media}
      <div className="card-body">
        <h3 className="card-title">
          {preview ? (
            <span lang={p.titleTranslations?.[locale as "en" | "vi"] ? locale : p.lang}>
              {title}
            </span>
          ) : (
            <Link
              href={`/p/${p.slug}`}
              scroll={false}
              className="stretched"
              aria-label={t("open", { serial: number, title })}
            >
              {title}
            </Link>
          )}
        </h3>
        <p className="card-meta">
          {specLine(p, (n) => t("seconds", { n }))}
          <span className="card-lang" title={t("writtenIn", { lang: tl(p.lang) })}>
            {p.lang.toUpperCase()}
          </span>
        </p>
        <div className="card-foot">
          <span className="min-w-0 truncate">{p.author.displayName}</span>
          {preview ? null : (
            <LikeButton
              promptId={p.id}
              initialCount={p.likeCount}
              initialLiked={p.likedByViewer}
              signedIn={signedIn}
            />
          )}
        </div>
      </div>
    </article>
  );
}
