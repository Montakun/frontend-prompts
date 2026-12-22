"use client";

import { CloseIcon, SearchIcon } from "@montakun/ui";
import { useLocale, useTranslations } from "next-intl";
import { useId } from "react";
import { usePopover } from "@/lib/use-popover";

function SearchForm({
  id,
  autoFocus,
  className,
}: {
  id: string;
  autoFocus?: boolean;
  className: string;
}) {
  const t = useTranslations("nav");
  const locale = useLocale();
  return (
    <form action={`/${locale}/search`} role="search" data-tour="search" className={className}>
      <label className="sr-only" htmlFor={id}>
        {t("search")}
      </label>
      <SearchIcon
        size={17}
        className="text-ink-muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
      />
      <input
        id={id}
        name="q"
        type="search"
        autoFocus={autoFocus}
        placeholder={t("searchPlaceholder")}
        className="border-rule bg-paper-raised placeholder:text-ink-muted focus:border-ink h-10 w-full min-w-0 border pr-3 pl-9 text-[15px] outline-none"
      />
    </form>
  );
}

/**
 * Search in the header: a field from xl up; below that a button that drops the same field
 * under the header, so it never gets squeezed between the nav and the account controls.
 */
export function HeaderSearch() {
  const t = useTranslations("nav");
  const id = useId();
  const { open, setOpen, root, button } = usePopover();
  return (
    <>
      <SearchForm
        id={`${id}-inline`}
        className="relative hidden w-[clamp(200px,18vw,320px)] xl:block"
      />
      <div ref={root} className="xl:hidden">
        <button
          ref={button}
          data-tour="search"
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          aria-label={open ? t("closeSearch") : t("search")}
          onClick={() => setOpen((o) => !o)}
          className="hover:bg-paper-deep aria-expanded:bg-paper-deep grid h-10 w-10 place-items-center"
        >
          {open ? <CloseIcon /> : <SearchIcon />}
        </button>
        {open ? (
          <div
            id={`${id}-panel`}
            className="border-rule bg-paper absolute inset-x-0 top-full border-b py-3"
          >
            <div className="wrap">
              <SearchForm id={`${id}-drop`} autoFocus className="relative" />
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
