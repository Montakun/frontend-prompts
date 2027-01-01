"use client";

import {
  detectPromptLang,
  LIMITS,
  PROMPT_KINDS,
  type PromptKind,
  type PromptLang,
} from "@montakun/core";
import { Button, CloseIcon, cx, PlusIcon, UploadIcon } from "@montakun/ui";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { type CSSProperties, useCallback, useEffect, useId, useRef, useState } from "react";
import { trackOnNextPage } from "@/lib/analytics";
import { api, ApiError } from "@/lib/api";
import { readPngPrefill } from "@/lib/png-meta";
import {
  emptyDraft,
  type FieldError,
  type FileProblem,
  guessKind,
  MAX_FILES,
  type PostDraft,
  PURPOSE_MAX,
  recordToParams,
  stepErrors,
  toBody,
  validateFiles,
} from "@/lib/post-form";
import { readMediaInfo, uploadFile } from "@/lib/upload";
import {
  NEEDS,
  type Card,
  type CreatePromptResult,
  type Detail,
  type Viewer,
} from "@/server/api-types";
import { licenseKey } from "../format";
import { PromptCard } from "../prompt-card";
import { FieldHead } from "./field-head";
import { ModelPicker } from "./model-picker";
import { SkillPicker } from "./skill-picker";
import { TagInput } from "./tag-input";
import { promptNumber } from "@/lib/format";

const LOCAL_KEY = "mtk-post-draft";
const AUTOSAVE_MS = 5_000;

const STRIPE: Record<PromptKind, string> = {
  image: "var(--color-kind-image)",
  video: "var(--color-kind-video)",
  app: "var(--color-kind-app)",
  agent: "var(--color-kind-agent)",
};

interface Upload {
  id: string;
  name: string;
  progress: number;
  previewUrl: string;
  failed?: boolean;
}

interface Saved {
  where: "server" | "local";
  at: Date;
}

/** Turns a server draft (GET /prompts/:slug as its author) back into form state. */
function fromDetail(d: Detail): PostDraft {
  return {
    ...emptyDraft(),
    kind: d.kind,
    title: d.title ?? "",
    purpose: d.purpose?.[d.lang] ?? null,
    needs: d.needs ?? null,
    promptText: d.promptText ?? "",
    lang: d.lang,
    langConfirmed: Boolean(d.promptText),
    negativePrompt: d.negativePrompt ?? "",
    model: d.model ?? "",
    params: recordToParams(d.params ?? {}),
    seed: d.seed != null ? String(d.seed) : "",
    skills: d.skills ?? [],
    tags: d.tags ?? [],
    license: d.license === "cc0" ? "cc0" : "cc-by-4.0",
    // The contract gives media without storage keys; they are kept server-side unless replaced.
    media: (d.mediaAll?.length ? d.mediaAll : d.media ? [d.media] : []).map((m) => ({
      key: "",
      kind: m.kind,
      mime: m.kind === "video" ? "video/mp4" : "image/png",
      size: 0,
      width: m.width,
      height: m.height,
      durationS: m.durationS,
      previewUrl: m.kind === "video" ? (m.poster ?? m.src) : m.src,
    })),
  };
}

/**
 * Post a ticket in three steps (UC-PR-02, SRS screen 3): results → recipe → preview.
 * Uploads go through POST /uploads + PUT with progress; PNG text chunks prefill the recipe;
 * the draft autosaves every 5 s to the server (publish:false) and to localStorage.
 */
