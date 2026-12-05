"use client";

import { cx, HeartIcon } from "@montaku/ui";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";

const pageOpenedAt = typeof performance !== "undefined" ? performance.now() : 0;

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
      const res = await fetch(`/api/prompts/${promptId}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dwellMs: performance.now() - pageOpenedAt }),
      }).catch(() => null);
      if (!res?.ok) {
        setState(prev);
        if (res?.status === 401) router.push("/sign-in");
        return;
      }
      const body = (await res.json()) as { liked: boolean; likeCount: number };
      setState({ liked: body.liked, count: body.likeCount });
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
        variant === "button" ? "btn btn-vien" : "min-h-8 text-sm",
      )}
    >
      {/* Son only colours the shape; the number stays ink (small son text fails contrast). */}
      <HeartIcon
        size={variant === "button" ? 16 : 14}
        filled={state.liked}
        className={state.liked ? "text-son" : undefined}
      />
      {n}
    </button>
  );
}
