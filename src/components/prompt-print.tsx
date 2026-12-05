"use client";

import { Button, CopyIcon } from "@montaku/ui";
import type { PromptLang } from "@montaku/core";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { LikeButton } from "./like-button";

interface Props {
  promptId: string;
  text: string;
  lang: PromptLang;
  translation?: { lang: PromptLang; text: string };
  likeCount: number;
  liked: boolean;
  signedIn: boolean;
  negativePrompt?: string;
  /** Save / Report, printed in the same row as Like. */
  extraActions?: React.ReactNode;
}

/**
 * The "PROMPT PRINT / BẢN IN" box with the original prompt, the optional machine translation,
 * and the three actions. Copying stamps "COPIED / ĐÃ CHÉP" instead of showing a toast.
 */
export function PromptPrint({
  promptId,
  text,
  lang,
  translation,
  likeCount,
  liked,
  signedIn,
  negativePrompt,
  extraActions,
}: Props) {
  const t = useTranslations("detail");
  const tl = useTranslations("lang");
  const [showTr, setShowTr] = useState(false);
  const [stamp, setStamp] = useState(0);
  const [live, setLive] = useState("");
  const [failed, setFailed] = useState(false);
  const printRef = useRef<HTMLPreElement>(null);
  const translationRef = useRef<HTMLPreElement>(null);
  const [videoNote, setVideoNote] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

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
      <div className="print-box my-6" data-label={t("print")}>
        <pre
          ref={printRef}
          lang={lang}
          className="font-mono text-[15px] leading-[1.65] whitespace-pre-wrap"
        >
          {text}
        </pre>
        <div className="text-ink-muted mt-3 flex flex-wrap justify-between gap-3 text-[13.5px]">
          <span>{t("writtenIn", { lang: tl(lang) })}</span>
          {translation ? (
            <button
              type="button"
              aria-expanded={showTr}
              aria-controls="prompt-translation"
              onClick={() => setShowTr((v) => !v)}
              className="text-ink underline underline-offset-[3px]"
            >
              {showTr ? t("hideTranslation") : t("showTranslation", { lang: tl(translation.lang) })}
            </button>
          ) : null}
        </div>
        {negativePrompt ? (
          <div className="border-rule mt-3 border-t border-dashed pt-3">
            <p className="text-ink-muted font-mono text-[11px] tracking-[0.14em]">
              {t("negative")}
            </p>
            <pre lang={lang} className="mt-1 font-mono text-sm leading-relaxed whitespace-pre-wrap">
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

      <div className="flex flex-wrap gap-2.5">
        <Button variant="son" onClick={copy}>
          <CopyIcon />
          {showTr && translation ? t("copyTranslation") : t("copy")}
        </Button>
        <Button
          variant="muc"
          aria-expanded={videoNote}
          aria-controls="video-note"
          onClick={() => setVideoNote((v) => !v)}
        >
          {t("openInVideo")}
        </Button>
        <LikeButton
          promptId={promptId}
          initialCount={likeCount}
          initialLiked={liked}
          signedIn={signedIn}
          variant="button"
        />
        {extraActions}
      </div>
      {videoNote ? (
        <p id="video-note" role="status" className="text-ink-muted mt-3 text-sm">
          {t("openInVideoSoon")}
        </p>
      ) : null}

      <div className="stamp-copied" data-state={stamp ? "on" : "off"} key={stamp} aria-hidden>
        <span>
          <small>MONTAKU</small>
          {t("copied")}
        </span>
      </div>
      <p role="status" className={failed ? "text-ink mt-3 text-sm" : "sr-only"}>
        {live}
      </p>
    </>
  );
}
