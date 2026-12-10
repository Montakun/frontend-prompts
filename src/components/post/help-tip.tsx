"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";

/**
 * "?" button next to a form label. Shows a short explanation and a concrete example.
 * Opens on mouse hover, on keyboard focus and on click/tap (click pins it open);
 * Escape, a click outside or moving away closes it. The text is also the button's
 * description, so screen readers hear it without opening anything.
 */
export function HelpTip({
  field,
  text,
  example,
}: {
  /** Field name as shown in the label, used in "What is {field}?". */
  field: string;
  text: string;
  example: string;
}) {
  const t = useTranslations("post");
  const id = useId();
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [pinned, setPinned] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const open = hover || focus || pinned;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setHover(false);
      setFocus(false);
      setPinned(false);
    };
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) {
        setPinned(false);
        setHover(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <span
      ref={wrap}
      className="relative inline-flex align-middle"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHover(false)}
    >
      <button
        type="button"
        className="help-tip"
        aria-label={t("help", { field })}
        aria-expanded={open}
        aria-describedby={`${id}-tip`}
        onClick={() => {
          if (pinned || focus) {
            setPinned(false);
            setFocus(false);
            setHover(false);
          } else setPinned(true);
        }}
        onFocus={(e) => setFocus(e.currentTarget.matches(":focus-visible"))}
        onBlur={() => {
          setFocus(false);
          setPinned(false);
        }}
      >
        ?
      </button>
      <span id={`${id}-tip`} role="tooltip" hidden={!open} className="help-tip-pop">
        <span className="block">{text}</span>
        <span className="mt-1.5 block">
          <b className="font-semibold">{t("helpExample")}</b>{" "}
          <span className="font-mono text-[13px]">{example}</span>
        </span>
      </span>
    </span>
  );
}
