"use client";

import { Avatar, Button, TrashIcon } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import { PROFILE_LIMITS } from "@/lib/post-form";
import { uploadFile } from "@/lib/upload";
import type { Profile, PromptLang, Viewer } from "@/server/api-types";

const HANDLE = /^[a-z0-9_]{3,24}$/;

/** Edit profile (PATCH /me) and delete the account (DELETE /me, type the handle to confirm). */
export function SettingsForm({ viewer, profile }: { viewer: Viewer; profile: Profile | null }) {
  const t = useTranslations("settings");
  const router = useRouter();
  const tl = useTranslations("lang");
  const id = useId();
  const [form, setForm] = useState({
    handle: viewer.handle,
    displayName: viewer.displayName,
    bio: profile?.bio ?? "",
    links: profile?.links?.length ? profile.links : [{ label: "", url: "" }],
    avatarUrl: viewer.avatarUrl ?? profile?.avatarUrl ?? "",
    coverUrl: profile?.coverUrl ?? "",
    locale: viewer.locale,
  });
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [handleError, setHandleError] = useState("");
  const [uploading, setUploading] = useState<"" | "avatar" | "cover">("");
  const [imgError, setImgError] = useState("");
  const [confirm, setConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setState("idle");
  };

  async function pick(kind: "avatar" | "cover", file: File | undefined) {
    if (!file) return;
    setImgError("");
    if (!file.type.startsWith("image/")) return;
    if (file.size > PROFILE_LIMITS[kind]) {
      setImgError(t("imageTooBig", { max: formatBytes(PROFILE_LIMITS[kind]) }));
      return;
    }
    setUploading(kind);
    try {
      const ticket = await uploadFile(file, kind);
      set(kind === "avatar" ? "avatarUrl" : "coverUrl", ticket.publicUrl);
    } catch {
      setImgError(t("error"));
    } finally {
      setUploading("");
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setHandleError("");
    if (!HANDLE.test(form.handle)) {
      setHandleError(t("handleInvalid"));
      return;
    }
    setState("saving");
    try {
      await api("/me", {
        method: "PATCH",
        body: {
          handle: form.handle,
          displayName: form.displayName.trim(),
          bio: form.bio.trim(),
          links: form.links.filter((l) => l.url.trim()),
          avatarUrl: form.avatarUrl || undefined,
          coverUrl: form.coverUrl || undefined,
          locale: form.locale,
        },
      });
      setState("saved");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setHandleError(t("handleTaken"));
      setState("error");
    }
  }

  async function remove(e: React.FormEvent) {
    e.preventDefault();
    setDeleteError("");
    if (confirm !== viewer.handle) {
      setDeleteError(t("deleteError"));
      return;
    }
    setDeleting(true);
    try {
      await api("/me", { method: "DELETE", body: { confirmHandle: confirm } });
      router.replace("/");
      router.refresh();
    } catch {
      setDeleteError(t("deleteError"));
      setDeleting(false);
    }
  }

  return (
    <>
      <form onSubmit={save} className="mt-8 flex max-w-[640px] flex-col gap-6" noValidate>
        <h2 className="font-display text-2xl font-extrabold">{t("profile")}</h2>

        <div className="flex flex-wrap items-center gap-5">
          <Avatar name={form.displayName || viewer.handle} src={form.avatarUrl} size={72} />
          <div className="flex flex-col gap-2">
            <span className="font-semibold">{t("avatar")}</span>
            <label
              className="btn btn-vien min-h-10 cursor-pointer text-sm"
              aria-busy={uploading === "avatar" || undefined}
            >
              {uploading === "avatar" ? t("uploading") : t("upload")}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => void pick("avatar", e.target.files?.[0])}
              />
            </label>
          </div>
          <div className="flex flex-col gap-2">
            <span className="font-semibold">{t("cover")}</span>
            <div className="flex gap-2">
              <label
                className="btn btn-vien min-h-10 cursor-pointer text-sm"
                aria-busy={uploading === "cover" || undefined}
              >
                {uploading === "cover" ? t("uploading") : t("upload")}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(e) => void pick("cover", e.target.files?.[0])}
                />
              </label>
              {form.coverUrl ? (
                <Button
                  variant="vien"
                  className="min-h-10 text-sm"
                  onClick={() => set("coverUrl", "")}
                >
                  {t("remove")}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
        {imgError ? (
          <p role="alert" className="text-sm">
            {imgError}
          </p>
        ) : null}

        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">{t("handle")}</span>
          <span className="border-ink bg-paper-raised flex items-center border">
            <span className="text-ink-muted pl-3 font-mono">@</span>
            <input
              className="min-h-11 flex-1 bg-transparent px-1 font-mono outline-none"
              value={form.handle}
              onChange={(e) => set("handle", e.target.value.toLowerCase())}
              aria-invalid={handleError ? true : undefined}
              aria-describedby={`${id}-handle`}
              autoComplete="username"
              maxLength={24}
              required
            />
          </span>
          <span id={`${id}-handle`} className="text-ink-muted text-[13px]">
            {handleError || t("handleHint")}
          </span>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">{t("displayName")}</span>
          <input
            className="field"
            value={form.displayName}
            onChange={(e) => set("displayName", e.target.value)}
            maxLength={60}
            autoComplete="name"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">{t("bio")}</span>
          <textarea
            className="field min-h-24"
            value={form.bio}
            maxLength={280}
            onChange={(e) => set("bio", e.target.value)}
          />
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 font-semibold">{t("links")}</legend>
          {form.links.map((l, i) => (
            <div key={i} className="flex gap-2">
              <input
                className="field w-1/3"
                aria-label={`${t("linkLabel")} ${i + 1}`}
                placeholder={t("linkLabel")}
                value={l.label}
                onChange={(e) =>
                  set(
                    "links",
                    form.links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)),
                  )
                }
              />
              <input
                className="field flex-1"
                type="url"
                aria-label={`${t("linkUrl")} ${i + 1}`}
                placeholder="https://"
                value={l.url}
                onChange={(e) =>
                  set(
                    "links",
                    form.links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)),
                  )
                }
              />
              <button
                type="button"
                className="btn btn-vien px-3"
                aria-label={t("removeLink", { n: i + 1 })}
                onClick={() =>
                  set(
                    "links",
                    form.links.filter((_, j) => j !== i),
                  )
                }
              >
                <TrashIcon />
              </button>
            </div>
          ))}
          {form.links.length < 5 ? (
            <Button
              variant="vien"
              className="self-start text-sm"
              onClick={() => set("links", [...form.links, { label: "", url: "" }])}
            >
              {t("addLink")}
            </Button>
          ) : null}
        </fieldset>

        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">{t("locale")}</span>
          <select
            className="field"
            value={form.locale}
            onChange={(e) => set("locale", e.target.value as PromptLang)}
          >
            <option value="en">English</option>
            <option value="vi" lang="vi">
              Tiếng Việt
            </option>
          </select>
          <span className="sr-only">{tl(form.locale)}</span>
        </label>

        <div className="flex items-center gap-4">
          <Button
            type="submit"
            variant="son"
            pending={state === "saving"}
            disabled={Boolean(uploading)}
          >
            {state === "saving" ? t("saving") : t("save")}
          </Button>
          <p role="status" className="text-sm">
            {state === "saved" ? t("saved") : state === "error" ? t("error") : ""}
          </p>
        </div>
      </form>

      <form
        onSubmit={remove}
        className="border-ink mt-16 flex max-w-[640px] flex-col gap-3 border-t-2 border-dashed pt-8"
      >
        <h2 className="font-display text-2xl font-extrabold">{t("danger")}</h2>
        <p className="text-ink-muted">{t("dangerIntro")}</p>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">{t("confirmLabel", { handle: viewer.handle })}</span>
          <input
            className="field font-mono"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="off"
            aria-invalid={deleteError ? true : undefined}
          />
        </label>
        {deleteError ? (
          <p role="alert" className="text-sm">
            {deleteError}
          </p>
        ) : null}
        <Button
          type="submit"
          variant="muc"
          className="self-start"
          pending={deleting}
          disabled={confirm !== viewer.handle}
        >
          {deleting ? t("deleting") : t("deleteButton")}
        </Button>
      </form>
    </>
  );
}
