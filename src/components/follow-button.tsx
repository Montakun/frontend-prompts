"use client";

import { cx } from "@montakun/ui";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";

/** Optimistic follow toggle; also updates the follower count next to it. */
export function FollowButton({
  handle,
  name,
  initialFollowing,
  initialFollowers,
  signedIn,
}: {
  handle: string;
  name: string;
  initialFollowing: boolean;
  initialFollowers: number;
  signedIn: boolean;
}) {
  const t = useTranslations("profile");
  const format = useFormatter();
  const router = useRouter();
  const [s, setS] = useState({ following: initialFollowing, followers: initialFollowers });
  const [pending, start] = useTransition();

  function toggle() {
    if (!signedIn) return router.push("/sign-in");
    const prev = s;
    setS({ following: !prev.following, followers: prev.followers + (prev.following ? -1 : 1) });
    start(async () => {
      try {
        setS(
          await api<{ following: boolean; followers: number }>(
            `/users/${encodeURIComponent(handle)}/follow`,
            { method: "POST" },
          ),
        );
      } catch (e) {
        setS(prev);
        if (e instanceof ApiError && e.status === 401) router.push("/sign-in");
      }
    });
  }

  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={s.following}
        aria-label={s.following ? t("unfollowLabel", { name }) : t("followLabel", { name })}
        className={cx("btn", s.following ? "btn-vien" : "btn-muc")}
      >
        {s.following ? t("unfollow") : t("follow")}
      </button>
      <span className="text-sm" aria-live="polite">
        <b className="font-mono text-base">{format.number(s.followers)}</b>{" "}
        <span className="text-ink-muted">{t("followers", { count: s.followers })}</span>
      </span>
    </div>
  );
}