export function PostWizard({
  viewer,
  latestSerial,
  serverDraft,
}: {
  viewer: Viewer;
  latestSerial: number;
  serverDraft: Detail | null;
}) {
  const t = useTranslations("post");
  const tk = useTranslations("feed");
  const tl = useTranslations("lang");
  const tlic = useTranslations("license");
  const td = useTranslations("detail");
  const tn = useTranslations("needs");
  const format = useFormatter();
  const locale = useLocale();
  const id = useId();

  const [d, setD] = useState<PostDraft>(() =>
    serverDraft ? fromDetail(serverDraft) : emptyDraft(),
  );
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [serverId, setServerId] = useState<string | null>(serverDraft?.id ?? null);
  const [mediaDirty, setMediaDirty] = useState(!serverDraft);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [problems, setProblems] = useState<FileProblem[]>([]);
  const [notice, setNotice] = useState("");
  // Kept apart from upload progress so "we filled in the recipe" stays on screen.
  const [metaNotice, setMetaNotice] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [dragging, setDragging] = useState(false);
  const dirty = useRef(false);
  const saving = useRef(false);
  const prefilled = useRef(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const update = useCallback((patch: Partial<PostDraft>) => {
    dirty.current = true;
    setD((prev) => ({ ...prev, ...patch }));
  }, []);

  // Restore an unsaved local draft once (only when not resuming a server draft).
  useEffect(() => {
    if (serverDraft) return;
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        owner: string;
        draft: PostDraft;
        serverId: string | null;
      };
      if (parsed.owner !== viewer.id) return;
      setD({ ...emptyDraft(), ...parsed.draft });
      setServerId(parsed.serverId);
      setNotice(t("draftRestored"));
    } catch {
      localStorage.removeItem(LOCAL_KEY);
    }
  }, [serverDraft, t, viewer.id]);

  // Autosave every 5 s while something changed (T-PO-03).
  const latest = useRef({ d, serverId, mediaDirty });
  latest.current = { d, serverId, mediaDirty };
  useEffect(() => {
    const timer = setInterval(async () => {
      if (!dirty.current || saving.current) return;
      dirty.current = false;
      saving.current = true;
      const { d: draft, serverId: sid, mediaDirty: md } = latest.current;
      localStorage.setItem(
        LOCAL_KEY,
        JSON.stringify({ owner: viewer.id, draft, serverId: sid, at: Date.now() }),
      );
      try {
        const body = toBody(draft, false);
        if (sid) {
          const { publish: _p, ...patch } = body;
          if (!md) delete patch.media;
          await api(`/prompts/${sid}`, { method: "PATCH", body: patch });
        } else {
          const r = await api<CreatePromptResult>("/prompts", { body });
          setServerId(r.id);
          setMediaDirty(false);
          localStorage.setItem(
            LOCAL_KEY,
            JSON.stringify({ owner: viewer.id, draft, serverId: r.id, at: Date.now() }),
          );
        }
        setSaved({ where: "server", at: new Date() });
      } catch {
        setSaved({ where: "local", at: new Date() });
      } finally {
        saving.current = false;
      }
    }, AUTOSAVE_MS);
    return () => clearInterval(timer);
  }, [viewer.id]);

  // Language: suggest from the text until the author confirms (SRS screen 3).
  const detected = d.promptText.trim() ? detectPromptLang(d.promptText) : null;
  useEffect(() => {
    if (detected && !d.langConfirmed && d.lang !== detected) {
      setD((prev) => ({ ...prev, lang: detected }));
    }
  }, [detected, d.langConfirmed, d.lang]);

  useEffect(() => {
    stepHeading.current?.focus();
  }, [step]);

  async function addFiles(list: FileList | File[]) {
    const files = Array.from(list);
    const infos = await Promise.all(
      files.map(async (f) => ({
        file: f,
        info:
          f.type.startsWith("video/") || f.type.startsWith("image/")
            ? await readMediaInfo(f)
            : null,
      })),
    );
    const { ok, problems: found } = validateFiles(
      infos.map(({ file, info }) => ({
        name: file.name,
        type: file.type,
        size: file.size,
        durationS: info?.durationS,
      })),
      d.media.length + uploads.filter((u) => !u.failed).length,
    );
    setProblems(found);
    const accepted = infos.filter(({ file }) => ok.some((o) => o.name === file.name));

    for (const { file, info } of accepted) {
      const uid = `${file.name}-${file.size}-${Date.now()}`;
      const blob = URL.createObjectURL(file);
      setUploads((u) => [...u, { id: uid, name: file.name, progress: 0, previewUrl: blob }]);

      // PNG metadata (A1111/Forge, ComfyUI) prefills an empty recipe (T-MD-01).
      if (file.type === "image/png" && !prefilled.current) {
        const meta = await readPngPrefill(await file.arrayBuffer()).catch(() => null);
        if (meta?.source) {
          prefilled.current = true;
          setD((prev) => {
            const patch: Partial<PostDraft> = {};
            if (meta.prompt && !prev.promptText) patch.promptText = meta.prompt;
            if (meta.negativePrompt && !prev.negativePrompt)
              patch.negativePrompt = meta.negativePrompt;
            if (meta.model && !prev.model) patch.model = meta.model;
            if (meta.seed != null && !prev.seed) patch.seed = String(meta.seed);
            if (Object.keys(meta.params).length && prev.params.length === 0)
              patch.params = recordToParams(meta.params);
            return { ...prev, ...patch };
          });
          setMetaNotice(t("metaFound", { name: file.name }));
        } else {
          setMetaNotice(t("metaNone", { name: file.name }));
        }
      }

      try {
        const ticket = await uploadFile(file, "prompt-media", (p) =>
          setUploads((u) => u.map((x) => (x.id === uid ? { ...x, progress: p } : x))),
        );
        const kind = file.type.startsWith("video/") ? ("video" as const) : ("image" as const);
        setMediaDirty(true);
        setD((prev) => {
          const media = [
            ...prev.media,
            {
              key: ticket.key,
              kind,
              mime: file.type,
              size: file.size,
              width: info?.width ?? 4,
              height: info?.height ?? 5,
              ...(info?.durationS ? { durationS: Math.round(info.durationS * 10) / 10 } : {}),
              previewUrl: ticket.publicUrl || blob,
            },
          ];
          return { ...prev, media, kind: prev.kind || guessKind(media) };
        });
        dirty.current = true;
        setUploads((u) => u.filter((x) => x.id !== uid));
        setNotice(t("uploaded", { name: file.name }));
      } catch {
        setUploads((u) => u.map((x) => (x.id === uid ? { ...x, failed: true } : x)));
      }
    }
  }

  // On a slow connection the button already works before this script runs, and React never hears
  // about a file chosen then. Send its change event again once, when the form starts.
  useEffect(() => {
    const input = fileInput.current;
    if (input?.files?.length) input.dispatchEvent(new Event("change", { bubbles: true }));
  }, []);

  const errors1 = stepErrors(d, 1);
  const errors2 = stepErrors(d, 2);
  const err = (field: keyof PostDraft): string | undefined => {
    if (!showErrors) return undefined;
    const e = (step === 1 ? errors1 : errors2)[field];
    return e ? t(`err_${e as FieldError}`) : undefined;
  };

  function next() {
    const errs = step === 1 ? errors1 : errors2;
    if (Object.keys(errs).length || uploads.some((u) => !u.failed)) {
      setShowErrors(true);
      const first = Object.keys(errs)[0];
      if (first) document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    setShowErrors(false);
    setStep((s) => (s < 3 ? ((s + 1) as 2 | 3) : s));
  }

  async function publish() {
    setPublishing(true);
    setPublishError("");
    try {
      const body = toBody(d, true);
      let posted: { slug: string; status?: string };
      if (serverId) {
        if (!mediaDirty) delete body.media;
        posted = await api<Detail>(`/prompts/${serverId}`, { method: "PATCH", body });
      } else {
        posted = await api<CreatePromptResult>("/prompts", { body });
      }
      if (d.kind)
        trackOnNextPage("publish_prompt", {
          kind: d.kind,
          published: posted.status === "published",
        });
      localStorage.removeItem(LOCAL_KEY);
      dirty.current = false;
      // Full page load: a client push would be intercepted into the feed modal over this form.
      window.location.assign(new URL(`/${locale}/p/${posted.slug}`, window.location.origin).href);
    } catch (e) {
      if (e instanceof ApiError && e.status === 429) {
        const reason = (e.details as { reason?: string } | undefined)?.reason;
        setPublishError(
          reason === "daily_post_limit"
            ? t("limit")
            : t("slowDown", { seconds: format.number(e.retryAfter ?? 30) }),
        );
      } else {
        setPublishError(t("error"));
      }
      setPublishing(false);
    }
  }

  function discard() {
    if (!window.confirm(t("discardConfirm"))) return;
    localStorage.removeItem(LOCAL_KEY);
    if (serverId) void api(`/prompts/${serverId}`, { method: "DELETE" }).catch(() => undefined);
    setD(emptyDraft());
    setServerId(null);
    setUploads([]);
    setProblems([]);
    setStep(1);
    setSaved(null);
    prefilled.current = false;
    dirty.current = false;
  }

  const nextSerial = promptNumber(latestSerial + 1);
  const previewCard: Card = {
    id: "preview",
    serial: latestSerial + 1,
    slug: "preview",
    kind: d.kind || "image",
    title: d.title || t("titleLabel"),
    titleTranslations: {},
    ...(d.purpose?.trim() ? { purpose: { [d.lang]: d.purpose.trim() } } : {}),
    ...(d.needs ? { needs: d.needs } : {}),
    lang: d.lang,
    model: d.model || "—",
    spec: {
      aspect: d.media[0] ? undefined : undefined,
      seconds: d.media[0]?.durationS ? Math.round(d.media[0].durationS) : undefined,
    },
    author: { id: viewer.id, handle: viewer.handle, displayName: viewer.displayName },
    likeCount: 0,
    likedByViewer: false,
    savedByViewer: false,
    commentCount: 0,
    wide: false,
    media: {
      id: "m0",
      kind: d.media[0]?.kind === "video" ? "video" : "image",
      src: d.media[0]?.previewUrl ?? "",
      poster: d.media[0]?.kind === "video" ? undefined : undefined,
      width: d.media[0]?.width ?? 4,
      height: d.media[0]?.height ?? 5,
      durationS: d.media[0]?.durationS,
    },
    publishedAt: new Date().toISOString(),
  };

  const steps = [t("step1"), t("step2"), t("step3")];
  type HelpKey =
    | "media"
    | "kind"
    | "title"
    | "purpose"
    | "needs"
    | "prompt"
    | "negative"
    | "model"
    | "seed"
    | "params"
    | "skills"
    | "tags"
    | "license";
  const help = (k: HelpKey) => ({
    text: t(`helpText.${k}.text`),
    example: t(`helpText.${k}.example`),
  });
  const fieldClass = (field: keyof PostDraft) => cx("field", err(field) && "is-invalid");
  const describe = (field: keyof PostDraft, hint?: boolean) =>
    [err(field) ? `${id}-${field}-err` : null, hint ? `${id}-${field}-hint` : null]
      .filter(Boolean)
      .join(" ") || undefined;
  const ErrorLine = ({ field }: { field: keyof PostDraft }) =>
    err(field) ? (
      <p id={`${id}-${field}-err`} className="post-error">
        {err(field)}
      </p>
    ) : null;

  return (
    <div className="mt-8">
      <ol aria-label={t("steps")} className="post-stepper">
        {steps.map((label, i) => {
          const n = (i + 1) as 1 | 2 | 3;
          const reachable = n < step;
          return (
            <li
              key={label}
              aria-current={n === step ? "step" : undefined}
              data-done={n < step || undefined}
            >
              {reachable ? (
                <button type="button" onClick={() => setStep(n)}>
                  <span className="font-mono">{String(n).padStart(2, "0")}</span> {label}
                </button>
              ) : (
                <span>
                  <span className="font-mono">{String(n).padStart(2, "0")}</span> {label}
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <div className="text-ink-muted mt-3 flex min-h-6 flex-wrap items-center justify-between gap-3 text-[13px]">
        <p role="status" aria-live="polite">
          {saved
            ? t(saved.where === "server" ? "draftSaved" : "draftLocal", {
                time: format.dateTime(saved.at, { timeStyle: "short" }),
              })
            : ""}
        </p>
        <button type="button" onClick={discard} className="underline underline-offset-4">
          {t("discard")}
        </button>
      </div>

      <h2
        ref={stepHeading}
        tabIndex={-1}
        className="font-display mt-8 text-[28px] font-extrabold tracking-tight outline-none"
      >
        <span className="sr-only">{t("stepOf", { n: step })}: </span>
        {steps[step - 1]}
      </h2>

      {notice || metaNotice ? (
        <div className="border-ink mt-4 flex max-w-[70ch] flex-col gap-1 border-t border-dashed pt-3 text-sm">
          {metaNotice ? <p role="status">{metaNotice}</p> : null}
          {notice ? <p role="status">{notice}</p> : null}
        </div>
      ) : null}

      {step === 1 ? (
        <section className="mt-3 grid max-w-[980px] gap-6" aria-labelledby={`${id}-media-label`}>
          <div className="flex flex-col gap-2">
            <FieldHead labelId={`${id}-media-label`} label={t("step1Title")} help={help("media")} />
            <p className="text-ink-muted max-w-[62ch]">{t("step1Intro")}</p>
            <p className="text-ink-muted max-w-[62ch] text-[13px]">{t("step1Optional")}</p>
          </div>

          <div
            className={cx("drop-zone", dragging && "is-over", err("media") && "is-invalid")}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              if (e.dataTransfer.files.length) void addFiles(e.dataTransfer.files);
            }}
          >
            <div className="flex w-full flex-col items-center gap-3 text-center">
              <span
                aria-hidden
                className="border-ink bg-paper grid h-14 w-14 place-items-center rounded-full border-[1.5px]"
              >
                <UploadIcon size={26} />
              </span>
              <p className="brush text-[26px] leading-tight md:text-[32px]">
                {dragging ? t("dropHere") : t("dropTitle")}
              </p>
              <p className="text-ink-muted text-sm">{t("dropOr")}</p>
              <input
                ref={fileInput}
                id={`${id}-media`}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime"
                className="peer sr-only"
                aria-invalid={err("media") ? true : undefined}
                aria-describedby={describe("media", true)}
                onChange={(e) => {
                  if (e.target.files?.length) void addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <label
                htmlFor={`${id}-media`}
                className="btn btn-son cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-tem)]"
              >
                <PlusIcon />
                {t("choose")}
              </label>
            </div>
            <dl
              id={`${id}-media-hint`}
              className="border-rule mt-6 grid w-full gap-x-6 gap-y-1 border-t border-dashed pt-4 text-sm sm:grid-cols-[auto_1fr]"
            >
              <dt className="font-semibold">{t("formatsImage")}</dt>
              <dd className="text-ink-muted">{t("formatsImageList")}</dd>
              <dt className="font-semibold">{t("formatsVideo")}</dt>
              <dd className="text-ink-muted">{t("formatsVideoList")}</dd>
              <dt className="sr-only">{t("yourFiles")}</dt>
              <dd className="text-ink-muted sm:col-start-2">
                {t("formatsCount", { max: MAX_FILES })}
              </dd>
            </dl>
          </div>
          <ErrorLine field="media" />
          {problems.length ? (
            <ul role="alert" className="flex flex-col gap-1 text-sm">
              {problems.map((p, i) => (
                <li key={i} className="post-error">
                  {p.code === "tooMany"
                    ? t("err_tooMany", { max: p.max })
                    : t(`err_${p.code}`, { name: p.name })}
                </li>
              ))}
            </ul>
          ) : null}

          {d.media.length || uploads.length ? (
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-semibold">{t("yourFiles")}</h3>
                <p className="text-ink-muted font-mono text-xs">
                  {t("filesCount", { count: d.media.length, max: MAX_FILES })}
                </p>
              </div>
              <p className="text-ink-muted mt-1 text-[13px]">{t("coverHint")}</p>
              <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
                {d.media.map((m, i) => (
                  <li key={`${m.key}-${i}`} className="flex flex-col gap-1.5">
                    <div
                      className={cx(
                        "bg-paper-deep relative overflow-hidden border",
                        i === 0 ? "border-ink border-2" : "border-ink-muted",
                      )}
                      style={{ aspectRatio: `${m.width || 4} / ${m.height || 5}` }}
                    >
                      {m.kind === "video" ? (
                        <video
                          src={m.previewUrl}
                          muted
                          playsInline
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.previewUrl} alt="" className="h-full w-full object-cover" />
                      )}
                      {i === 0 ? (
                        <span className="bg-ink text-paper absolute top-1.5 left-1.5 px-1.5 py-0.5 font-mono text-[11px]">
                          {t("cover")}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        className="bg-paper-raised border-ink absolute top-1.5 right-1.5 grid h-8 w-8 place-items-center border"
                        aria-label={t("removeFile", { name: `${i + 1}` })}
                        onClick={() => {
                          setMediaDirty(true);
                          update({ media: d.media.filter((_, j) => j !== i) });
                        }}
                      >
                        <CloseIcon size={14} />
                      </button>
                    </div>
                    {i > 0 ? (
                      <button
                        type="button"
                        className="text-left text-[13px] underline underline-offset-4"
                        aria-label={t("moveFirst", { name: `${i + 1}` })}
                        onClick={() => {
                          setMediaDirty(true);
                          update({ media: [m, ...d.media.filter((_, j) => j !== i)] });
                        }}
                      >
                        {t("makeCover")}
                      </button>
                    ) : null}
                  </li>
                ))}
                {uploads.map((u) => (
                  <li key={u.id} className="flex flex-col gap-1.5">
                    <div className="bg-paper-deep border-ink-muted relative aspect-[4/5] overflow-hidden border border-dashed">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={u.previewUrl}
                        alt=""
                        className="h-full w-full object-cover opacity-60"
                      />
                      <div className="meter absolute inset-x-2 bottom-2 !h-2.5">
                        <span style={{ width: `${Math.round(u.progress * 100)}%` }} />
                      </div>
                    </div>
                    <p className="text-[13px] break-all" role={u.failed ? "alert" : undefined}>
                      {u.failed
                        ? t("uploadFailed", { name: u.name })
                        : t("uploading", { name: u.name, pct: Math.round(u.progress * 100) })}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      {step === 2 ? (
        <section className="mt-5 grid max-w-[860px] gap-10">
          <div className="grid gap-6">
            <h3 className="post-section">{t("sectionResult")}</h3>
            <div className="flex flex-col gap-2">
              <FieldHead
                labelId={`${id}-kind-label`}
                label={t("kind")}
                required
                help={help("kind")}
              />
              <div
                role="radiogroup"
                aria-labelledby={`${id}-kind-label`}
                aria-required
                aria-describedby={describe("kind", true)}
                className="flex flex-wrap gap-2"
                id={`${id}-kind`}
                tabIndex={-1}
              >
                {PROMPT_KINDS.map((k) => (
                  <label
                    key={k}
                    className="chip cursor-pointer has-[:checked]:border-[var(--color-ink)] has-[:checked]:bg-[var(--color-ink)] has-[:checked]:text-[var(--color-paper)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--color-tem)]"
                    style={{ "--k": STRIPE[k] } as CSSProperties}
                  >
                    <input
                      type="radio"
                      name="kind"
                      value={k}
                      checked={d.kind === k}
                      onChange={() => update({ kind: k })}
                      className="sr-only"
                    />
                    <i aria-hidden />
                    {tk(k)}
                  </label>
                ))}
              </div>
              <p id={`${id}-kind-hint`} className="text-ink-muted text-[13px]">
                {t("kindHint")}
              </p>
              <ErrorLine field="kind" />
            </div>

            <div className="flex flex-col gap-1.5">
              <FieldHead
                htmlFor={`${id}-title`}
                label={t("titleLabel")}
                required
                help={help("title")}
              />
              <input
                id={`${id}-title`}
                className={fieldClass("title")}
                value={d.title}
                maxLength={140}
                onChange={(e) => update({ title: e.target.value })}
                aria-required
                aria-invalid={err("title") ? true : undefined}
                aria-describedby={describe("title", true)}
              />
              <p id={`${id}-title-hint`} className="text-ink-muted text-[13px]">
                {t("titleHint")}
              </p>
              <ErrorLine field="title" />
            </div>

            <div className="flex flex-col gap-1.5">
              <FieldHead
                htmlFor={`${id}-purpose`}
                label={t("purpose")}
                optional
                help={help("purpose")}
              />
              <input
                id={`${id}-purpose`}
                className={fieldClass("purpose")}
                value={d.purpose ?? ""}
                maxLength={PURPOSE_MAX}
                onChange={(e) => update({ purpose: e.target.value })}
                aria-describedby={describe("purpose", true)}
              />
              <p id={`${id}-purpose-hint`} className="text-ink-muted text-[13px]">
                {t("purposeHint")}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <FieldHead
                labelId={`${id}-needs-label`}
                label={t("needs")}
                optional
                help={help("needs")}
              />
              <div
                role="radiogroup"
                aria-labelledby={`${id}-needs-label`}
                aria-describedby={`${id}-needs-hint`}
                className="flex flex-wrap gap-2"
              >
                {([null, ...NEEDS] as const).map((n) => (
                  <label
                    key={n ?? "auto"}
                    className="chip cursor-pointer has-[:checked]:border-[var(--color-ink)] has-[:checked]:bg-[var(--color-ink)] has-[:checked]:text-[var(--color-paper)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--color-tem)]"
                  >
                    <input
                      type="radio"
                      name="needs"
                      value={n ?? ""}
                      checked={d.needs === n}
                      onChange={() => update({ needs: n })}
                      className="sr-only"
                    />
                    {n ? tn(n) : t("needsAuto")}
                  </label>
                ))}
              </div>
              <p id={`${id}-needs-hint`} className="text-ink-muted text-[13px]">
                {d.needs ? tn(`${d.needs}Hint`) : t("needsHint")}
              </p>
            </div>
          </div>

          <div className="grid gap-6">
            <h3 className="post-section">{t("sectionPrompt")}</h3>
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <FieldHead
                  htmlFor={`${id}-promptText`}
                  label={t("prompt")}
                  required
                  help={help("prompt")}
                />
                <span className="text-ink-muted font-mono text-xs">
                  {t("promptCount", {
                    n: format.number(d.promptText.length),
                    max: format.number(LIMITS.promptMaxChars),
                  })}
                </span>
              </div>
              <textarea
                id={`${id}-promptText`}
                className={cx(fieldClass("promptText"), "min-h-40 font-mono text-[15px]")}
                value={d.promptText}
                lang={d.lang}
                onChange={(e) => update({ promptText: e.target.value })}
                aria-required
                aria-invalid={err("promptText") ? true : undefined}
                aria-describedby={describe("promptText", true)}
                spellCheck={false}
              />
              <p id={`${id}-promptText-hint`} className="text-ink-muted text-[13px]">
                {t("promptHint")}
              </p>
              <ErrorLine field="promptText" />
            </div>

            {d.promptText.trim() ? (
              <fieldset
                id={`${id}-lang`}
                tabIndex={-1}
                className={cx(
                  "border-ink-muted border border-dashed p-4",
                  err("lang") && "is-invalid",
                )}
              >
                <legend className="px-1 font-semibold">
                  {t("langQuestion")}
                  <span aria-hidden className="text-son ml-0.5 font-bold">
                    *
                  </span>
                </legend>
                {detected ? (
                  <p className="text-ink-muted text-sm">{t("detected", { lang: tl(detected) })}</p>
                ) : null}
                <div className="mt-2 flex flex-wrap gap-2">
                  {(["en", "vi"] as PromptLang[]).map((l) => (
                    <label
                      key={l}
                      className="chip cursor-pointer has-[:checked]:border-[var(--color-ink)] has-[:checked]:bg-[var(--color-ink)] has-[:checked]:text-[var(--color-paper)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--color-tem)]"
                    >
                      <input
                        type="radio"
                        name="lang"
                        value={l}
                        checked={d.langConfirmed && d.lang === l}
                        onChange={() => update({ lang: l, langConfirmed: true })}
                        className="sr-only"
                      />
                      <span className="inline-block first-letter:uppercase">
                        {l === detected && !d.langConfirmed
                          ? t("langConfirm", { lang: tl(l) })
                          : tl(l)}
                      </span>
                    </label>
                  ))}
                </div>
                <ErrorLine field="lang" />
              </fieldset>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <FieldHead
                htmlFor={`${id}-neg`}
                label={t("negative")}
                optional
                help={help("negative")}
              />
              <textarea
                id={`${id}-neg`}
                className="field min-h-20 font-mono text-sm"
                value={d.negativePrompt}
                lang={d.lang}
                onChange={(e) => update({ negativePrompt: e.target.value })}
                aria-describedby={`${id}-neg-hint`}
                spellCheck={false}
              />
              <p id={`${id}-neg-hint`} className="text-ink-muted text-[13px]">
                {t("negativeHint")}
              </p>
            </div>
          </div>

          <div className="grid gap-6">
            <h3 className="post-section">{t("sectionSettings")}</h3>
            <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
              <div className="flex flex-col gap-1.5">
                <FieldHead
                  htmlFor={`${id}-model`}
                  label={t("model")}
                  required
                  help={help("model")}
                />
                <ModelPicker
                  id={`${id}-model`}
                  value={d.model}
                  onChange={(model) => update({ model })}
                  inputProps={{
                    className: cx(fieldClass("model"), "w-full font-mono"),
                    maxLength: 80,
                    placeholder: t("modelHint"),
                    "aria-required": true,
                    "aria-invalid": err("model") ? true : undefined,
                    "aria-describedby": describe("model"),
                  }}
                />
                <ErrorLine field="model" />
              </div>
              <div className="flex flex-col gap-1.5">
                <FieldHead htmlFor={`${id}-seed`} label={t("seed")} optional help={help("seed")} />
                <input
                  id={`${id}-seed`}
                  className={cx(fieldClass("seed"), "font-mono")}
                  inputMode="numeric"
                  value={d.seed}
                  onChange={(e) => update({ seed: e.target.value })}
                  aria-invalid={err("seed") ? true : undefined}
                  aria-describedby={describe("seed", true)}
                />
                <p id={`${id}-seed-hint`} className="text-ink-muted text-[13px]">
                  {t("seedHint")}
                </p>
                <ErrorLine field="seed" />
              </div>
            </div>

            <div
              role="group"
              aria-labelledby={`${id}-params-label`}
              aria-describedby={`${id}-params-hint`}
              className="flex flex-col gap-2"
            >
              <FieldHead
                labelId={`${id}-params-label`}
                label={t("params")}
                optional
                help={help("params")}
              />
              <p id={`${id}-params-hint`} className="text-ink-muted text-[13px]">
                {t("paramsHint")}
              </p>
              {d.params.map((row, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    className="field w-2/5 font-mono text-sm"
                    aria-label={`${t("paramKey")} ${i + 1}`}
                    placeholder={t("paramKey")}
                    value={row.key}
                    onChange={(e) =>
                      update({
                        params: d.params.map((p, j) =>
                          j === i ? { ...p, key: e.target.value } : p,
                        ),
                      })
                    }
                  />
                  <input
                    className="field flex-1 font-mono text-sm"
                    aria-label={`${t("paramValue")} ${i + 1}`}
                    placeholder={t("paramValue")}
                    value={row.value}
                    onChange={(e) =>
                      update({
                        params: d.params.map((p, j) =>
                          j === i ? { ...p, value: e.target.value } : p,
                        ),
                      })
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-vien px-3"
                    aria-label={t("removeParam", { key: row.key || String(i + 1) })}
                    onClick={() => update({ params: d.params.filter((_, j) => j !== i) })}
                  >
                    <CloseIcon size={14} />
                  </button>
                </div>
              ))}
              <Button
                variant="vien"
                className="self-start text-sm"
                onClick={() => update({ params: [...d.params, { key: "", value: "" }] })}
              >
                {t("addParam")}
              </Button>
            </div>
          </div>

          <div className="grid gap-6">
            <h3 className="post-section">{t("sectionMore")}</h3>
            <div className="flex flex-col gap-1.5">
              <FieldHead
                htmlFor={`${id}-skills`}
                label={t("skills")}
                optional
                help={help("skills")}
              />
              <p id={`${id}-skills-hint`} className="text-ink-muted text-[13px]">
                {t("skillsHint")}
              </p>
              <SkillPicker
                id={`${id}-skills`}
                describedBy={`${id}-skills-hint`}
                skills={d.skills}
                newSkill={d.newSkill}
                onChange={(skills, newSkill) => update({ skills, newSkill })}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <FieldHead htmlFor={`${id}-tags`} label={t("tags")} optional help={help("tags")} />
              <TagInput
                id={`${id}-tags`}
                describedBy={`${id}-tags-hint`}
                tags={d.tags}
                onChange={(tags) => update({ tags })}
              />
              <p id={`${id}-tags-hint`} className="text-ink-muted text-[13px]">
                {t("tagsHint")}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <FieldHead
                labelId={`${id}-license-label`}
                label={t("license")}
                help={help("license")}
              />
              <div
                role="radiogroup"
                aria-labelledby={`${id}-license-label`}
                aria-describedby={`${id}-license-hint`}
                className="flex flex-wrap gap-2"
              >
                {(["cc-by-4.0", "cc0"] as const).map((l) => (
                  <label
                    key={l}
                    className="chip cursor-pointer has-[:checked]:border-[var(--color-ink)] has-[:checked]:bg-[var(--color-ink)] has-[:checked]:text-[var(--color-paper)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--color-tem)]"
                  >
                    <input
                      type="radio"
                      name="license"
                      value={l}
                      checked={d.license === l}
                      onChange={() => update({ license: l })}
                      className="sr-only"
                    />
                    {tlic(licenseKey(l))}
                  </label>
                ))}
              </div>
              <p id={`${id}-license-hint`} className="text-ink-muted text-[13px]">
                {t("licenseHint")}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="mt-5 grid items-start gap-10 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <div>
            <p className="brush mb-5 text-[26px]">{t("previewTitle")}</p>
            <PromptCard prompt={previewCard} preview sizes="320px" />
            <p className="text-ink-muted mt-4 font-mono text-[13px]">
              {t("previewNote", { serial: nextSerial })}
            </p>
          </div>
          <div className="min-w-0">
            <div className="print-box" data-label={td("print")}>
              <pre
                lang={d.lang}
                className="font-mono text-[15px] leading-[1.65] whitespace-pre-wrap"
              >
                {d.promptText}
              </pre>
              <p className="text-ink-muted mt-3 text-[13.5px]">
                {tl(d.lang)} · {d.model}
                {d.seed ? ` · seed ${d.seed}` : ""}
              </p>
            </div>
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              {d.params.filter((p) => p.key && p.value).length ? (
                <>
                  <dt className="text-ink-muted">{t("params")}</dt>
                  <dd className="font-mono">
                    {d.params
                      .filter((p) => p.key && p.value)
                      .map((p) => `${p.key} ${p.value}`)
                      .join(" · ")}
                  </dd>
                </>
              ) : null}
              {d.skills.length || d.newSkill ? (
                <>
                  <dt className="text-ink-muted">{t("skills")}</dt>
                  <dd>
                    {[
                      ...d.skills.map((s) => s.name),
                      ...(d.newSkill ? [d.newSkill.name] : []),
                    ].join(", ")}
                  </dd>
                </>
              ) : null}
              {d.tags.length ? (
                <>
                  <dt className="text-ink-muted">{t("tags")}</dt>
                  <dd className="font-mono">{d.tags.map((x) => `#${x}`).join(" ")}</dd>
                </>
              ) : null}
              <dt className="text-ink-muted">{t("license")}</dt>
              <dd>{tlic(licenseKey(d.license))}</dd>
            </dl>
            {publishError ? (
              <p role="alert" className="border-ink mt-6 border p-3">
                {publishError}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      <div className="border-ink mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
        {step > 1 ? (
          <Button variant="vien" onClick={() => setStep((s) => (s - 1) as 1 | 2)}>
            {t("back")}
          </Button>
        ) : (
          <span />
        )}
        {step < 3 ? (
          <Button variant="muc" onClick={next}>
            {t("next")}
          </Button>
        ) : (
          <Button variant="son" onClick={() => void publish()} pending={publishing}>
            {publishing ? t("publishing") : t("publish")}
          </Button>
        )}
      </div>
    </div>
  );
}
