"use client";

import { Button } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import type { Viewer } from "@/server/api-types";

/**
 * Under "Open in Montakun Video" until it opens: says so, and offers to tell the person by e-mail
 * (MON-128). `news` is undefined on a backend that cannot remember the wish yet.
 */
export function VideoSoon({
  id,
  signedIn,
  news,
}: {
  id: string;
  signedIn: boolean;
  news?: boolean;
}) {
  const t = useTranslations("videoSoon");
  const [wanted, setWanted] = useState(news);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<"" | "error" | "signIn">("");

  async function set(videoNews: boolean) {
    setBusy(true);
    setError("");
    try {
      const { viewer } = await api<{ viewer: Viewer }>("/me", {
        method: "PATCH",
        body: { videoNews },
      });
      setWanted(viewer.videoNews);
    } catch (e) {
      setError(e instanceof ApiError && e.status === 401 ? "signIn" : "error");
    } finally {
      setBusy(false);
    }
  }

  const signIn = (
    <Link href="/sign-in" className="underline underline-offset-[3px]">
      {t("signIn")}
    </Link>
  );
  return (
    <div id={id} className="mt-3 flex flex-col items-start gap-3 text-sm">
      <p role="status" className="text-ink-muted">
        {wanted ? t("willTell") : t("soon")}
      </p>
      {!signedIn ? (
        signIn
      ) : wanted === undefined ? null : wanted ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => void set(false)}
          className="underline underline-offset-[3px]"
        >
          {t("dontTell")}
        </button>
      ) : (
        <Button variant="vien" className="text-sm" pending={busy} onClick={() => void set(true)}>
          {t("tell")}
        </Button>
      )}
      {error ? <p role="alert">{error === "signIn" ? signIn : t("error")}</p> : null}
    </div>
  );
}
