import { createNavigation } from "next-intl/navigation";
import { useMemo } from "react";
import { signalNavStart } from "@/lib/nav-events";
import { routing } from "./routing";

const nav = createNavigation(routing);

export { Link } from "./link";
export const { redirect, usePathname, getPathname } = nav;

type Router = ReturnType<typeof nav.useRouter>;
type Href = Parameters<Router["push"]>[0];

/** Does `href` point somewhere else than the page on screen (path or query)? */
function leaves(href: Href, pathname: string, locale?: string) {
  if (locale) return true;
  if (typeof href !== "string") return true;
  const here = pathname + (typeof location === "undefined" ? "" : location.search);
  return href !== here && href !== pathname;
}

/**
 * next-intl's router, plus feedback: push/replace to another page start the top progress bar
 * (components/nav-progress.tsx), like a clicked link does. refresh/back are unchanged.
 */
export function useRouter(): Router {
  const router = nav.useRouter();
  const pathname = nav.usePathname();
  return useMemo(
    () => ({
      ...router,
      push: (href, options) => {
        if (leaves(href, pathname, options?.locale)) signalNavStart();
        router.push(href, options);
      },
      replace: (href, options) => {
        if (leaves(href, pathname, options?.locale)) signalNavStart();
        router.replace(href, options);
      },
    }),
    [router, pathname],
  );
}
