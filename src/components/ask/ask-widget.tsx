"use client";

import { cx } from "@montakun/ui";
import { useLocale, useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { yearOf } from "@/lib/festive/calendar";
import { festiveDay, useEffectsOff, useFestiveToday } from "@/lib/festive/store";
import { findShown, rememberTour, setTourAhead, tourSeen } from "@/lib/tour";
import { useMediaQuery } from "@/lib/use-media-query";
import { AskWindow } from "./ask-window";
import { Moc } from "./moc";
import { useHop } from "./use-hop";

// Loaded only for a tour, so later visits never download it.
const Tour = dynamic(() => import("../tour/tour"), { ssr: false });

/** Nothing on the page that the tour would talk over, and the feed is there to be shown. */
const readyForTour = () =>
  !document.hidden &&
  !document.querySelector("dialog[open]") &&
  !document.activeElement?.matches("input, textarea, select") &&
  findShown(".feed article") !== null;

/**
 * The assistant on every page: Mộc stands in the bottom right corner (above the tab bar on
 * phones), hops now and then, waves on hover and opens the chat window. Lives in the layout, so
 * the last answer is still there after following one of its links. On a first visit to the home
 * page he shows the visitor around (Tour); the chat window can start that again.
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
  const router = useRouter();
  const [tour, setTour] = useState<"off" | "waiting" | "on">("off");
  const festive = effectsOff ? null : today;
  const hop = useHop(!open && !hover && !still && tour !== "on");

  useEffect(() => {
    if (!tourSeen()) setTour("waiting");
  }, []);
  // The tour is about the home page: a visitor who lands elsewhere gets it when they come there.
  useEffect(() => {
    if (tour !== "waiting" || pathname !== "/") return;
    const since = Date.now();
    const timer = setInterval(() => {
      const waited = Date.now() - since;
      if (waited < 1_200) return;
      if (readyForTour()) setTour("on");
      else if (waited > 8_000 && !findShown(".feed article")) {
        // No feed to show (the backend is down): next visit then, and nothing waits for it.
        setTour("off");
        setTourAhead(false);
      }
    }, 300);
    return () => clearInterval(timer);
  }, [tour, pathname]);
  const home = useCallback(() => launcher.current, []);
  const endTour = useCallback(() => {
    rememberTour();
    setTour("off");
    setTourAhead(false);
  }, []);

  // The button is hidden while the window is open, so it can take the focus back only now.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) launcher.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);

  return (
    <>
      <div
        className={cx(
          "ask-launcher",
          pathname === "/me/credits" && "is-raised",
          tour === "on" && "is-away",
        )}
        hidden={open}
      >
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
      <AskWindow
        open={open}
        onClose={() => setOpen(false)}
        onTour={() => {
          setOpen(false);
          setTour("waiting");
          setTourAhead(true);
          if (pathname !== "/") router.push("/");
        }}
        signedIn={signedIn}
      />
      {tour === "on" ? <Tour home={home} costume={festive} onEnd={endTour} /> : null}
    </>
  );
}
