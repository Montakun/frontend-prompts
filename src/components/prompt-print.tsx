"use client";

import { Button, CopyIcon } from "@montakun/ui";
import type { PromptKind, PromptLang } from "@montakun/core";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { api } from "@/lib/api";
import { LikeButton } from "./like-button";
import { VideoSoon } from "./video-soon";

interface Props {
  promptId: string;
  kind: PromptKind;
  text: string;
  lang: PromptLang;
  translation?: { lang: PromptLang; text: string };
  /** There is none yet; the first reader who asks has it made. */
  canTranslate?: boolean;
  likeCount: number;
  liked: boolean;
  signedIn: boolean;
  negativePrompt?: string;
  /** The viewer asked to hear when Montakun Video opens. */
  videoNews?: boolean;
  /** Save / Report, printed in the same row as Like. */
  extraActions?: React.ReactNode;
  /** Printed right after Copy, e.g. the Try-it button. */
  primaryActions?: React.ReactNode;
}

/**
 * The "PROMPT PRINT / BẢN IN" box with the original prompt, the optional machine translation,
 * and the three actions. Copying stamps "COPIED / ĐÃ CHÉP" instead of showing a toast.
 */
export function PromptPrint({
  promptId,
  kind,
  text,
  lang,
  translation: stored,
  canTranslate = false,
  likeCount,
  liked,
  signedIn,
  negativePrompt,
  videoNews,
  extraActions,
  primaryActions,
}: Props) {
  const t = useTranslations("detail");
  const tl = useTranslations("lang");
  const [showTr, setShowTr] = useState(false);
  const [made, setMade] = useState<Props["translation"]>();
  const [translating, setTranslating] = useState(false);
  const [trFailed, setTrFailed] = useState(false);
  const translation = stored ?? made;
  const trLang = translation?.lang ?? (lang === "vi" ? "en" : "vi");
  const [stamp, setStamp] = useState(0);
  const [live, setLive] = useState("");
  const [failed, setFailed] = useState(false);
  const printRef = useRef<HTMLPreElement>(null);
  const translationRef = useRef<HTMLPreElement>(null);
  const [videoNote, setVideoNote] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bodyId = useId();
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  // Long prompts scroll inside a box of fixed height; "Show all" opens it fully.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || expanded) return;
    const measure = () => setOverflowing(el.scrollHeight > el.clientHeight + 4);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [expanded, showTr, text]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function toggleTranslation() {
    if (translation) return setShowTr(!showTr);
    setTranslating(true);
    setTrFailed(false);
    try {
      setMade(
        await api<Props["translation"]>(`/prompts/${promptId}/translation`, { method: "POST" }),
      );
      setShowTr(true);
    } catch {
      setTrFailed(true);
    } finally {
      setTranslating(false);
    }
  }

  async function copy() {
    const value = showTr && translation ? translation.text : text;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard blocked: select the text so the reader can copy it by hand.
      const node = showTr && translation ? translationRef.current : printRef.current;
      if (node) window.getSelection()?.selectAllChildren(node);
      setFailed(true);
      setLive(t("copyFailed"));
      return;
    }
    setFailed(false);
    setStamp((n) => n + 1);
    setLive(t("copiedLive"));
    track("copy_prompt", {
      prompt_id: promptId,
      kind,
      translated: Boolean(showTr && translation),
    });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStamp(0), 1_500);
    void fetch(`/api/prompts/${promptId}/copy`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ translated: Boolean(showTr && translation) }),
    }).catch(() => undefined);
  }

  return (
    <>
      {/* One row of actions, right above the prompt it acts on, so nothing needs a scroll to reach
          (phones already have the bottom tab bar, so the row is not pinned there). */}
      <div className="prompt-actions mt-1 flex flex-wrap items-center gap-2">
        <Button variant="son" onClick={copy}>
          <CopyIcon />
          {showTr && translation ? t("copyTranslation") : t("copy")}
        </Button>
        {primaryActions}
        <span className="min-w-0 flex-1 max-sm:hidden" aria-hidden />
        <LikeButton
          promptId={promptId}
          initialCount={likeCount}
          initialLiked={liked}
          signedIn={signedIn}
          variant="button"
        />
        {extraActions}
      </div>

      <div className="print-box mt-5 !px-0 !pt-0 !pb-0" data-label={t("print")}>
        <div className="border-rule text-ink-muted flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 pt-4 pb-2.5 font-mono text-xs">
          <span>{t("writtenIn", { lang: tl(lang) })}</span>
          <span aria-hidden>·</span>
          <span>{t("words", { n: words })}</span>
          {translation || canTranslate ? (
            <button
              type="button"
              aria-expanded={showTr}
              aria-controls="prompt-translation"
              aria-busy={translating || undefined}
              disabled={translating}
              onClick={() => void toggleTranslation()}
              className="text-ink ml-auto underline underline-offset-[3px]"
            >
              {translating
                ? t("translating")
                : showTr
                  ? t("hideTranslation")
                  : t("showTranslation", { lang: tl(trLang) })}
            </button>
          ) : null}
          {trFailed ? (
            <p role="alert" className="text-ink w-full">
              {t("translationFailed")}
            </p>
          ) : null}
        </div>
        <div className="relative">
          <div
            ref={scrollRef}
            id={bodyId}
            role="region"
            aria-label={t("promptBody")}
            tabIndex={overflowing && !expanded ? 0 : undefined}
            className={
              expanded
                ? "px-4 pt-3.5 pb-4"
                : "prompt-scroll max-h-[260px] overflow-y-auto overscroll-contain px-4 pt-3.5 pb-8 md:max-h-[340px]"
            }
          >
            <pre
              ref={printRef}
              lang={lang}
              className="font-mono text-[14px] leading-[1.7] whitespace-pre-wrap md:text-[15px]"
            >
              {text}
            </pre>
            {negativePrompt ? (
              <div className="border-rule mt-3 border-t border-dashed pt-3">
                <p className="text-ink-muted font-mono text-[11px] tracking-[0.14em]">
                  {t("negative")}
                </p>
                <pre
                  lang={lang}
                  className="mt-1 font-mono text-sm leading-relaxed whitespace-pre-wrap"
                >
                  {negativePrompt}
                </pre>
              </div>
            ) : null}
            {showTr && translation ? (
              <div id="prompt-translation" className="border-rule mt-3 border-t border-dashed pt-3">
                <pre
                  ref={translationRef}
                  lang={translation.lang}
                  className="text-ink-muted font-mono text-sm leading-relaxed whitespace-pre-wrap"
                >
                  {translation.text}
                </pre>
                <small className="text-ink-muted mt-1.5 block text-[12.5px]">
                  {t("translationNote")}
                </small>
              </div>
            ) : null}
          </div>
          {overflowing && !expanded ? (
            <div
              aria-hidden
              className="from-paper-raised/0 to-paper-raised pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-b"
            />
          ) : null}
        </div>
        {kind === "video" || overflowing || expanded ? (
          <div className="border-rule flex flex-wrap items-center gap-2 border-t border-dashed px-4 py-2.5 text-[13px]">
            {kind === "video" ? (
              <button
                type="button"
                aria-expanded={videoNote}
                aria-controls="video-note"
                onClick={() => {
                  if (!videoNote) track("open_in_video", { prompt_id: promptId });
                  setVideoNote(!videoNote);
                }}
                className="text-ink-muted hover:text-ink underline underline-offset-[3px]"
              >
                {t("openInVideo")}
              </button>
            ) : null}
            {overflowing || expanded ? (
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={bodyId}
                onClick={() => setExpanded((v) => !v)}
                className="ml-auto underline underline-offset-[3px]"
              >
                {expanded ? t("collapse") : t("showAll")}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      {videoNote ? <VideoSoon id="video-note" signedIn={signedIn} news={videoNews} /> : null}
      <div className="stamp-copied" data-state={stamp ? "on" : "off"} key={stamp} aria-hidden>
        <span>
          <small>MONTAKUN</small>
          {t("copied")}
        </span>
      </div>
      <p role="status" className={failed ? "text-ink mt-3 text-sm" : "sr-only"}>
        {live}
      </p>
    </>
  );
}
