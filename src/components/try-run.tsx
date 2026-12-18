"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";

interface Run {
  id: string;
  kind: "image" | "video";
  status: "running" | "done" | "failed";
  model: string;
  resultUrl?: string;
  error?: string;
  progress?: number | null;
}

/**
 * "Try it": runs an image or video prompt on the system model for 1 Credit
 * (POST /prompts/:id/try-run; video results are polled from /try-runs/:id).
 */
export function TryRun({
  promptId,
  kind,
  signedIn,
}: {
  promptId: string;
  kind: "image" | "video";
  signedIn: boolean;
}) {
  const t = useTranslations("tryRun");
  const router = useRouter();
  const [run, setRun] = useState<Run | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // null until known; false when the server has no real model for this kind yet.
  const [available, setAvailable] = useState<boolean | null>(null);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    api<{ image: boolean; video: boolean }>("/try-runs/support")
      .then((s) => setAvailable(s[kind]))
      .catch(() => setAvailable(true));
  }, [kind]);

  function poll(id: string) {
    timer.current = setTimeout(async () => {
      try {
        const r = await api<Run>(`/try-runs/${id}`);
        setRun(r);
        if (r.status === "running") poll(id);
        else setBusy(false);
      } catch {
        setBusy(false);
        setError(t("errors.generic"));
      }
    }, 4000);
  }

  async function start() {
    if (!signedIn) return router.push("/sign-in");
    clearTimeout(timer.current);
    setBusy(true);
    setError(null);
    setRun(null);
    try {
      const r = await api<Run>(`/prompts/${promptId}/try-run`, { method: "POST" });
      setRun(r);
      if (r.status === "running") poll(r.id);
      else setBusy(false);
    } catch (e) {
      setBusy(false);
      if (e instanceof ApiError && e.status === 401) return router.push("/sign-in");
      if (e instanceof ApiError && e.status === 402) return setError(t("errors.noCredit"));
      if (e instanceof ApiError && e.status === 429) return setError(t("errors.busy"));
      if (e instanceof ApiError && e.status === 503) {
        setAvailable(false);
        return;
      }
      setError(t("errors.generic"));
    }
  }

  if (available === false)
    return (
      <section className="mt-6 border border-dashed p-4" aria-live="polite">
        <h2 className="text-sm font-semibold">{t("title")}</h2>
        <p className="mt-1 text-xs opacity-70">{t("errors.unavailable")}</p>
      </section>
    );

  return (
    <section className="mt-6 border border-dashed p-4" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">{t("title")}</h2>
          <p className="mt-1 text-xs opacity-70">
            {t(kind === "video" ? "hintVideo" : "hintImage")}
          </p>
        </div>
        <button
          type="button"
          onClick={start}
          disabled={busy || available === null}
          aria-busy={busy || undefined}
          className="btn btn-son px-4 text-sm"
        >
          {busy ? t("running") : run ? t("again") : t("cta")}
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {run?.status === "failed" ? (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {t("errors.failed")}
        </p>
      ) : null}
      {run?.status === "running" ? (
        <p className="mt-3 text-sm">{t("progress", { progress: run.progress ?? 0 })}</p>
      ) : null}
      {run?.status === "done" && run.resultUrl ? (
        <figure className="mt-4">
          {run.kind === "video" ? (
            <video
              src={run.resultUrl}
              controls
              playsInline
              className="max-h-[520px] w-full bg-black"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- inline data URL, not optimizable
            <img
              src={run.resultUrl}
              alt={t("resultAlt")}
              className="max-h-[520px] w-full object-contain"
            />
          )}
          <figcaption className="mt-2 text-xs opacity-70">
            {t("caption", { model: run.model })}
          </figcaption>
        </figure>
      ) : null}
    </section>
  );
}
