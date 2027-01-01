"use client";

import { LIMITS } from "@montakun/core";
import { Avatar, Button, TrashIcon } from "@montakun/ui";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";
import { Link } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import type { Comment, Page } from "@/server/api-types";
import { ReportButton } from "./report-dialog";

/** Flat comments, oldest first (BA decision 3). Post and delete your own. */
export function Comments({ promptId, signedIn }: { promptId: string; signedIn: boolean }) {
  const t = useTranslations("comments");
  const format = useFormatter();
  const id = useId();
  const [items, setItems] = useState<Comment[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [load, setLoad] = useState<"loading" | "idle" | "error">("loading");
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");

  async function fetchPage(after: string | null) {
    setLoad("loading");
    try {
      const page = await api<Page<Comment>>(
        `/prompts/${promptId}/comments${after ? `?cursor=${encodeURIComponent(after)}` : ""}`,
      );
      setItems((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        return [...prev, ...page.items.filter((c) => !seen.has(c.id))];
      });
      setCursor(page.nextCursor);
      setLoad("idle");
    } catch {
      setLoad("error");
    }
  }

  useEffect(() => {
    let alive = true;
    api<Page<Comment>>(`/prompts/${promptId}/comments`)
      .then((page) => {
        if (!alive) return;
        setItems(page.items);
        setCursor(page.nextCursor);
        setLoad("idle");
      })
      .catch(() => alive && setLoad("error"));
    return () => {
      alive = false;
    };
  }, [promptId]);

  async function post(e: React.FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text || text.length > LIMITS.commentMaxChars) return;
    setPosting(true);
    setError("");
    try {
      const c = await api<Comment>(`/prompts/${promptId}/comments`, { body: { body: text } });
      setItems((prev) => [...prev, { ...c, mine: true }]);
      setBody("");
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 400
          ? t("tooLong", { max: format.number(LIMITS.commentMaxChars) })
          : err instanceof ApiError && err.status === 429
            ? t("slowDown")
            : t("error"),
      );
    } finally {
      setPosting(false);
    }
  }

  async function remove(c: Comment) {
    const prev = items;
    setItems((list) => list.filter((x) => x.id !== c.id));
    try {
      await api(`/comments/${c.id}`, { method: "DELETE" });
    } catch {
      setItems(prev);
    }
  }

  const left = LIMITS.commentMaxChars - body.length;

  return (
    <section aria-labelledby={`${id}-h`} className="mt-14 max-w-[720px]">
      <h2 id={`${id}-h`} className="font-display text-[26px] font-extrabold tracking-tight">
        {t("title")}
        {load !== "loading" ? (
          <span className="text-ink-muted ml-2 font-mono text-sm font-normal">
            {format.number(items.length)}
            {cursor ? "+" : ""}
          </span>
        ) : null}
      </h2>

      {load === "error" && items.length === 0 ? (
        <div className="mt-4 flex items-center gap-4">
          <p role="alert">{t("loadError")}</p>
          <Button variant="vien" onClick={() => void fetchPage(null)}>
            {t("more")}
          </Button>
        </div>
      ) : load !== "loading" && items.length === 0 ? (
        <p className="text-ink-muted mt-3">{t("empty")}</p>
      ) : null}

      <ol className="mt-4 flex flex-col">
        {items.map((c) => (
          <li key={c.id} className="border-rule flex gap-3 border-t border-dashed py-4">
            <Avatar name={c.author.displayName} src={c.author.avatarUrl} size={36} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <Link href={`/u/${c.author.handle}`} className="font-semibold hover:underline">
                  {c.author.displayName}
                </Link>
                <time dateTime={c.createdAt} className="text-ink-muted text-[13px]">
                  {format.dateTime(new Date(c.createdAt), { dateStyle: "medium" })}
                </time>
              </p>
              <p className="mt-1 break-words whitespace-pre-wrap">{c.body}</p>
            </div>
            {c.mine ? (
              <button
                type="button"
                onClick={() => void remove(c)}
                aria-label={t("deleteLabel", {
                  date: format.dateTime(new Date(c.createdAt), {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }),
                })}
                className="text-ink-muted hover:text-ink grid h-9 w-9 shrink-0 place-items-center"
              >
                <TrashIcon />
              </button>
            ) : (
              <ReportButton commentId={c.id} signedIn={signedIn} />
            )}
          </li>
        ))}
      </ol>
      {cursor ? (
        <Button
          variant="vien"
          className="mt-2"
          pending={load === "loading"}
          onClick={() => void fetchPage(cursor)}
        >
          {t("more")}
        </Button>
      ) : null}

      {signedIn ? (
        <form onSubmit={post} className="border-ink mt-6 flex flex-col gap-2 border-t pt-5">
          <label htmlFor={`${id}-body`} className="font-semibold">
            {t("label")}
          </label>
          <textarea
            id={`${id}-body`}
            className="field min-h-24"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={t("placeholder")}
            maxLength={LIMITS.commentMaxChars}
            aria-describedby={`${id}-left`}
            required
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span id={`${id}-left`} className="text-ink-muted text-[13px]">
              {t("remaining", { n: format.number(left) })}
            </span>
            <Button type="submit" variant="muc" pending={posting} disabled={!body.trim()}>
              {posting ? t("posting") : t("post")}
            </Button>
          </div>
          {error ? (
            <p role="alert" className="text-sm">
              {error}
            </p>
          ) : null}
        </form>
      ) : (
        <Link href="/sign-in" className="btn btn-vien mt-6">
          {t("signIn")}
        </Link>
      )}
    </section>
  );
}
