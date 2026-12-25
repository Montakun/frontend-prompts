"use client";

import { Button } from "@montakun/ui";
import { useFormatter, useTranslations } from "next-intl";
import { useId, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import type { TrialSummary, TrialVerdict } from "@/server/api-types";
import { FieldHead } from "./post/field-head";
import { ModelPicker } from "./post/model-picker";

const VERDICTS: readonly TrialVerdict[] = ["works", "outdated"];

/**
 * "Last tried: date, model" with the "Still works / No longer works" reports. The date is always
 * a real run (a member's report or a try-it run on the site); without one the box says so.
 */
export function LastTried({
  promptId,
  promptModel,
  initial,
  signedIn,
}: {
  promptId: string;
  /** Offered as the first answer to "which model did you use?". */
  promptModel: string;
  initial: TrialSummary;
  signedIn: boolean;
}) {
  const t = useTranslations("lastTried");
  const format = useFormatter();
  const router = useRouter();
  const id = useId();
  const [trials, setTrials] = useState(initial);
  const [asking, setAsking] = useState<TrialVerdict | null>(null);
  const [model, setModel] = useState(promptModel);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<"badModel" | "slowDown" | "error" | null>(null);
  const { lastTried: last, mine } = trials;

  function ask(verdict: TrialVerdict) {
    if (!signedIn) return router.push("/sign-in");
    setError(null);
    setModel(mine?.model ?? promptModel);
    setAsking(asking === verdict ? null : verdict);
  }

  async function save(init: { method?: string; body?: unknown }) {
    setBusy(true);
    setError(null);
    try {
      setTrials(await api<TrialSummary>(`/prompts/${promptId}/trial`, init));
      setAsking(null);
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      if (status === 401) return router.push("/sign-in");
      setError(status === 400 ? "badModel" : status === 429 ? "slowDown" : "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby={`${id}-label`} className="border-rule mt-5 border-y py-4 text-sm">
      <div aria-live="polite">
        <h2 id={`${id}-label`} className="inline font-semibold">
          {t("label")}
          {last ? ": " : null}
        </h2>
        {last ? (
          <>
            <time dateTime={last.at}>
              {format.dateTime(new Date(last.at), { dateStyle: "medium" })}
            </time>
            {", "}
            {/* Workers AI names are paths (@cf/google/gemma…): the last part is the model. */}
            <span className="font-mono text-[13.5px] break-words">
              {last.source === "site" ? last.model.split("/").pop() : last.model}
            </span>
          </>
        ) : null}
        <p className="text-ink-muted mt-1">
          {!last
            ? t("never")
            : last.source === "member" && last.verdict
              ? t(`member_${last.verdict}`)
              : t("site")}
        </p>
      </div>

      <div
        role="group"
        aria-labelledby={`${id}-ask`}
        className="mt-3 flex flex-wrap items-center gap-2"
      >
        <span id={`${id}-ask`} className="mr-1 max-sm:w-full">
          {t("ask")}
        </span>
        {VERDICTS.map((v) => (
          <button
            key={v}
            type="button"
            className="chip chip-sm"
            aria-pressed={(asking ?? mine?.verdict) === v}
            aria-label={t(`${v}Count`, { count: trials[v] })}
            onClick={() => ask(v)}
            disabled={busy}
          >
            {t(v)}
            {trials[v] ? <b className="font-mono">{format.number(trials[v])}</b> : null}
          </button>
        ))}
      </div>

      {asking ? (
        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (model.trim()) void save({ body: { verdict: asking, model: model.trim() } });
          }}
        >
          <FieldHead
            htmlFor={`${id}-model`}
            label={t("modelLabel")}
            required
            help={{ text: t("modelHelp"), example: "Midjourney v7" }}
          />
          <div className="mt-1.5">
            <ModelPicker
              id={`${id}-model`}
              value={model}
              onChange={setModel}
              inputProps={{
                className: "field h-11 w-full font-mono",
                maxLength: 80,
                "aria-required": true,
              }}
            />
          </div>
          <div className="mt-3 flex gap-2.5">
            <Button type="submit" variant="muc" pending={busy} disabled={!model.trim()}>
              {t("send")}
            </Button>
            <Button variant="vien" onClick={() => setAsking(null)}>
              {t("cancel")}
            </Button>
          </div>
        </form>
      ) : mine ? (
        <p className="text-ink-muted mt-3">
          {t(`mine_${mine.verdict}`, { model: mine.model })}{" "}
          <button
            type="button"
            className="text-ink underline underline-offset-[3px]"
            onClick={() => save({ method: "DELETE" })}
            disabled={busy}
          >
            {t("takeBack")}
          </button>
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3">
          {t(error)}
        </p>
      ) : null}
    </section>
  );
}
