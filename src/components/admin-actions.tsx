"use client";

import { Button } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { inAction, useAction } from "@/lib/use-action";
import { useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";

type Action = "approve" | "hide" | "remove" | "restore";

/** Moderation actions for one queued prompt, blog post or comment. All need a note for the audit log. */
export function AdminActions({
  promptId,
  articleId,
  commentId,
  authorId,
  status,
  reported = false,
}: {
  authorId: string;
  status: string;
  /** Open reports: a published prompt that is fine can be kept, which closes them. */
  reported?: boolean;
} & (
  | { promptId: string; articleId?: undefined; commentId?: undefined }
  | { articleId: string; promptId?: undefined; commentId?: undefined }
  | { commentId: string; promptId?: undefined; articleId?: undefined }
)) {
  const t = useTranslations("admin");
  const ts = useTranslations("status");
  const target = commentId
    ? `/admin/comments/${commentId}`
    : articleId
      ? `/admin/articles/${articleId}`
      : `/admin/prompts/${promptId}`;
  const router = useRouter();
  const id = useId();
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const action = useAction();
  const busy = action.pending;

  function run(key: string, fn: () => Promise<string>) {
    if (!note.trim()) {
      setMsg(t("noteRequired"));
      return;
    }
    action.run(key, async () => {
      try {
        const m = await fn();
        inAction(() => {
          setMsg(m);
          router.refresh();
        });
      } catch {
        setMsg(t("error"));
      }
    });
  }

  const act = (a: Action) =>
    run(a, async () => {
      const r = await api<{ status: string }>(`${target}/action`, {
        body: { action: a, note: note.trim() },
      });
      return t("done", { status: statusLabel(r.status) });
    });
  const statusLabel = (s: string) =>
    ["draft", "pending_review", "published", "hidden", "removed"].includes(s)
      ? ts(s as "published")
      : s;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={`${id}-note`} className="text-sm font-semibold">
        {t("note")}
      </label>
      <input
        id={`${id}-note`}
        className="field"
        value={note}
        placeholder={t("notePlaceholder")}
        onChange={(e) => setNote(e.target.value)}
        maxLength={500}
      />
      <div className="flex flex-wrap gap-2">
        {(status !== "published" && !commentId) || reported ? (
          <Button
            variant="muc"
            disabled={busy}
            pending={action.busy("approve")}
            onClick={() => act("approve")}
          >
            {t(status === "published" || commentId ? "keep" : "approve")}
          </Button>
        ) : null}
        {status !== "hidden" || (commentId && reported) ? (
          <Button
            variant="vien"
            disabled={busy}
            pending={action.busy("hide")}
            onClick={() => act("hide")}
          >
            {t("hide")}
          </Button>
        ) : null}
        {status !== "removed" && !commentId ? (
          <Button
            variant="vien"
            disabled={busy}
            pending={action.busy("remove")}
            onClick={() => act("remove")}
          >
            {t("remove")}
          </Button>
        ) : null}
        {(status === "hidden" && !(commentId && reported)) || status === "removed" ? (
          <Button
            variant="vien"
            disabled={busy}
            pending={action.busy("restore")}
            onClick={() => act("restore")}
          >
            {t("restore")}
          </Button>
        ) : null}
        <Button
          variant="vien"
          disabled={busy}
          pending={action.busy("ban")}
          onClick={() =>
            run("ban", async () => {
              const r = await api<{ status: string }>(`/admin/users/${authorId}/action`, {
                body: { action: "ban", note: note.trim() },
              });
              return t("done", { status: r.status });
            })
          }
        >
          {t("ban")}
        </Button>
        {promptId ? (
          <Button
            variant="vien"
            disabled={busy}
            pending={action.busy("revoke")}
            onClick={() =>
              run("revoke", async () => {
                const r = await api<{ revoked: number; clawedBack: number }>(
                  "/admin/credit/revoke",
                  {
                    body: { promptId, note: note.trim() },
                  },
                );
                return t("revoked", { revoked: r.revoked, clawedBack: r.clawedBack });
              })
            }
          >
            {t("revoke")}
          </Button>
        ) : null}
      </div>
      <p role="status" className="min-h-5 text-sm">
        {msg}
      </p>
    </div>
  );
}

/** app_settings editor: one field per key; numbers stay numbers, objects are JSON. */
export function AdminSettingsForm({ initial }: { initial: Record<string, unknown> }) {
  const t = useTranslations("admin");
  const [values, setValues] = useState(() =>
    Object.fromEntries(
      Object.entries(initial).map(([k, v]) => [
        k,
        typeof v === "object" ? JSON.stringify(v) : String(v),
      ]),
    ),
  );
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setState("saving");
    try {
      const body: Record<string, unknown> = {};
      for (const [k, raw] of Object.entries(values)) {
        const orig = initial[k];
        body[k] =
          typeof orig === "number" ? Number(raw) : typeof orig === "object" ? JSON.parse(raw) : raw;
      }
      await api("/admin/settings", { method: "PATCH", body });
      setState("saved");
    } catch {
      setState("error");
    }
  }

  return (
    <form onSubmit={save} className="flex max-w-[640px] flex-col gap-4">
      {Object.keys(values).map((k) => (
        <label key={k} className="flex flex-col gap-1.5">
          <span className="font-mono text-sm">{k}</span>
          <input
            className="field font-mono"
            inputMode={typeof initial[k] === "number" ? "decimal" : undefined}
            value={values[k]}
            onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
          />
        </label>
      ))}
      <div className="flex items-center gap-4">
        <Button type="submit" variant="son" pending={state === "saving"}>
          {t("settingsSave")}
        </Button>
        <p role="status" className="text-sm">
          {state === "saved" ? t("settingsSaved") : state === "error" ? t("settingsError") : ""}
        </p>
      </div>
    </form>
  );
}
