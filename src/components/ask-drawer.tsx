"use client";

import { AskIcon, CloseIcon, CreditIcon, cx } from "@montaku/ui";
import { useLocale, useTranslations } from "next-intl";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import type { AskResult, AskUsage, Card, Skill } from "@/server/api-types";
import { Dialog } from "./dialog";

/**
 * "Ask the assistant" (concept A, 2026-12-20): a drawer from the right edge (full screen on
 * phones). The person describes what they want to make; the answer cites the prompts [P1] and
 * skills [S1] listed under it. 10 free answers a day; after that a dialog asks before 1 Credit
 * is used, with "Don't ask again today" remembered in this browser until midnight (Vietnam).
 */

const REMEMBER_KEY = "montaku.ask.payWithoutAsking";
/** Vietnam calendar day, the same day the backend counts free answers in. */
const vnDay = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
const remembered = () => {
  try {
    return localStorage.getItem(REMEMBER_KEY) === vnDay();
  } catch {
    return false;
  }
};

interface Limit {
  freeDaily: number;
  cost: number;
  available: number;
}

export function AskButton({ signedIn }: { signedIn: boolean }) {
  const t = useTranslations("ask");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hover:bg-paper-deep border-ink inline-flex h-10 items-center gap-1.5 border px-2.5 text-sm font-medium whitespace-nowrap max-sm:w-9 max-sm:justify-center max-sm:border-0 max-sm:px-0"
        aria-haspopup="dialog"
        aria-label={t("buttonLong")}
      >
        <AskIcon />
        <span className="hidden xl:inline">{t("buttonLong")}</span>
        <span className="hidden sm:inline xl:hidden">{t("button")}</span>
      </button>
      <AskDrawer open={open} onClose={() => setOpen(false)} signedIn={signedIn} />
    </>
  );
}

