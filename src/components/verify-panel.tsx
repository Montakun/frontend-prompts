"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Verification {
  verdict: "valid" | "invalid" | "error";
  reasons: string[];
  summary: string;
  model: string;
  checkedAt: string;
}

/**
 * Author-only: the system model's check of this shared prompt, with its reasons
 * (GET /prompts/:id/verification, POST /prompts/:id/verify). A published prompt that was
 * never checked is checked on first view, right after sharing.
 */
export function VerifyPanel({
  promptId,
  autoCheck,
  held = false,
}: {
  promptId: string;
  autoCheck: boolean;
  /** Waiting in the review queue: say so next to an "invalid" verdict. */
  held?: boolean;
}) {
  const t = useTranslations("verify");
  const [v, setV] = useState<Verification | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    api<{ verification: Verification | null }>(`/prompts/${promptId}/verification`)
      .then((r) => {
        if (!live) return;
        setV(r.verification);
        if (!r.verification && autoCheck) void check();
      })
      .catch(() => live && setV(null));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per prompt
  }, [promptId]);

  async function check() {
    setBusy(true);
    setFailed(false);
    try {
      const r = await api<{ verification: Verification }>(`/prompts/${promptId}/verify`, {
        method: "POST",
      });
      setV(r.verification);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const tone =
    v?.verdict === "valid" ? "text-green-800" : v?.verdict === "invalid" ? "text-red-700" : "";
  return (
    <section className="mt-6 border border-dashed p-4" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">{t("title")}</h2>
          <p className="mt-1 text-xs opacity-70">{t("hint")}</p>
        </div>
        <button
          type="button"
          onClick={check}
          disabled={busy}
          aria-busy={busy || undefined}
          className="btn btn-vien px-3.5 text-sm"
        >
          {busy ? t("checking") : v ? t("recheck") : t("check")}
        </button>
      </div>
      {v ? (
        <div className="mt-3 text-sm">
          <p className={`font-semibold ${tone}`}>{t(`verdict.${v.verdict}`)}</p>
          {v.verdict === "invalid" && held ? <p className="mt-1">{t("held")}</p> : null}
          {v.summary ? <p className="mt-1">{v.summary}</p> : null}
          {v.reasons.length ? (
            <ul className="mt-2 list-disc pl-5">
              {v.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : v === null ? (
        <p className="mt-3 text-sm opacity-70">{t("none")}</p>
      ) : null}
      {failed ? (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {t("failed")}
        </p>
      ) : null}
    </section>
  );
}
