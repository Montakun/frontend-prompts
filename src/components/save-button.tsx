"use client";

import { BookmarkIcon } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { track } from "@/lib/analytics";
import { api, ApiError } from "@/lib/api";

/** Optimistic save toggle (POST /prompts/:id/save). */
export function SaveButton({
  promptId,
  initialSaved,
  signedIn,
  compact = false,
}: {
  promptId: string;
  initialSaved: boolean;
  signedIn: boolean;
  /** Icon only (the label stays as aria-label and title). */
  compact?: boolean;
}) {
  const t = useTranslations("detail");
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [pending, start] = useTransition();

  function toggle() {
    if (!signedIn) return router.push("/sign-in");
    const prev = saved;
    setSaved(!prev);
    start(async () => {
      try {
        const r = await api<{ saved: boolean }>(`/prompts/${promptId}/save`, { method: "POST" });
        setSaved(r.saved);
        if (r.saved) track("save", { prompt_id: promptId });
      } catch (e) {
        setSaved(prev);
        if (e instanceof ApiError && e.status === 401) router.push("/sign-in");
      }
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={saved}
      aria-label={saved ? t("unsaveLabel") : t("saveLabel")}
      title={compact ? (saved ? t("saved") : t("save")) : undefined}
      className={compact ? "btn btn-vien px-3 text-sm" : "btn btn-vien px-3.5 text-sm"}
    >
      <BookmarkIcon filled={saved} />
      {compact ? null : saved ? t("saved") : t("save")}
    </button>
  );
}
