"use client";

import { cx } from "@montakun/ui";
import { type InputHTMLAttributes, type ReactNode, useEffect, useRef, useState } from "react";

export interface ComboOption {
  /** Unique within the list. */
  id: string;
  label: ReactNode;
  /** Secondary line or right-aligned note. */
  detail?: ReactNode;
  meta?: ReactNode;
}

export interface ComboGroup {
  id: string;
  label: string;
  options: ComboOption[];
}

/**
 * Text input with a suggestion list (WAI-ARIA combobox, list autocomplete).
 * Opens on focus/click and while typing; ↑/↓ move, Enter picks, Escape closes, Tab leaves.
 * The text stays free: picking a suggestion is optional.
 */
export function Combobox({
  id,
  value,
  onInputChange,
  groups,
  onSelect,
  listLabel,
  status,
  footer,
  inputProps,
}: {
  id: string;
  value: string;
  onInputChange: (text: string) => void;
  groups: ComboGroup[];
  onSelect: (option: ComboOption) => void;
  /** Accessible name of the list. */
  listLabel: string;
  /** Announced in a polite live region while open, e.g. "6 suggestions". */
  status?: string;
  /** Extra row(s) under the list, e.g. a loading line. */
  footer?: ReactNode;
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "value" | "onChange">;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listRef = useRef<HTMLUListElement>(null);
  const flat = groups.flatMap((g) => g.options);
  const listId = `${id}-list`;
  const optionId = (i: number) => `${id}-opt-${i}`;
  const shown = open && (flat.length > 0 || Boolean(footer));

  // Keep the active option in view while moving with the keyboard.
  useEffect(() => {
    if (active < 0) return;
    document.getElementById(optionId(active))?.scrollIntoView?.({ block: "nearest" });
    // optionId only depends on id
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const pick = (i: number) => {
    const o = flat[i];
    if (!o) return;
    onSelect(o);
    setOpen(false);
    setActive(-1);
  };

  let index = -1;
  return (
    <div className="relative">
      <input
        {...inputProps}
        id={id}
        value={value}
        role="combobox"
        aria-expanded={shown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={shown && active >= 0 ? optionId(active) : undefined}
        autoComplete="off"
        onChange={(e) => {
          onInputChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={(e) => {
          setOpen(true);
          inputProps?.onFocus?.(e);
        }}
        onClick={() => setOpen(true)}
        onBlur={(e) => {
          setOpen(false);
          setActive(-1);
          inputProps?.onBlur?.(e);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            if (flat.length) setActive((a) => (a + 1) % flat.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            if (flat.length) setActive((a) => (a <= 0 ? flat.length - 1 : a - 1));
          } else if (e.key === "Enter" && shown && active >= 0) {
            e.preventDefault();
            pick(active);
          } else if (e.key === "Escape" && shown) {
            e.preventDefault();
            e.stopPropagation();
            setOpen(false);
            setActive(-1);
          } else if (e.key === "Tab") {
            setOpen(false);
          }
          inputProps?.onKeyDown?.(e);
        }}
      />
      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={listLabel}
        hidden={!shown}
        className="combo-list"
        // Keep focus in the input while clicking an option.
        onMouseDown={(e) => e.preventDefault()}
      >
        {groups.map((g) => (
          <li key={g.id} role="presentation">
            <ul role="group" aria-labelledby={`${id}-g-${g.id}`}>
              <li role="presentation" id={`${id}-g-${g.id}`} className="combo-group">
                {g.label}
              </li>
              {g.options.map((o) => {
                index += 1;
                const i = index;
                return (
                  <li
                    key={o.id}
                    id={optionId(i)}
                    role="option"
                    aria-selected={i === active}
                    className={cx("combo-option", i === active && "is-active")}
                    onMouseMove={() => active !== i && setActive(i)}
                    onClick={() => pick(i)}
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{o.label}</span>
                      {o.detail ? (
                        <span className="text-ink-muted block truncate text-[13px]">
                          {o.detail}
                        </span>
                      ) : null}
                    </span>
                    {o.meta ? (
                      <span className="text-ink-muted shrink-0 font-mono text-xs">{o.meta}</span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
        {footer ? (
          <li role="presentation" className="text-ink-muted px-3 py-2 text-sm">
            {footer}
          </li>
        ) : null}
      </ul>
      <span className="sr-only" role="status" aria-live="polite">
        {shown ? status : ""}
      </span>
    </div>
  );
}
