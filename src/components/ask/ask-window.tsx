"use client";

import { ArrowIcon, CloseIcon, CreditIcon, cx } from "@montakun/ui";
import { useLocale, useTranslations } from "next-intl";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import type { AskResult, AskUsage, Card, Skill } from "@/server/api-types";
import { useMediaQuery } from "@/lib/use-media-query";
import { Moc } from "./moc";

/**
 * The assistant's chat window (approved 2026-12-20). From 768px up a 400px window in the corner
 * that leaves the page usable; on phones a sheet over the page that stays above the keyboard.
 * The answer cites the prompts [P1] and skills [S1] listed under it. 10 free answers a day;
 * after that a card asks before 1 Credit is used, with "Don't ask again today" remembered in
 * this browser until midnight (Vietnam). Every question stands alone, except that a description
 * too vague to choose from gets one question back first: free, answered with a tap, in words or
 * skipped, and never followed by another one.
 */

const REMEMBER_KEY = "montakun.ask.payWithoutAsking";
/** Vietnam calendar day, the same day the backend counts free answers in. */
const vnDay = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
const remembered = () => {
  try {
    return localStorage.getItem(REMEMBER_KEY) === vnDay();
  } catch {
    return false;
  }
};

/** The question back and what was said to it ("" = skipped). */
interface Clarified {
  asked: string;
  reply: string;
}

interface Limit {
  freeDaily: number;
  cost: number;
  available: number;
}

