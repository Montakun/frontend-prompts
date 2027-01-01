"use client";

import { Button, FlagIcon } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import { REPORT_REASONS, type ReportReason } from "@/server/api-types";
import { Dialog } from "./dialog";

/** Report a prompt, a blog post or a comment with a reason (UC-PR-05). One report per person each (409). */
export function ReportButton({
  promptId,
  serial = "",
  articleId,
  commentId,
  signedIn,
  compact = false,
}: {
  signedIn: boolean;
  /** Icon only (the label stays as aria-label and title). */
  compact?: boolean;
} & (
  | { promptId: string; serial: string; articleId?: undefined; commentId?: undefined }
  | { articleId: string; promptId?: undefined; serial?: undefined; commentId?: undefined }
  | { commentId: string; promptId?: undefined; serial?: undefined; articleId?: undefined }
)) {
  const t = useTranslations("report");
  const td = useTranslations("detail");
  const router = useRouter();
  const id = useId();
  const what = commentId ? "Comment" : articleId ? "Article" : "";
  const target = commentId
    ? `/comments/${commentId}`
    : articleId
      ? `/articles/${articleId}`
      : `/prompts/${promptId}`;
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [note, setNote] = useState("");
  const [state, setState] = useState<
    "idle" | "sending" | "sent" | "already" | "slowDown" | "error"
  >("idle");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return;
    setState("sending");
    try {
      await api(`${target}/report`, {
        body: { reason, ...(note.trim() ? { note: note.trim() } : {}) },
      });
      setState("sent");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return router.push("/sign-in");
      const status = err instanceof ApiError ? err.status : 0;
      setState(status === 409 ? "already" : status === 429 ? "slowDown" : "error");
    }
  }

  return (
    <>
      <button
        type="button"
        className={
          commentId
            ? "text-ink-muted hover:text-ink grid h-9 w-9 shrink-0 place-items-center"
            : compact
              ? "btn btn-vien px-3 text-sm"
              : "btn btn-vien px-3.5 text-sm"
        }
        onClick={() => (signedIn ? setOpen(true) : router.push("/sign-in"))}
        aria-label={signedIn ? t(`open${what}`) : t("signIn")}
        title={compact || commentId ? td("report") : undefined}
      >
        <FlagIcon />
        {compact || commentId ? null : td("report")}
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        labelledBy={`${id}-title`}
        closeLabel={t("cancel")}
        small
      >
        <h2 id={`${id}-title`} className="font-display pr-12 text-[26px] font-extrabold">
          {what ? t(`title${what}`) : t("title", { serial })}
        </h2>
        {state === "sent" || state === "already" ? (
          <p role="status" className="mt-4">
            {state === "sent" ? t("sent") : t(`already${what}`)}
          </p>
        ) : (
          <form onSubmit={send} className="mt-3 flex flex-col gap-4">
            <p className="text-ink-muted text-sm">{t(`intro${what}`)}</p>
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 font-semibold">{t("reason")}</legend>
              {REPORT_REASONS.map((r) => (
                <label key={r} className="flex min-h-9 cursor-pointer items-center gap-2.5">
                  <input
                    type="radio"
                    name="reason"
                    value={r}
                    checked={reason === r}
                    onChange={() => setReason(r)}
                    required
                    className="accent-ink h-4 w-4"
                  />
                  {t(r)}
                </label>
              ))}
            </fieldset>
            <label className="flex flex-col gap-1.5">
              <span className="font-semibold">{t("note")}</span>
              <textarea
                className="field min-h-20"
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            {state === "error" || state === "slowDown" ? (
              <p role="alert" className="text-sm">
                {t(state)}
              </p>
            ) : null}
            <div className="flex gap-2.5">
              <Button type="submit" variant="muc" pending={state === "sending"} disabled={!reason}>
                {t("send")}
              </Button>
              <Button variant="vien" onClick={() => setOpen(false)}>
                {t("cancel")}
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}
