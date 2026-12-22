"use client";

import { Button, buttonClass, cx } from "@montakun/ui";
import { useFormatter, useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useEffect, useId, useRef, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import { useLocalDraft } from "@/lib/use-local-draft";
import { ARTICLE_LIMITS as L, type ArticleDetail, type ArticleResult } from "@/server/api-types";
import { CheckReasons } from "../check-reasons";
import { FieldHead } from "./field-head";
import { TagInput } from "./tag-input";

// The Markdown reader is only loaded once someone opens the preview.
const Markdown = dynamic(() => import("../markdown").then((m) => m.Markdown));

/** Write or edit a blog post in Markdown. The backend checks it before it goes public. */
export function ArticleForm({
  viewerId,
  article,
}: {
  viewerId: string;
  /** Set when editing one's own post. */
  article?: ArticleDetail | null;
}) {
  const t = useTranslations("blog");
  const tp = useTranslations("post");
  const format = useFormatter();
  const router = useRouter();
  const id = useId();
  const heldTitle = useRef<HTMLHeadingElement>(null);
  const [d, setD] = useState({
    title: article?.title ?? "",
    body: article?.body ?? "",
    tags: article?.tags ?? [],
  });
  const [view, setView] = useState<"write" | "preview">("write");
  const [showErrors, setShowErrors] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  /** Set once the post exists on the server: sending again edits it. */
  const [postId, setPostId] = useState(article?.id ?? null);
  const [held, setHeld] = useState<ArticleResult | null>(null);
  const clearDraft = useLocalDraft(article ? null : "mtk-blog-draft", viewerId, d, (saved) =>
    setD((prev) => ({ ...prev, ...saved })),
  );

  useEffect(() => {
    if (held) heldTitle.current?.focus();
  }, [held]);

  const title = d.title.trim();
  const body = d.body.trim();
  const errors = {
    title: title.length < L.titleMin ? t("err_title", { min: L.titleMin }) : "",
    body:
      body.length < L.bodyMin
        ? t("err_body", { min: L.bodyMin })
        : body.length > L.bodyMax
          ? t("err_bodyLong", { max: format.number(L.bodyMax) })
          : "",
  };
  const err = (f: "title" | "body") => (showErrors ? errors[f] : "");
  const update = (patch: Partial<typeof d>) => setD((prev) => ({ ...prev, ...patch }));

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const first = errors.title ? "title" : errors.body ? "body" : null;
    if (first) {
      setShowErrors(true);
      setView("write");
      requestAnimationFrame(() => document.getElementById(`${id}-${first}`)?.focus());
      return;
    }
    setError("");
    setSending(true);
    try {
      const r = await api<ArticleResult>(postId ? `/articles/${postId}` : "/articles", {
        method: postId ? "PATCH" : "POST",
        body: { title, body, tags: d.tags },
      });
      clearDraft();
      if (r.status === "published") {
        // Stay busy until the post is on screen.
        router.push(`/blog/${r.slug}`);
        router.refresh();
        return;
      }
      setPostId(r.id);
      setHeld(r);
    } catch (e2) {
      if (e2 instanceof ApiError && e2.status === 401) return router.push("/sign-in");
      setError(t(e2 instanceof ApiError && e2.status === 429 ? "tooMany" : "error"));
    }
    setSending(false);
  }

  if (held)
    return (
      <section className="border-ink mt-8 max-w-[680px] border-t pt-6">
        <h2
          ref={heldTitle}
          tabIndex={-1}
          className="font-display text-[26px] font-extrabold tracking-tight outline-none"
        >
          {t("heldTitle")}
        </h2>
        <div className="mt-3">
          <CheckReasons check={held.check} />
        </div>
        <p className="text-ink-muted mt-4 text-sm">{t("heldNext")}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="son" onClick={() => setHeld(null)}>
            {t("keepEditing")}
          </Button>
          <Link href={`/blog/${held.slug}`} className={buttonClass("vien")}>
            {t("viewMine")}
          </Link>
        </div>
      </section>
    );

  return (
    <form onSubmit={send} className="mt-8 grid max-w-[760px] gap-7" noValidate>
      <div className="flex flex-col gap-1.5">
        <FieldHead
          htmlFor={`${id}-title`}
          label={tp("titleLabel")}
          required
          help={{ text: t("titleHelp"), example: t("titleExample") }}
        />
        <input
          id={`${id}-title`}
          className={cx("field", err("title") && "is-invalid")}
          value={d.title}
          maxLength={L.titleMax}
          onChange={(e) => update({ title: e.target.value })}
          aria-required
          aria-invalid={err("title") ? true : undefined}
          aria-describedby={err("title") ? `${id}-title-err` : undefined}
        />
        {err("title") ? (
          <p id={`${id}-title-err`} className="post-error">
            {err("title")}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <FieldHead
            htmlFor={`${id}-body`}
            label={t("body")}
            required
            help={{ text: t("bodyHelp"), example: t("bodyExample") }}
          />
          <span className="text-ink-muted font-mono text-xs">
            {tp("promptCount", { n: format.number(d.body.length), max: format.number(L.bodyMax) })}
          </span>
        </div>
        <div role="group" aria-label={t("viewSwitch")} className="tabs">
          {(["write", "preview"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              aria-current={view === v ? "true" : undefined}
              onClick={() => setView(v)}
            >
              {t(v)}
            </button>
          ))}
        </div>
        {view === "write" ? (
          <textarea
            id={`${id}-body`}
            className={cx("field min-h-[420px] text-[16px]", err("body") && "is-invalid")}
            value={d.body}
            placeholder={t("placeholder")}
            onChange={(e) => update({ body: e.target.value })}
            aria-required
            aria-invalid={err("body") ? true : undefined}
            aria-describedby={cx(err("body") && `${id}-body-err`, `${id}-body-hint`)}
          />
        ) : (
          <div className="bg-paper-raised border-rule min-h-[420px] border p-5">
            {body ? (
              <Markdown text={d.body} />
            ) : (
              <p className="text-ink-muted">{t("previewEmpty")}</p>
            )}
          </div>
        )}
        <p id={`${id}-body-hint`} className="text-ink-muted text-[13px]">
          {t("bodyHint")}
        </p>
        {err("body") ? (
          <p id={`${id}-body-err`} className="post-error">
            {err("body")}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <FieldHead
          htmlFor={`${id}-tags`}
          label={tp("tags")}
          optional
          help={{ text: t("tagsHelp"), example: t("tagsExample") }}
        />
        <TagInput
          id={`${id}-tags`}
          describedBy={`${id}-tags-hint`}
          tags={d.tags}
          max={L.tagsMax}
          onChange={(tags) => update({ tags })}
        />
        <p id={`${id}-tags-hint`} className="text-ink-muted text-[13px]">
          {t("tagsHint", { max: L.tagsMax })}
        </p>
      </div>

      <div className="border-ink border-t pt-6">
        <p className="text-ink-muted max-w-[62ch] text-sm">{t("checkNote")}</p>
        {error ? (
          <p role="alert" className="post-error">
            {error}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button type="submit" variant="son" pending={sending}>
            {t(postId ? "save" : "publish")}
          </Button>
          <p role="status" className="text-ink-muted text-sm">
            {sending ? t("checking") : ""}
          </p>
        </div>
      </div>
    </form>
  );
}