export function AskWindow({
  open,
  onClose,
  onTour,
  signedIn,
}: {
  open: boolean;
  onClose: () => void;
  /** Starts the guided tour of the site. */
  onTour: () => void;
  signedIn: boolean;
}) {
  const t = useTranslations("ask");
  const locale = useLocale();
  const id = useId();
  const phone = useMediaQuery("(max-width: 767px)");
  const dialog = useRef<HTMLDialogElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [clarified, setClarified] = useState<Clarified | null>(null);
  /** Said yes to Credit for this question: its reply does not ask again. */
  const [paying, setPaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AskResult | null>(null);
  const [usage, setUsage] = useState<AskUsage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState<Limit | null>(null);
  const [remember, setRemember] = useState(false);

  useEffect(() => {
    if (!open || !signedIn || usage) return;
    api<AskUsage>("/ask/usage")
      .then(setUsage)
      .catch(() => {});
  }, [open, signedIn, usage]);

  // Beside the page on larger screens, modal (page inert, Esc handled by the browser) on phones.
  useEffect(() => {
    const d = dialog.current;
    if (!d || !open) return;
    if (phone) d.showModal();
    else {
      d.show();
      box.current?.focus({ preventScroll: true });
    }
    return () => d.close();
  }, [open, phone]);

  // Not modal: Esc is ours, unless a dialog on top of the window takes it.
  useEffect(() => {
    if (!open || phone) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || document.querySelector("dialog:modal"))
        return;
      onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, phone, onClose]);

  // The on-screen keyboard covers the page instead of resizing it: lift the sheet above it.
  useEffect(() => {
    const d = dialog.current;
    const view = window.visualViewport;
    if (!d || !view || !open || !phone) return;
    const fit = () => {
      const covered = Math.max(0, window.innerHeight - view.height - view.offsetTop);
      const typing = covered > 120 && view.scale === 1;
      d.style.setProperty("--ask-keyboard", typing ? `${Math.round(covered)}px` : "0px");
      d.style.setProperty("--ask-view-top", typing ? `${Math.round(view.offsetTop)}px` : "0px");
      d.classList.toggle("is-typing", typing);
    };
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, [open, phone]);

  const clarify = result?.clarify ?? null;
  // A reply may be one letter or digit; a description needs a few.
  const canSend = !busy && question.trim().length >= (clarify ? 1 : 3);

  async function send(q: string, useCredit = false, reply: Clarified | null = null) {
    const text = q.trim();
    if (text.length < 3 || busy) return;
    setBusy(true);
    setError(null);
    setLimit(null);
    setResult(null);
    setAsked(text);
    setClarified(reply);
    setPaying(useCredit);
    setQuestion("");
    try {
      const r = await api<AskResult>("/ask", {
        body: {
          question: text,
          lang: locale === "vi" ? "vi" : "en",
          useCredit,
          canClarify: true,
          ...(reply ? { clarified: reply } : {}),
        },
      });
      setResult(r);
      if (r.clarify && !phone) box.current?.focus({ preventScroll: true });
      setUsage(r.usage);
    } catch (e) {
      if (e instanceof ApiError && e.code === "ASK_LIMIT") {
        const d = (e.details ?? {}) as Partial<Limit>;
        const l = { freeDaily: d.freeDaily ?? 10, cost: d.cost ?? 1, available: d.available ?? 0 };
        if (remembered() && l.available >= l.cost) {
          setBusy(false);
          return send(text, true, reply);
        }
        setLimit(l);
      } else if (e instanceof ApiError && e.code === "INSUFFICIENT_CREDIT") setError(t("noCredit"));
      else setError(t("error"));
    } finally {
      setBusy(false);
    }
  }

  /** Answers the question back; an empty reply goes straight to the suggestions. */
  function replyTo(text: string) {
    if (clarify) void send(asked, paying, { asked: clarify.question, reply: text.trim() });
  }

  function submit() {
    if (!canSend) return;
    if (clarify) replyTo(question);
    else void send(question);
  }

  function confirmPay() {
    if (remember)
      try {
        localStorage.setItem(REMEMBER_KEY, vnDay());
      } catch {
        // private mode: ask again next time
      }
    setLimit(null);
    void send(asked, true, clarified);
  }

  const notice = result
    ? result.mode === "search"
      ? result.reason === "guest"
        ? t("guest")
        : result.reason === "busy"
          ? t("busy")
          : result.reason === "model_failed"
            ? `${t("modelFailed")}${result.refunded ? ` ${t("refunded")}` : ""}`
            : result.reason === "nothing_found"
              ? t("noResults")
              : null
      : result.cached
        ? t("cached")
        : result.charged
          ? t("charged", { count: result.charged })
          : null
    : null;

  function startOver() {
    setResult(null);
    setLimit(null);
    setError(null);
    setAsked("");
    setClarified(null);
    box.current?.focus();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      className="ask-window"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // On phones a tap on the backdrop lands on the <dialog> itself.
        if (phone && e.target === e.currentTarget) onClose();
      }}
    >
      <Moc pose={busy ? "think" : "sit"} className="ask-window-moc" />
      <div className="flex h-full flex-col overflow-hidden">
        <header className="border-rule flex items-center justify-between gap-3 border-b py-3 pr-3 pl-5">
          <div className="min-w-0">
            <h2
              id={`${id}-title`}
              className="font-display text-xl leading-tight font-extrabold tracking-tight"
            >
              {t("name")}
            </h2>
            <p className="text-ink-muted font-mono text-xs" aria-live="polite">
              {usage?.signedIn
                ? t("free", { left: usage.remainingFree, total: usage.freeDaily })
                : t("label")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("close")}
            className="btn btn-vien bg-paper-raised w-11 px-0"
          >
            <CloseIcon />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">
          {asked ? (
            <>
              <Said>{asked}</Said>
              {clarified ? (
                <>
                  <p className="mb-4 text-[15px] leading-relaxed">{clarified.asked}</p>
                  <Said>{clarified.reply || t("clarifySkip")}</Said>
                </>
              ) : null}
            </>
          ) : (
            <>
              <p className="font-display text-[26px] leading-tight font-extrabold tracking-tight">
                {t("title")}
              </p>
              <p className="text-ink-muted mt-2 text-[15px]">{t("intro")}</p>
              <p className="mt-4 text-sm font-semibold">{t("examples")}</p>
              <ul className="mt-2 flex flex-col gap-2">
                {(["example1", "example2", "example3"] as const).map((k) => (
                  <li key={k}>
                    <button
                      type="button"
                      className="border-rule hover:border-ink min-h-11 w-full border border-dashed px-3 py-2 text-left text-sm"
                      onClick={() => void send(t(k))}
                    >
                      {t(k)}
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="mt-4 min-h-11 text-sm underline underline-offset-4"
                onClick={onTour}
              >
                {t("tour")}
              </button>
            </>
          )}

          {error ? (
            <p role="alert" className="text-sm font-medium">
              {error}
            </p>
          ) : null}

          {busy ? (
            <div role="status">
              <p className="text-ink-muted text-[15px]">{t("sending")}</p>
              <div className="mt-4 space-y-3" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="bg-paper-deep h-14 animate-pulse motion-reduce:animate-none"
                  />
                ))}
              </div>
            </div>
          ) : null}

          {limit && !busy ? (
            <section
              aria-labelledby={`${id}-pay`}
              className="border-ink bg-paper-raised border-[1.5px] p-[18px]"
            >
              <h3
                id={`${id}-pay`}
                className="font-display text-[19px] leading-snug font-extrabold tracking-tight"
              >
                {t("confirmTitle")}
              </h3>
              <p className="mt-2 text-[15px]">
                {t("confirmBody", { cost: limit.cost, available: limit.available })}
              </p>
              {limit.available < limit.cost ? (
                <p className="mt-3 text-sm font-medium">{t("noCredit")}</p>
              ) : (
                <label className="mt-3 flex min-h-8 items-center gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-5 w-5"
                  />
                  {t("confirmRemember")}
                </label>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {limit.available >= limit.cost ? (
                  <button type="button" className="btn btn-son px-4 text-sm" onClick={confirmPay}>
                    <CreditIcon mono />
                    {t("confirmYes", { cost: limit.cost })}
                  </button>
                ) : null}
                <button type="button" className="btn btn-vien px-4 text-sm" onClick={startOver}>
                  {t("confirmNo")}
                </button>
              </div>
              <p className="text-ink-muted mt-3 text-sm">{t("resets")}</p>
            </section>
          ) : null}

          {result && !busy ? (
            <section aria-live="polite">
              {clarify ? (
                <>
                  <p className="text-[15px] leading-relaxed">{clarify.question}</p>
                  <ul className="mt-3 flex flex-col gap-2">
                    {clarify.options.map((o) => (
                      <li key={o}>
                        <button
                          type="button"
                          className="border-rule hover:border-ink min-h-11 w-full border border-dashed px-3 py-2 text-left text-sm"
                          onClick={() => replyTo(o)}
                        >
                          {o}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <p className="text-ink-muted mt-3 text-sm">{t("clarifyFree")}</p>
                  <button
                    type="button"
                    className="mt-2 mr-5 min-h-11 text-sm underline underline-offset-4"
                    onClick={() => replyTo("")}
                  >
                    {t("clarifySkip")}
                  </button>
                </>
              ) : null}
              {result.answer ? (
                <p className="text-[15px] leading-relaxed whitespace-pre-line">
                  <Cited text={result.answer} prompts={result.prompts} skills={result.skills} />
                </p>
              ) : null}
              {notice ? (
                <p className={cx("text-ink-muted text-sm", result.answer && "mt-3")}>
                  {notice}{" "}
                  {result.reason === "guest" ? (
                    <Link
                      href="/sign-in"
                      onClick={onClose}
                      className="text-ink underline underline-offset-4"
                    >
                      {t("signIn")}
                    </Link>
                  ) : null}
                </p>
              ) : null}
              {result.prompts.length ? (
                <>
                  <h3 className="mt-5 mb-2 text-sm font-semibold">{t("prompts")}</h3>
                  <ol className="border-ink border-t">
                    {result.prompts.map((p, i) => (
                      <PromptRow key={p.id} n={i + 1} p={p} onOpen={onClose} />
                    ))}
                  </ol>
                </>
              ) : null}
              {result.skills.length ? (
                <>
                  <h3 className="mt-5 mb-2 text-sm font-semibold">{t("skills")}</h3>
                  <ol className="border-ink border-t">
                    {result.skills.map((s, i) => (
                      <SkillRow key={s.id} n={i + 1} s={s} onOpen={onClose} />
                    ))}
                  </ol>
                </>
              ) : null}
            </section>
          ) : null}

          {(result || error) && !busy ? (
            <button
              type="button"
              className="mt-4 min-h-11 text-sm underline underline-offset-4"
              onClick={startOver}
            >
              {t("newQuestion")}
            </button>
          ) : null}
        </div>

        <form
          className="border-ink bg-paper-raised flex items-end gap-2 border-t p-3"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label htmlFor={`${id}-q`} className="sr-only">
            {clarify ? t("clarifyReply") : t("title")}
          </label>
          {/* 16px: iOS zooms into smaller fields. Grows with the text up to about five lines. */}
          <textarea
            id={`${id}-q`}
            ref={box}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            rows={1}
            maxLength={clarify ? 300 : 600}
            enterKeyHint="send"
            placeholder={clarify ? t("clarifyReply") : t("placeholder")}
            className="border-rule bg-paper-raised placeholder:text-ink-muted field-sizing-content max-h-36 min-h-12 min-w-0 flex-1 resize-none border px-3 py-[11px] text-base leading-6"
          />
          <button
            type="submit"
            disabled={!canSend}
            aria-label={t("send")}
            className="btn btn-son h-12 w-12 shrink-0 px-0"
          >
            <ArrowIcon />
          </button>
        </form>
      </div>
    </dialog>
  );
}

/** What the person said, on the right like in any chat. */
function Said({ children }: { children: string }) {
  return (
    <p className="bg-ink text-paper mb-4 ml-auto w-fit max-w-[80%] px-3.5 py-2.5 text-[15px] break-words">
      {children}
    </p>
  );
}

/** The answer with [P1] / [S2] turned into links to the rows below. */
function Cited({ text, prompts, skills }: { text: string; prompts: Card[]; skills: Skill[] }) {
  const parts = text.split(/(\[[PS]\d+\])/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = /^\[([PS])(\d+)\]$/.exec(part);
        if (!m) return <Fragment key={i}>{part}</Fragment>;
        const n = Number(m[2]);
        const item = m[1] === "P" ? prompts[n - 1] : skills[n - 1];
        if (!item) return null;
        const href = m[1] === "P" ? `/p/${(item as Card).slug}` : `/skills/${(item as Skill).slug}`;
        const name = m[1] === "P" ? (item as Card).title : (item as Skill).name;
        return (
          <Link
            key={i}
            href={href}
            title={name}
            className="border-ink bg-paper-raised mx-0.5 inline-block border px-1 font-mono text-[12px] leading-5 no-underline hover:bg-[var(--color-paper-deep)]"
          >
            {m[1]}
            {n}
          </Link>
        );
      })}
    </>
  );
}

function PromptRow({ n, p, onOpen }: { n: number; p: Card; onOpen: () => void }) {
  const thumb = p.media.poster ?? (p.media.kind === "video" ? undefined : p.media.src);
  return (
    <li className="border-rule border-b">
      <Link
        href={`/p/${p.slug}`}
        onClick={onOpen}
        className="grid grid-cols-[28px_56px_minmax(0,1fr)] items-center gap-3 py-3 no-underline hover:bg-[var(--color-paper-deep)]"
      >
        <span className="text-ink-muted font-mono text-xs">P{n}</span>
        <span
          className={cx(
            "bg-paper-deep block h-14 w-14 overflow-hidden",
            !thumb && "grid place-items-center",
          )}
        >
          {thumb ? (
            // Small thumbnail from the result; next/image is not needed at this size.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumb} alt="" className="h-full w-full object-cover" loading="lazy" />
          ) : (
            <span className="text-ink-muted font-mono text-[10px] uppercase">{p.kind}</span>
          )}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">{p.title}</span>
          <span className="text-ink-muted block truncate font-mono text-xs">
            {p.kind} · {p.model} · {p.author.displayName}
          </span>
        </span>
      </Link>
    </li>
  );
}

function SkillRow({ n, s, onOpen }: { n: number; s: Skill; onOpen: () => void }) {
  const t = useTranslations("ask");
  return (
    <li className="border-rule border-b">
      <Link
        href={`/skills/${s.slug}`}
        onClick={onOpen}
        className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 py-3 no-underline hover:bg-[var(--color-paper-deep)]"
      >
        <span className="text-ink-muted pt-0.5 font-mono text-xs">S{n}</span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">{s.name}</span>
          <span className="text-ink-muted block truncate font-mono text-xs">
            {[
              s.author?.name ?? s.createdBy?.displayName,
              s.source?.stars != null ? `★ ${s.source.stars}` : null,
              t("usedBy", { count: s.promptCount }),
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
      </Link>
    </li>
  );
}
