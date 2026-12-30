"use client";

import { cx, HeartIcon } from "@montakun/ui";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { track } from "@/lib/analytics";
import { api, ApiError } from "@/lib/api";

const pageOpenedAt = typeof performance !== "undefined" ? performance.now() : 0;

/** Optimistic like toggle. Sends dwell time; the backend weighs fast likes lower (Cách tính §9). */
export function LikeButton({
  promptId,
  initialCount,
  initialLiked,
  signedIn,
  variant = "inline",
}: {
  promptId: string;
  initialCount: number;
  initialLiked: boolean;
  signedIn: boolean;
  variant?: "inline" | "button";
}) {
  const t = useTranslations("ticket");
  const format = useFormatter();
  const router = useRouter();
  const [state, setState] = useState({ liked: initialLiked, count: initialCount });
  const [pending, start] = useTransition();
  const n = format.number(state.count);

  function toggle() {
    if (!signedIn) {
      router.push("/sign-in");
      return;
    }
    const prev = state;
    setState({ liked: !prev.liked, count: prev.count + (prev.liked ? -1 : 1) });
    start(async () => {
      try {
        const body = await api<{ liked: boolean; likeCount: number }>(`/prompts/${promptId}/like`, {
          method: "POST",
          body: { dwellMs: Math.round(performance.now() - pageOpenedAt) },
        });
        setState({ liked: body.liked, count: body.likeCount });
        if (body.liked) track("like", { prompt_id: promptId });
      } catch (e) {
        setState(prev);
        if (e instanceof ApiError && e.status === 401) router.push("/sign-in");
      }
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={state.liked}
      aria-label={state.liked ? t("unlike", { count: n }) : t("like", { count: n })}
      className={cx(
        "relative z-[2] inline-flex items-center gap-1.5 font-medium",
        variant === "button" ? "btn btn-vien" : "-mr-1 min-h-8 px-1 text-sm",
      )}
    >
      {/* Son only colours the shape; the number stays ink (small son text fails contrast). */}
      <HeartIcon
        size={variant === "button" ? 16 : 14}
        filled={state.liked}
        className={cx("like-heart", state.liked && "text-son")}
        data-on={state.liked || undefined}
      />
      {n}
    </button>
  );
}
