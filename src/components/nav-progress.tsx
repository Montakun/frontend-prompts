"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NAV_START } from "@/lib/nav-events";

type State = "idle" | "loading" | "done";

/** Give up on a navigation that never lands (cancelled, offline): the bar must not stay. */
const GIVE_UP_MS = 15_000;

function sameDocument(url: URL) {
  return url.pathname === location.pathname && url.search === location.search && url.hash !== "";
}

/**
 * Feedback for every navigation, from the click until the next URL is on screen:
 * a thin bar at the top of the page, and the clicked link marked aria-busy (spinner on
 * buttons and chips, dimmed text links; see phieu.css). Covers links, GET forms (header
 * search) and routes without a loading.tsx (ticket, profile, skill, admin, language switch).
 *
 * One listener on the document, so links need no change. Programmatic navigations
 * (router.push after an action) show the pending state of the button that started them.
 */
export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [state, setState] = useState<State>("idle");
  const busy = useRef<Element | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const finish = (next: State) => {
    clearTimeout(timer.current);
    busy.current?.removeAttribute("aria-busy");
    busy.current = null;
    setState((s) => (s === "loading" ? next : s));
  };

  // The URL changed: the new page is on screen (or its loading.tsx skeleton is).
  useEffect(() => {
    finish("done");
  }, [pathname, search]);

  useEffect(() => {
    const start = (el: Element | null) => {
      finish("idle");
      if (el) {
        el.setAttribute("aria-busy", "true");
        busy.current = el;
      }
      setState("loading");
      timer.current = setTimeout(() => finish("idle"), GIVE_UP_MS);
    };

    // Capture phase: next/link calls preventDefault() on its own clicks, so by the bubble
    // phase a client navigation looks exactly like a cancelled click.
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement)) return;
      if (a.target && a.target !== "_self") return;
      if (a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.href === location.href || sameDocument(url)) return;
      start(a);
    };

    const onSubmit = (e: SubmitEvent) => {
      if (e.defaultPrevented) return;
      const form = e.target as HTMLFormElement;
      // Only real GET forms with an action (header search); React forms handle their own state.
      if (!form.hasAttribute("action") || form.method.toLowerCase() !== "get") return;
      if (new URL(form.action, location.href).origin !== location.origin) return;
      start(e.submitter ?? null);
    };

    // Back from the bfcache: nothing is loading any more.
    const onShow = () => finish("idle");
    const onProgrammatic = () => start(null);

    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit);
    window.addEventListener("pageshow", onShow);
    window.addEventListener(NAV_START, onProgrammatic);
    return () => {
      window.removeEventListener(NAV_START, onProgrammatic);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit);
      window.removeEventListener("pageshow", onShow);
      clearTimeout(timer.current);
    };
  }, []);

  return <div className="nav-progress" data-state={state} aria-hidden />;
}
