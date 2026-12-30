"use client";

import { Button, CloseIcon, cx, UploadIcon } from "@montakun/ui";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { trackOnNextPage } from "@/lib/analytics";
import { api, ApiError } from "@/lib/api";
import {
  emptyShare,
  readFrontMatter,
  SHARE_LIMITS,
  shareBody,
  type ShareDraft,
  shareErrors,
  type ShareMode,
  workflowApp,
} from "@/lib/share-form";
import { uploadFile } from "@/lib/upload";
import { useLocalDraft } from "@/lib/use-local-draft";
import type { CreatePromptResult } from "@/server/api-types";
import { licenseKey } from "../format";
import { AppPicker } from "./app-picker";
import { FieldHead } from "./field-head";
import { TagInput } from "./tag-input";

const FIELD_ORDER = ["name", "description", "app", "text", "url"] as const;
type Field = (typeof FIELD_ORDER)[number];
/** Reasons the backend gives when it refuses the text or the file. */
const REFUSALS = ["file_unknown", "file_type", "file_size", "file_json", "secret"] as const;
type Refusal = (typeof REFUSALS)[number];

/**
 * Share a skill (SKILL.md) or a workflow (steps, plus the exported .json). Both go out as an agent
 * prompt with a new skill, then its page opens, where the author sees what the check said.
 */
