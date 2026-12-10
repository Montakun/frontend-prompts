"use client";

import { useTranslations } from "next-intl";
import { HelpTip } from "./help-tip";

/**
 * Label row of a form field: name, a red asterisk + "Required" or "(optional)", and a "?" help.
 * With `htmlFor` it renders a <label>; otherwise a span to point aria-labelledby at (groups).
 * The asterisk is decorative: the control itself carries aria-required.
 */
export function FieldHead({
  htmlFor,
  labelId,
  label,
  required,
  optional,
  help,
}: {
  htmlFor?: string;
  labelId?: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  help?: { text: string; example: string };
}) {
  const t = useTranslations("post");
  const content = (
    <>
      {label}
      {required ? (
        <span aria-hidden className="text-son ml-0.5 font-bold">
          *
        </span>
      ) : null}
      {optional ? (
        <>
          {" "}
          <span className="text-ink-muted ml-0.5 text-[13px] font-normal">{t("optional")}</span>
        </>
      ) : null}
    </>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {htmlFor ? (
        <label htmlFor={htmlFor} id={labelId} className="font-semibold">
          {content}
        </label>
      ) : (
        <span id={labelId} className="font-semibold">
          {content}
        </span>
      )}
      {required ? (
        <span aria-hidden className="field-required">
          {t("required")}
        </span>
      ) : null}
      {help ? <HelpTip field={label} text={help.text} example={help.example} /> : null}
    </div>
  );
}
