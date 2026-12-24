"use client";

import { createNavigation } from "next-intl/navigation";
import { useState, type ComponentProps } from "react";
import { routing } from "./routing";

const { Link: IntlLink } = createNavigation(routing);

/**
 * next-intl's Link, prefetched when someone is about to use it (pointer over it, touch, keyboard
 * focus) instead of as soon as it is on screen. Every page here is rendered per request, so each
 * prefetch runs on the server: the home page alone made dozens per view (2026-12-22). `prefetch`
 * still overrides this.
 */
export function Link({
  prefetch,
  onPointerEnter,
  onFocus,
  ...props
}: ComponentProps<typeof IntlLink>) {
  const [wanted, setWanted] = useState(false);
  return (
    <IntlLink
      {...props}
      prefetch={prefetch ?? (wanted ? undefined : false)}
      onPointerEnter={(e) => {
        setWanted(true);
        onPointerEnter?.(e);
      }}
      onFocus={(e) => {
        setWanted(true);
        onFocus?.(e);
      }}
    />
  );
}
