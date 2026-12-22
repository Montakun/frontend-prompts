"use client";

import { Button } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useId, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import { FEEDBACK_KINDS, FEEDBACK_LIMITS, type FeedbackKind } from "@/server/api-types";
import { FieldHead } from "./post/field-head";

/** The backend takes only a path on this site; anything else is dropped, not an error. */
const pagePath = (from: string | undefined) =>
  from && from.length <= 300 && /^\/(?![/\\])[^\s\\]*$/.test(from) ? from : undefined;

/** POST /feedback. Insults come back as 400 abusive_language with the words, to reword. */
export function FeedbackForm({ from }: { from?: string }) {
  const t = useTranslations("feedback");
  const router = useRouter();
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [kind, setKind] = useState<FeedbackKind>("bug");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const page = pagePath(from);

  function fail(text: string) {
    setError(text);
    setState("idle");
    field.current?.focus();
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = message.trim();
    if (text.length < FEEDBACK_LIMITS.min) return fail(t("tooShort", { min: FEEDBACK_LIMITS.min }));
    setError("");
    setState("sending");
    try {
      await api("/feedback", { body: { kind, message: text, ...(page ? { page } : {}) } });
      setMessage("");
      setState("sent");
    } catch (err) {
      if (!(err instanceof ApiError)) return fail(t("error"));
      if (err.status === 401) return router.push("/sign-in");
      const details = err.details as { reason?: string; words?: string[] } | undefined;
      if (details?.reason === "abusive_language")
        return fail(t("abusive", { words: (details.words ?? []).join(", ") }));
      fail(t(err.status === 429 ? "tooMany" : "error"));
    }
  }

  if (state === "sent")
    return (
      <div className="mt-8 max-w-[640px]">
        <p role="status" className="text-lg font-semibold">
          {t("sent")}
        </p>
        <p className="text-ink-muted mt-1">{t("sentNext")}</p>
        <Button variant="vien" className="mt-6" onClick={() => setState("idle")}>
          {t("another")}
        </Button>
      </div>
    );

  return (
    <form onSubmit={send} className="mt-8 flex max-w-[640px] flex-col gap-6" noValidate>
      <div role="radiogroup" aria-labelledby={`${id}-kind`} className="flex flex-col gap-2">
        <FieldHead labelId={`${id}-kind`} label={t("kind")} required />
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          {FEEDBACK_KINDS.map((k) => (
            <label key={k} className="flex min-h-11 cursor-pointer items-center gap-2.5">
              <input
                type="radio"
                name="kind"
                value={k}
                checked={kind === k}
                onChange={() => setKind(k)}
                className="accent-ink h-4 w-4"
              />
              {t(`kind_${k}`)}
            </label>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <FieldHead
          htmlFor={`${id}-message`}
          label={t("message")}
          required
          help={{ text: t("help"), example: t("example") }}
        />
        <textarea
          ref={field}
          id={`${id}-message`}
          className="field min-h-40"
          value={message}
          maxLength={FEEDBACK_LIMITS.max}
          placeholder={t(`placeholder_${kind}`)}
          onChange={(e) => {
            setMessage(e.target.value);
            setError("");
          }}
          aria-required
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
        />
        <p id={`${id}-hint`} className="text-ink-muted text-[13px]">
          {t("polite")}
        </p>
        {error ? (
          <p id={`${id}-error`} role="alert" className="post-error">
            {error}
          </p>
        ) : null}
      </div>
      {page ? (
        <p className="text-ink-muted text-sm break-all">
          {t("page")} <span className="font-mono text-[13px]">{page}</span>
        </p>
      ) : null}
      <Button type="submit" variant="son" className="self-start" pending={state === "sending"}>
        {t("send")}
      </Button>
    </form>
  );
}
