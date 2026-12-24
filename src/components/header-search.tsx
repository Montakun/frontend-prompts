"use client";

import { CloseIcon, SearchIcon } from "@montakun/ui";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";
import { usePathname } from "@/i18n/navigation";
import { promptNumber } from "@/lib/format";
import { numberIn } from "@/lib/search-number";
import { usePopover } from "@/lib/use-popover";
import { SearchTips } from "./search-tips";

function SearchForm({
  id,
  autoFocus,
  latestSerial,
  dropdown = false,
  className,
}: {
  id: string;
  autoFocus?: boolean;
  latestSerial: number;
  /** The tips hang under the field while it has the focus; otherwise they are always there. */
  dropdown?: boolean;
  className: string;
}) {
  const t = useTranslations("nav");
  const tt = useTranslations("searchTips");
  const locale = useLocale();
  const pathname = usePathname();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const number = numberIn(value);
  // Words need no help: the tips are for someone who has not typed yet, or who types a number.
  const helps = value.trim() === "" || value.trim() === "#" || number !== null;
  const tips = helps && (open || !dropdown);

  return (
    <form
      action={`/${locale}/search`}
      role="search"
      data-tour="search"
      data-open={(dropdown && tips) || undefined}
      className={className}
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && dropdown) setOpen(false);
      }}
      onSubmit={() => setOpen(false)}
    >
      <label className="sr-only" htmlFor={id}>
        {t("search")}
      </label>
      <div className="relative">
        <SearchIcon
          size={17}
          className="text-ink-muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
        />
        <input
          id={id}
          name="q"
          type="search"
          autoFocus={autoFocus}
          autoComplete="off"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
          }}
          aria-describedby={tips ? `${id}-tips` : undefined}
          placeholder={t("searchPlaceholder")}
          className="border-rule bg-paper-raised placeholder:text-ink-muted focus:border-ink h-10 w-full min-w-0 border pr-3 pl-9 text-[15px] outline-none"
        />
      </div>
      {tips ? (
        <div
          id={`${id}-tips`}
          className={
            dropdown
              ? "border-ink bg-paper-raised absolute top-[calc(100%+6px)] right-0 w-[390px] border p-4 shadow-[3px_3px_0_var(--color-ink)]"
              : "pt-3"
          }
        >
          {number !== null ? (
            <button className="hover:bg-paper-deep -mx-2 flex min-h-10 w-[calc(100%+16px)] cursor-pointer items-center justify-between gap-3 px-2 text-left text-sm font-semibold">
              {tt("open", { number: promptNumber(number) })}
              <kbd className="text-ink-muted font-mono text-xs font-normal">Enter</kbd>
            </button>
          ) : (
            <SearchTips latestSerial={latestSerial} />
          )}
        </div>
      ) : null}
    </form>
  );
}

/**
 * Search in the header: a field from xl up; below that a button that drops the same field
 * under the header, so it never gets squeezed between the nav and the account controls.
 */
export function HeaderSearch({ latestSerial }: { latestSerial: number }) {
  const t = useTranslations("nav");
  const id = useId();
  const { open, setOpen, root, button } = usePopover();
  return (
    <>
      <SearchForm
        id={`${id}-inline`}
        latestSerial={latestSerial}
        dropdown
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
              <SearchForm
                id={`${id}-drop`}
                autoFocus
                latestSerial={latestSerial}
                className="relative"
              />
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
