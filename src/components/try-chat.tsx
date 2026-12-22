"use client";

import { CloseIcon, CopyIcon, CreditIcon, cx } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import {
  prepareFile,
  TRY_CHAT_FILE_LIMITS,
  type FileProblem,
  type PreparedAttachment,
} from "@/lib/try-chat-media";

interface ChatInfo {
  id: string;
  messageLimit: number;
  messagesUsed: number;
  remaining: number;
  model: string;
}
interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  attachments: { kind: "image" | "video"; name: string; frames: number }[];
  imagePrompt?: string;
  imageUrl?: string;
}
interface TryChatState {
  available: boolean;
  cost: number;
  messageLimit: number;
  drawsImages: boolean;
  chat: ChatInfo | null;
  messages: ChatMessage[];
}

export interface TryChatPrompt {
  id: string;
  kind: "image" | "video" | "app" | "agent";
  title: string;
  model: string;
  promptText: string;
  author: string;
  cover?: string;
}

type Phase = "closed" | "loading" | "ready" | "starting" | "sending";

/**
 * "Try it" as a chat over the current page (concept A, chosen 2026-12-18): the author's prompt
 * on the left, a chat with Montakun's model on the right. 1 Credit opens a chat of N messages;
 * images and short videos can be attached (a video goes as a few frames).
 */