export function AskDrawer({
  open,
  onClose,
  signedIn,
}: {
  open: boolean;
  onClose: () => void;
  signedIn: boolean;
}) {
  const t = useTranslations("ask");
  const locale = useLocale();
  const id = useId();
  const box = useRef<HTMLTextAreaElement>(null);
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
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

  useEffect(() => {
    if (open) setTimeout(() => box.current?.focus(), 50);
  }, [open]);

  async function send(q: string, useCredit = false) {
    const text = q.trim();
    if (text.length < 3 || busy) return;
    setBusy(true);
    setError(null);
    setAsked(text);
    try {
      const r = await api<AskResult>("/ask", {
        body: { question: text, lang: locale === "vi" ? "vi" : "en", useCredit },
      });
      setResult(r);
      setUsage(r.usage);
    } catch (e) {
      if (e instanceof ApiError && e.code === "ASK_LIMIT") {
        const d = (e.details ?? {}) as Partial<Limit>;
        const l = { freeDaily: d.freeDaily ?? 10, cost: d.cost ?? 1, available: d.available ?? 0 };
        if (remembered() && l.available >= l.cost) {
          setBusy(false);
          return send(text, true);
        }
        setLimit(l);
      } else if (e instanceof ApiError && e.code === "INSUFFICIENT_CREDIT") setError(t("noCredit"));
      else setError(t("error"));
    } finally {
      setBusy(false);
    }
  }

  function confirmPay() {
    if (remember)
      try {
        localStorage.setItem(REMEMBER_KEY, vnDay());
      } catch {
        // private mode: ask again next time
      }
    setLimit(null);
    void send(asked, true);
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

  return (
    <>
      <dialog
        aria-labelledby={`${id}-title`}
        className="phieu-dialog ask-drawer"
        ref={(d) => {
          if (!d) return;
          if (open && !d.open) d.showModal();
          else if (!open && d.open) d.close();
        }}
        onCancel={(e) => {
          e.preventDefault();
          onClose();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="flex h-full flex-col">
          <header className="border-rule flex items-center gap-3 border-b px-5 py-3">
            <span className="text-ink-muted font-mono text-xs tracking-[0.12em] uppercase">
              {t("label")}
            </span>
            {usage?.signedIn ? (
              <span className="text-ink-muted ml-auto font-mono text-xs" aria-live="polite">
                {t("free", { left: usage.remainingFree })}
              </span>
            ) : (
              <span className="ml-auto" />
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t("close")}
              className="btn btn-vien min-h-10 px-2.5"
            >
              <CloseIcon />
            </button>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-6">
            <h2
              id={`${id}-title`}
              className="font-display text-[26px] font-extrabold tracking-tight"
            >
              {t("title")}
            </h2>
            <p className="text-ink-muted mt-1 text-sm">{t("intro")}</p>

            <form
              className="mt-4"
              onSubmit={(e) => {
                e.preventDefault();
                void send(question);
              }}
            >
              <label htmlFor={`${id}-q`} className="sr-only">
                {t("title")}
              </label>
              <textarea
                id={`${id}-q`}
                ref={box}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void send(question);
                  }
                }}
                rows={3}
                maxLength={600}
                placeholder={t("placeholder")}
                className="border-ink bg-paper-raised placeholder:text-ink-muted w-full resize-none border p-3 text-[15px] outline-none focus-visible:ring-2"
              />
              <div className="mt-2 flex items-center justify-end gap-2">
                <button
                  type="submit"
                  disabled={busy || question.trim().length < 3}
                  className="btn btn-son px-4 text-sm"
                >
                  {busy ? t("sending") : t("send")}
                </button>
              </div>
            </form>

            {!result && !busy ? (
              <div className="mt-5">
                <p className="text-ink-muted mb-2 font-mono text-xs tracking-[0.1em] uppercase">
                  {t("examples")}
                </p>
                <ul className="flex flex-col gap-2">
                  {(["example1", "example2", "example3"] as const).map((k) => (
                    <li key={k}>
                      <button
                        type="button"
                        className="border-rule hover:border-ink w-full border border-dashed px-3 py-2 text-left text-sm"
                        onClick={() => {
                          setQuestion(t(k));
                          void send(t(k));
                        }}
                      >
                        {t(k)}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {error ? (
              <p role="alert" className="text-son mt-4 text-sm">
                {error}
              </p>
            ) : null}

            {busy ? (
              <div className="mt-6 space-y-3" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="bg-paper-deep h-14 animate-pulse" />
                ))}
              </div>
            ) : null}

            {result && !busy ? (
              <section className="mt-6" aria-live="polite">
                <p className="border-ink border-l-2 pl-3 text-sm font-medium">{asked}</p>
                {result.answer ? (
                  <p className="mt-4 text-[15px] leading-relaxed whitespace-pre-line">
                    <Cited text={result.answer} prompts={result.prompts} skills={result.skills} />
                  </p>
                ) : null}
                {notice ? (
                  <p className="text-ink-muted mt-3 text-sm">
                    {notice}{" "}
                    {result.reason === "guest" ? (
                      <Link href="/sign-in" className="text-ink underline underline-offset-4">
                        {t("signIn")}
                      </Link>
                    ) : null}
                  </p>
                ) : null}
                {result.prompts.length ? (
                  <>
                    <h3 className="mt-6 mb-2 text-sm font-semibold">{t("prompts")}</h3>
                    <ol className="border-ink border-t">
                      {result.prompts.map((p, i) => (
                        <PromptRow key={p.id} n={i + 1} p={p} onOpen={onClose} />
                      ))}
                    </ol>
                  </>
                ) : null}
                {result.skills.length ? (
                  <>
                    <h3 className="mt-6 mb-2 text-sm font-semibold">{t("skills")}</h3>
                    <ol className="border-ink border-t">
                      {result.skills.map((s, i) => (
                        <SkillRow key={s.id} n={i + 1} s={s} onOpen={onClose} />
                      ))}
                    </ol>
                  </>
                ) : null}
                <button
                  type="button"
                  className="mt-6 text-sm underline underline-offset-4"
                  onClick={() => {
                    setResult(null);
                    setQuestion("");
                    box.current?.focus();
                  }}
                >
                  {t("newQuestion")}
                </button>
              </section>
            ) : null}
          </div>
        </div>
      </dialog>

      <Dialog
        open={Boolean(limit)}
        onClose={() => setLimit(null)}
        labelledBy={`${id}-pay`}
        closeLabel={t("confirmNo")}
        small
      >
        {limit ? (
          <div>
            <h2
              id={`${id}-pay`}
              className="font-display pr-10 text-[22px] font-extrabold tracking-tight"
            >
              {t("confirmTitle")}
            </h2>
            <p className="mt-3 text-[15px]">
              {t("confirmBody", {
                free: limit.freeDaily,
                cost: limit.cost,
                available: limit.available,
              })}
            </p>
            {limit.available < limit.cost ? (
              <p className="text-son mt-3 text-sm">{t("noCredit")}</p>
            ) : (
              <label className="mt-4 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4"
                />
                {t("confirmRemember")}
              </label>
            )}
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="btn btn-vien px-4 text-sm"
                onClick={() => setLimit(null)}
              >
                {t("confirmNo")}
              </button>
              {limit.available >= limit.cost ? (
                <button type="button" className="btn btn-son px-4 text-sm" onClick={confirmPay}>
                  <CreditIcon mono />
                  {t("confirmYes", { cost: limit.cost })}
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </Dialog>
    </>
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
            {s.author?.name ?? s.createdBy.displayName}
            {s.source?.stars != null ? ` · ★ ${s.source.stars}` : ""} ·{" "}
            {t("usedBy", { count: s.promptCount })}
          </span>
        </span>
      </Link>
    </li>
  );
}
