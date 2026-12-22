"use client";

import { cx } from "@montakun/ui";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "@/i18n/navigation";
import { yearOf } from "@/lib/festive/calendar";
import { festiveDay, useEffectsOff, useFestiveToday } from "@/lib/festive/store";
import { useMediaQuery } from "@/lib/use-media-query";
import { AskWindow } from "./ask-window";
import { Moc } from "./moc";
import { useHop } from "./use-hop";

/**
 * The assistant on every page: Mộc stands in the bottom right corner (above the tab bar on
 * phones), hops now and then, waves on hover and opens the chat window. Lives in the layout, so
 * the last answer is still there after following one of its links.
 */
export function AskWidget({ signedIn }: { signedIn: boolean }) {
  const t = useTranslations("ask");
  const tf = useTranslations("festive");
  const locale = useLocale();
  const pathname = usePathname();
  const launcher = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const [hover, setHover] = useState(false);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const today = useFestiveToday();
  const effectsOff = useEffectsOff();
  const festive = effectsOff ? null : today;
  const hop = useHop(!open && !hover && !still);

  // The button is hidden while the window is open, so it can take the focus back only now.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) launcher.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);

  return (
    <>
      <div className={cx("ask-launcher", pathname === "/me/credits" && "is-raised")} hidden={open}>
        {seen ? null : (
          // On phones the greeting shows on the home page only: elsewhere it would cover the text.
          <span
            className={cx("ask-invite", festive && pathname === "/" && "is-festive")}
            aria-hidden
          >
            {festive ? tf(`greeting_${festive}`, yearOf(festiveDay(festive), locale)) : t("invite")}
          </span>
        )}
        <button
          ref={launcher}
          type="button"
          aria-haspopup="dialog"
          aria-label={t("open")}
          onClick={() => {
            setHover(false);
            setSeen(true);
            setOpen(true);
          }}
          onPointerEnter={(e) => setHover(e.pointerType === "mouse")}
          onPointerLeave={() => setHover(false)}
        >
          <Moc pose={hover ? "wave" : hop} costume={festive} />
        </button>
      </div>
      <AskWindow open={open} onClose={() => setOpen(false)} signedIn={signedIn} />
    </>
  );
}