export function ShareSkillForm({ mode, viewerId }: { mode: ShareMode; viewerId: string }) {
  const t = useTranslations("share");
  const tp = useTranslations("post");
  const tlic = useTranslations("license");
  const format = useFormatter();
  const locale = useLocale();
  const router = useRouter();
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [d, setD] = useState<ShareDraft>(emptyShare);
  const [showErrors, setShowErrors] = useState(false);
  const [fileNote, setFileNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [reading, setReading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const clearDraft = useLocalDraft(`mtk-share-${mode}`, viewerId, d, (saved) =>
    setD((prev) => ({ ...prev, ...saved })),
  );

  const errors = shareErrors(d);
  const update = (patch: Partial<ShareDraft>) => setD((prev) => ({ ...prev, ...patch }));
  const err = (field: Field) => {
    const e = showErrors ? errors[field] : undefined;
    return e ? t(`err_${e === "text" ? (`text_${mode}` as const) : e}`) : undefined;
  };
  const control = (field: Field, hint = true) => ({
    id: `${id}-${field}`,
    "aria-invalid": err(field) ? true : undefined,
    "aria-describedby":
      [err(field) && `${id}-${field}-err`, hint && `${id}-${field}-hint`]
        .filter(Boolean)
        .join(" ") || undefined,
  });
  const fieldClass = (field: Field) => cx("field", err(field) && "is-invalid");
  const errorLine = (field: Field) =>
    err(field) ? (
      <p id={`${id}-${field}-err`} className="post-error">
        {err(field)}
      </p>
    ) : null;

  async function readFile(file: File) {
    setFileNote(null);
    if (file.size > SHARE_LIMITS.fileMaxBytes)
      return setFileNote({ text: t("refused_file_size"), bad: true });
    setReading(true);
    try {
      const text = await file.text();
      if (mode === "skill") {
        const meta = readFrontMatter(text);
        setD((prev) => ({
          ...prev,
          text: text.trim(),
          name: prev.name || (meta.name ?? "").slice(0, SHARE_LIMITS.nameMax),
          description:
            prev.description || (meta.description ?? "").slice(0, SHARE_LIMITS.descriptionMax),
        }));
        return setFileNote({ text: t("fileRead", { name: file.name }) });
      }
      let app: string | null;
      try {
        app = workflowApp(JSON.parse(text));
      } catch {
        return setFileNote({ text: t("refused_file_json"), bad: true });
      }
      const up = await uploadFile(
        new File([file], file.name, { type: "application/json" }),
        "skill-file",
      );
      setD((prev) => ({
        ...prev,
        file: { key: up.key, name: file.name },
        app: prev.app || (app ?? ""),
      }));
    } catch {
      setFileNote({ text: t("fileFailed", { name: file.name }), bad: true });
    } finally {
      setReading(false);
    }
  }

  // On a slow connection the file field already works before this script runs, and React never
  // hears about a file chosen then. Send its change event again once, when the form starts.
  useEffect(() => {
    const input = fileInput.current;
    if (input?.files?.length) input.dispatchEvent(new Event("change", { bubbles: true }));
  }, []);

  function refusal(e: unknown): string {
    if (!(e instanceof ApiError)) return t("error");
    const reason = (e.details as { reason?: string } | undefined)?.reason;
    if (REFUSALS.includes(reason as Refusal)) return t(`refused_${reason as Refusal}`);
    if (e.status === 429)
      return reason === "daily_post_limit"
        ? tp("limit")
        : tp("slowDown", { seconds: format.number(e.retryAfter ?? 30) });
    return t("error");
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const first = FIELD_ORDER.find((f) => errors[f]);
    if (first) {
      setShowErrors(true);
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    setError("");
    setSending(true);
    try {
      const r = await api<CreatePromptResult>("/prompts", { body: shareBody(mode, d) });
      trackOnNextPage("publish_prompt", { kind: "agent", published: r.status === "published" });
      clearDraft();
      // Full page load: a client push would be intercepted into the feed modal over this form.
      window.location.assign(new URL(`/${locale}/p/${r.slug}`, window.location.origin).href);
    } catch (e2) {
      if (e2 instanceof ApiError && e2.status === 401) return router.push("/sign-in");
      setError(refusal(e2));
      setSending(false);
    }
  }

  const help = (k: "name" | "description" | "app" | "text" | "file" | "url") => ({
    text: t(`help_${mode}.${k}.text`),
    example: t(`help_${mode}.${k}.example`),
  });

  const fileField = (
    <div className="flex flex-col gap-2">
      <FieldHead
        labelId={`${id}-file-label`}
        label={t(`file_${mode}`)}
        optional
        help={help("file")}
      />
      <input
        ref={fileInput}
        type="file"
        accept={mode === "skill" ? ".md,.markdown,.txt,text/markdown" : ".json,application/json"}
        className="sr-only"
        tabIndex={-1}
        aria-labelledby={`${id}-file-label`}
        data-testid="share-file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void readFile(file);
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="vien" pending={reading} onClick={() => fileInput.current?.click()}>
          <UploadIcon />
          {t(`choose_${mode}`)}
        </Button>
        {d.file ? (
          <span className="tag max-w-full">
            <span className="truncate">{d.file.name}</span>
            <button
              type="button"
              aria-label={tp("removeFile", { name: d.file.name })}
              onClick={() => update({ file: null })}
              className="grid h-6 w-6 shrink-0 place-items-center"
            >
              <CloseIcon size={12} />
            </button>
          </span>
        ) : null}
      </div>
      <p className="text-ink-muted text-[13px]">{t(`fileHint_${mode}`)}</p>
      {fileNote ? (
        <p
          role={fileNote.bad ? "alert" : "status"}
          className={fileNote.bad ? "post-error" : "text-sm"}
        >
          {fileNote.text}
        </p>
      ) : null}
    </div>
  );

  return (
    <form onSubmit={send} className="mt-8 grid max-w-[760px] gap-7" noValidate>
      {fileField}

      <div className="flex flex-col gap-1.5">
        <FieldHead htmlFor={`${id}-name`} label={t("name")} required help={help("name")} />
        <input
          {...control("name", false)}
          className={fieldClass("name")}
          value={d.name}
          maxLength={SHARE_LIMITS.nameMax}
          onChange={(e) => update({ name: e.target.value })}
          aria-required
        />
        {errorLine("name")}
      </div>

      <div className="flex flex-col gap-1.5">
        <FieldHead
          htmlFor={`${id}-description`}
          label={t("description")}
          required
          help={help("description")}
        />
        <textarea
          {...control("description")}
          className={cx(fieldClass("description"), "min-h-20")}
          value={d.description}
          maxLength={SHARE_LIMITS.descriptionMax}
          onChange={(e) => update({ description: e.target.value })}
          aria-required
        />
        <p id={`${id}-description-hint`} className="text-ink-muted text-[13px]">
          {t("descriptionHint")}
        </p>
        {errorLine("description")}
      </div>

      <div className="flex max-w-[420px] flex-col gap-1.5">
        <FieldHead htmlFor={`${id}-app`} label={t(`app_${mode}`)} required help={help("app")} />
        <AppPicker
          id={`${id}-app`}
          mode={mode}
          value={d.app}
          onChange={(app) => update({ app })}
          inputProps={{
            ...control("app", false),
            className: cx(fieldClass("app"), "w-full font-mono"),
            maxLength: 80,
            placeholder: t(`appHint_${mode}`),
            "aria-required": true,
          }}
        />
        {errorLine("app")}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <FieldHead
            htmlFor={`${id}-text`}
            label={t(`text_${mode}`)}
            required
            help={help("text")}
          />
          <span className="text-ink-muted font-mono text-xs">
            {tp("promptCount", {
              n: format.number(d.text.length),
              max: format.number(SHARE_LIMITS.textMax),
            })}
          </span>
        </div>
        <textarea
          {...control("text")}
          className={cx(
            fieldClass("text"),
            "min-h-72 text-[15px]",
            mode === "skill" && "font-mono",
          )}
          value={d.text}
          onChange={(e) => update({ text: e.target.value })}
          aria-required
          spellCheck={mode === "workflow"}
        />
        <p id={`${id}-text-hint`} className="text-ink-muted text-[13px]">
          {t(`textHint_${mode}`)}
        </p>
        {errorLine("text")}
      </div>

      <div className="flex flex-col gap-1.5">
        <FieldHead htmlFor={`${id}-url`} label={t("url")} optional help={help("url")} />
        <input
          {...control("url", false)}
          type="url"
          inputMode="url"
          className={fieldClass("url")}
          value={d.url}
          maxLength={500}
          placeholder="https://"
          onChange={(e) => update({ url: e.target.value })}
        />
        {errorLine("url")}
      </div>

      <div className="flex flex-col gap-1.5">
        <FieldHead
          htmlFor={`${id}-tags`}
          label={tp("tags")}
          optional
          help={{ text: t("tagsHelp"), example: t(`tagsExample_${mode}`) }}
        />
        <TagInput
          id={`${id}-tags`}
          describedBy={`${id}-tags-hint`}
          tags={d.tags}
          onChange={(tags) => update({ tags })}
        />
        <p id={`${id}-tags-hint`} className="text-ink-muted text-[13px]">
          {tp("tagsHint")}
        </p>
      </div>

      <div role="radiogroup" aria-labelledby={`${id}-license`} className="flex flex-col gap-1">
        <FieldHead
          labelId={`${id}-license`}
          label={tp("license")}
          help={{ text: tp("helpText.license.text"), example: tp("helpText.license.example") }}
        />
        <div className="flex flex-wrap gap-x-6">
          {(["cc-by-4.0", "cc0"] as const).map((l) => (
            <label key={l} className="flex min-h-11 cursor-pointer items-center gap-2.5">
              <input
                type="radio"
                name="license"
                value={l}
                checked={d.license === l}
                onChange={() => update({ license: l })}
                className="accent-ink h-4 w-4"
              />
              {tlic(licenseKey(l))}
            </label>
          ))}
        </div>
      </div>

      <div className="border-ink border-t pt-6">
        <p className="text-ink-muted max-w-[62ch] text-sm">{t("checkNote")}</p>
        {error ? (
          <p role="alert" className="post-error">
            {error}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button type="submit" variant="son" pending={sending} disabled={reading}>
            {t(`send_${mode}`)}
          </Button>
          <p role="status" className="text-ink-muted text-sm">
            {sending ? t("checking") : ""}
          </p>
        </div>
      </div>
    </form>
  );
}