export function TryChat({
  prompt,
  signedIn,
  credit,
  variant = "panel",
}: {
  prompt: TryChatPrompt;
  signedIn: boolean;
  credit?: number;
  /** "button": a single button for the action row above the prompt (detail concept A). */
  variant?: "panel" | "button";
}) {
  const t = useTranslations("tryChat");
  const router = useRouter();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>("closed");
  const [state, setState] = useState<TryChatState | null>(null);
  const [text, setText] = useState(prompt.promptText);
  const [files, setFiles] = useState<PreparedAttachment[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [balance, setBalance] = useState(credit);

  const open = phase !== "closed";

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      opener.current = document.activeElement;
      d.showModal();
    } else if (!open && d.open) {
      d.close();
      (opener.current as HTMLElement | null)?.focus?.();
    }
  }, [open]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [state?.messages.length, phase]);

  function close() {
    setPhase("closed");
    // The header shows the same balance: fetch it again when this window spent or returned Credit.
    if (balance !== credit) router.refresh();
  }

  async function load() {
    if (!signedIn) return router.push("/sign-in");
    setPhase("loading");
    setError(null);
    try {
      const s = await api<TryChatState>(`/prompts/${prompt.id}/try-chat`);
      setState(s);
      if (s.chat && s.chat.remaining > 0 && s.messages.length) setText("");
      setPhase("ready");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return router.push("/sign-in");
      setError(t("errors.generic"));
      setPhase("ready");
    }
  }

  async function start() {
    setPhase("starting");
    setError(null);
    try {
      const r = await api<{ chat: ChatInfo; messages: ChatMessage[]; charged: boolean }>(
        `/prompts/${prompt.id}/try-chat`,
        { method: "POST" },
      );
      setState((s) => (s ? { ...s, chat: r.chat, messages: r.messages } : s));
      if (r.charged) setBalance((b) => (b == null ? b : b - (state?.cost ?? 1)));
      if (!r.messages.length) setText(prompt.promptText);
    } catch (e) {
      setError(errorText(e));
    }
    setPhase("ready");
  }

  function errorText(e: unknown): string {
    if (!(e instanceof ApiError)) return t("errors.generic");
    if (e.status === 402) return t("errors.noCredit");
    if (e.status === 429) return t("errors.busy");
    if (e.status === 503) return t("errors.unavailable");
    if (e.status === 413) return t("errors.tooLarge");
    if (e.code === "UNSAFE_MEDIA") return t("errors.unsafe");
    if (e.code === "CHAT_FULL") return t("errors.full");
    if (e.code === "UPSTREAM_FAILED")
      return (e.details as { refunded?: boolean } | undefined)?.refunded
        ? t("errors.failedRefunded")
        : t("errors.failed");
    return t("errors.generic");
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const chat = state?.chat;
    if (!chat || phase === "sending" || preparing) return;
    const body = text.trim();
    if (!body && !files.length) return;
    setPhase("sending");
    setError(null);
    try {
      const r = await api<{ chat: ChatInfo; messages: ChatMessage[]; imageFailed?: boolean }>(
        `/try-chats/${chat.id}/messages`,
        {
          body: {
            text: body,
            attachments: files.map(({ kind, name, frames }) => ({ kind, name, frames })),
          },
        },
      );
      setState((s) => (s ? { ...s, chat: r.chat, messages: [...s.messages, ...r.messages] } : s));
      setText("");
      setFiles([]);
      if (r.imageFailed) setError(t("errors.imageFailed"));
    } catch (err) {
      setError(errorText(err));
      // A refunded first message drops the chat: offer to open a new one.
      if (err instanceof ApiError && err.code === "UPSTREAM_FAILED" && !chat.messagesUsed) {
        setState((s) => (s ? { ...s, chat: null, messages: [] } : s));
        if ((err.details as { refunded?: boolean } | undefined)?.refunded)
          setBalance((b) => (b == null ? b : b + (state?.cost ?? 1)));
      }
      if (err instanceof ApiError && err.code === "CHAT_FULL")
        setState((s) => (s && s.chat ? { ...s, chat: { ...s.chat, remaining: 0 } } : s));
    }
    setPhase("ready");
  }

  async function pick(list: FileList | null) {
    if (!list?.length) return;
    setError(null);
    const room = TRY_CHAT_FILE_LIMITS.attachments - files.length;
    if (list.length > room)
      setError(t("errors.tooMany", { max: TRY_CHAT_FILE_LIMITS.attachments }));
    setPreparing(true);
    const added: PreparedAttachment[] = [];
    for (const file of Array.from(list).slice(0, Math.max(0, room))) {
      const r = await prepareFile(file);
      if (typeof r === "string") setError(problemText(r, file.name));
      else added.push(r);
    }
    setFiles((f) => [...f, ...added]);
    setPreparing(false);
    if (fileInput.current) fileInput.current.value = "";
  }

  function problemText(p: FileProblem, name: string) {
    const L = TRY_CHAT_FILE_LIMITS;
    if (p === "type") return t("files.type", { name });
    if (p === "imageSize") return t("files.imageSize", { name, mb: L.imageBytes / 1048576 });
    if (p === "videoSize") return t("files.videoSize", { name, mb: L.videoBytes / 1048576 });
    if (p === "videoLength") return t("files.videoLength", { name, s: L.videoSeconds });
    return t("files.unreadable", { name });
  }

  async function copy(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      // clipboard blocked: nothing to do
    }
  }

  const chat = state?.chat ?? null;
  const canType = Boolean(chat && chat.remaining > 0);
  const cost = state?.cost ?? 1;
  const limit = state?.messageLimit ?? 10;
  const kindHint = prompt.kind === "image" ? "image" : prompt.kind === "video" ? "video" : "text";

  const original = (
    <>
      <pre className="border-rule bg-paper-raised max-h-[200px] overflow-auto border p-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap">
        {prompt.promptText}
      </pre>
      <div className="mt-3 flex items-start gap-3 text-[13px]">
        {prompt.cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- small cover, already cached
          <img src={prompt.cover} alt={t("authorResult")} className="h-[120px] w-24 object-cover" />
        ) : null}
        <dl className="grid grid-cols-[auto_1fr] gap-x-2.5 leading-7">
          <dt className="text-ink-muted">{t("authorModel")}</dt>
          <dd className="font-mono">{prompt.model}</dd>
          <dt className="text-ink-muted">{t("author")}</dt>
          <dd>@{prompt.author}</dd>
        </dl>
      </div>
      <button
        type="button"
        className="btn btn-vien mt-3 px-3 text-sm"
        onClick={() => setText(prompt.promptText)}
        disabled={!canType}
      >
        {t("usePrompt")}
      </button>
    </>
  );

  return (
    <>
      {variant === "button" ? (
        <button
          type="button"
          onClick={load}
          title={t(`hint.${kindHint}`, { cost, limit })}
          className="btn btn-muc px-4 text-sm"
        >
          {t("button")}
        </button>
      ) : (
        <section className="mt-6 border border-dashed p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">{t("title")}</h2>
              <p className="mt-1 text-xs opacity-70">{t(`hint.${kindHint}`, { cost, limit })}</p>
            </div>
            <button type="button" onClick={load} className="btn btn-son px-4 text-sm">
              {t("open")}
            </button>
          </div>
        </section>
      )}

      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        className="phieu-dialog try-chat-dialog"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        {open ? (
          <div className="bg-paper-raised flex h-full min-h-0 flex-col">
            <header className="border-rule flex items-center gap-3 border-b px-4 py-3 md:px-5">
              <div className="min-w-0 flex-1">
                <p className="text-ink-muted text-[13px]">{t("title")}</p>
                <h2
                  id={`${id}-title`}
                  className="font-display truncate text-lg font-extrabold md:text-[22px]"
                >
                  {prompt.title}
                </h2>
              </div>
              {chat ? (
                <span className="border-rule hidden border px-2.5 py-1.5 font-mono text-[13px] md:inline">
                  {chat.model.split("/").pop()}
                </span>
              ) : null}
              {balance != null ? (
                <span className="border-tem text-tem inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-sm font-semibold">
                  <CreditIcon size={14} mono />
                  {t("balance", { n: balance })}
                </span>
              ) : null}
              <button
                type="button"
                onClick={close}
                aria-label={t("close")}
                className="btn btn-vien min-h-11 px-3"
              >
                <CloseIcon />
              </button>
            </header>

            <div className="flex min-h-0 flex-1">
              <aside className="border-rule bg-paper hidden w-[340px] shrink-0 flex-col gap-3 overflow-auto border-r p-5 md:flex">
                <h3 className="text-[13px] font-semibold">{t("original")}</h3>
                {original}
                <p className="text-ink-muted mt-1 text-[13px] leading-relaxed">{t("differs")}</p>
                <div className="border-rule text-ink-muted mt-auto border-t border-dashed pt-3 text-[13px]">
                  <p>{t("price", { cost, limit })}</p>
                  {chat ? <p>{t("left", { n: chat.remaining })}</p> : null}
                </div>
              </aside>

              <div className="flex min-w-0 flex-1 flex-col">
                <details className="border-rule bg-paper border-b px-4 py-2.5 text-[13px] md:hidden">
                  <summary className="cursor-pointer font-semibold">{t("original")}</summary>
                  <div className="mt-2">{original}</div>
                </details>

                <div
                  ref={scroller}
                  className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto px-4 py-5 md:px-8"
                  aria-live="polite"
                >
                  {phase === "loading" ? (
                    <p className="text-ink-muted text-sm">{t("loading")}</p>
                  ) : null}
                  {state && !chat ? (
                    <div className="m-auto max-w-[420px] text-center">
                      <p className="text-[15px] leading-relaxed">
                        {state.available ? t("intro", { cost, limit }) : t("errors.unavailable")}
                      </p>
                      {state.available ? (
                        <button
                          type="button"
                          className="btn btn-son mt-4 px-5"
                          onClick={start}
                          disabled={phase === "starting"}
                          aria-busy={phase === "starting" || undefined}
                        >
                          {phase === "starting" ? t("starting") : t("start", { cost })}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                  {chat && !state?.messages.length && phase !== "sending" ? (
                    <p className="text-ink-muted m-auto max-w-[360px] text-center text-sm">
                      {t("empty")}
                    </p>
                  ) : null}
                  {state?.messages.map((m) =>
                    m.role === "user" ? (
                      <div
                        key={m.id}
                        className="flex max-w-[560px] flex-col items-end gap-1.5 self-end"
                      >
                        {m.attachments.length ? (
                          <p className="text-ink-muted text-xs">
                            {m.attachments
                              .map((a) =>
                                a.kind === "video"
                                  ? t("sentVideo", { name: a.name, n: a.frames })
                                  : a.name,
                              )
                              .join(" · ")}
                          </p>
                        ) : null}
                        {m.text ? (
                          <p className="bg-ink text-paper px-3.5 py-3 text-[15px] leading-normal whitespace-pre-wrap">
                            {m.text}
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      <div key={m.id} className="flex max-w-[600px] flex-col gap-2.5">
                        <span className="text-ink-muted text-xs">Montakun</span>
                        {m.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element -- inline data URL
                          <img
                            src={m.imageUrl}
                            alt={m.imagePrompt ?? t("resultAlt")}
                            className="max-h-[360px] w-auto max-w-full self-start object-contain"
                          />
                        ) : m.imagePrompt ? (
                          <p className="text-ink-muted text-xs">{t("imageGone")}</p>
                        ) : null}
                        <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{m.text}</p>
                        {m.imagePrompt || m.imageUrl ? (
                          <div className="flex flex-wrap gap-2">
                            {m.imageUrl ? (
                              <a
                                href={m.imageUrl}
                                download={`montakun-try-${m.id.slice(0, 8)}.jpg`}
                                className="btn btn-vien min-h-9 px-3 text-[13px]"
                              >
                                {t("download")}
                              </a>
                            ) : null}
                            {m.imagePrompt ? (
                              <button
                                type="button"
                                className="btn btn-vien min-h-9 px-3 text-[13px]"
                                onClick={() => copy(m.imagePrompt!, m.id)}
                              >
                                <CopyIcon size={14} />
                                {copied === m.id ? t("copied") : t("copyPrompt")}
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    ),
                  )}
                  {phase === "sending" ? (
                    <p className="text-ink-muted text-sm">
                      {state?.drawsImages ? t("drawing") : t("thinking")}
                    </p>
                  ) : null}
                  {chat && chat.remaining === 0 ? (
                    <div className="border-rule border border-dashed p-3 text-sm">
                      <p>{t("errors.full")}</p>
                      <button
                        type="button"
                        className="btn btn-son mt-2 px-4 text-sm"
                        onClick={start}
                        disabled={phase === "starting"}
                      >
                        {t("startNew", { cost })}
                      </button>
                    </div>
                  ) : null}
                </div>

                {error ? (
                  <p role="alert" className="px-4 pb-2 text-sm text-red-700 md:px-8">
                    {error}
                  </p>
                ) : null}

                <form
                  onSubmit={send}
                  className="border-rule flex flex-col gap-2 border-t px-3 pt-3 pb-4 md:px-5"
                >
                  {files.length ? (
                    <ul className="flex flex-wrap gap-2">
                      {files.map((f, i) => (
                        <li
                          key={`${f.name}-${i}`}
                          className="border-rule relative flex items-center gap-2 border p-1 pr-2 text-xs"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
                          <img src={f.thumb} alt="" className="h-10 w-10 object-cover" />
                          <span className="max-w-[140px] truncate">
                            {f.kind === "video"
                              ? t("videoChip", { name: f.name, n: f.frames.length })
                              : f.name}
                          </span>
                          <button
                            type="button"
                            className="min-h-8 min-w-8"
                            aria-label={t("remove", { name: f.name })}
                            onClick={() => setFiles((all) => all.filter((_, j) => j !== i))}
                          >
                            <CloseIcon size={14} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <label htmlFor={`${id}-msg`} className="sr-only">
                    {t("message")}
                  </label>
                  <div
                    className={cx(
                      "bg-paper-raised flex items-end gap-2 border-[1.5px] p-1.5",
                      canType ? "border-ink" : "border-rule",
                    )}
                  >
                    <input
                      ref={fileInput}
                      type="file"
                      className="sr-only"
                      id={`${id}-file`}
                      multiple
                      accept={[
                        ...TRY_CHAT_FILE_LIMITS.imageTypes,
                        ...TRY_CHAT_FILE_LIMITS.videoTypes,
                      ].join(",")}
                      onChange={(e) => pick(e.target.files)}
                      disabled={!canType || files.length >= TRY_CHAT_FILE_LIMITS.attachments}
                    />
                    <button
                      type="button"
                      className="bg-paper-deep flex h-11 w-11 shrink-0 items-center justify-center disabled:opacity-50"
                      aria-label={t("attach")}
                      onClick={() => fileInput.current?.click()}
                      disabled={
                        !canType || preparing || files.length >= TRY_CHAT_FILE_LIMITS.attachments
                      }
                    >
                      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                        <path
                          d="M13.5 6.5l-6 6a1.8 1.8 0 002.5 2.5l6.5-6.5a3.5 3.5 0 00-5-5L5 10a5 5 0 007 7l5-5"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          fill="none"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                    <textarea
                      id={`${id}-msg`}
                      rows={2}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          e.currentTarget.form?.requestSubmit();
                        }
                      }}
                      placeholder={t("placeholder")}
                      disabled={!canType}
                      maxLength={4000}
                      className="min-h-11 flex-1 resize-none bg-transparent px-1 py-2.5 text-[15px] leading-normal outline-none"
                    />
                    <button
                      type="submit"
                      className="btn btn-son min-h-11 px-4"
                      disabled={
                        !canType ||
                        phase === "sending" ||
                        preparing ||
                        (!text.trim() && !files.length)
                      }
                      aria-busy={phase === "sending" || undefined}
                    >
                      {t("send")}
                    </button>
                  </div>
                  <p className="text-ink-muted flex flex-wrap justify-between gap-x-4 text-xs">
                    <span>
                      {preparing
                        ? t("preparing")
                        : t("limits", {
                            imageMb: TRY_CHAT_FILE_LIMITS.imageBytes / 1048576,
                            videoS: TRY_CHAT_FILE_LIMITS.videoSeconds,
                            videoMb: TRY_CHAT_FILE_LIMITS.videoBytes / 1048576,
                            files: TRY_CHAT_FILE_LIMITS.attachments,
                          })}
                    </span>
                    <span>{chat ? t("left", { n: chat.remaining }) : t("safety")}</span>
                  </p>
                </form>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
