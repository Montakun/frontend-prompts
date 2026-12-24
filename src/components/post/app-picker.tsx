"use client";

import { useTranslations } from "next-intl";
import type { InputHTMLAttributes } from "react";
import { MODEL_SUGGESTIONS } from "@/data/models";
import { type ShareMode, WORKFLOW_APPS } from "@/lib/share-form";
import { type ComboGroup, Combobox } from "./combobox";

const SKILL_APPS = MODEL_SUGGESTIONS.filter((m) => m.group === "agent");

/** What a skill or workflow runs in: free text with the usual apps as suggestions. */
export function AppPicker({
  id,
  mode,
  value,
  onChange,
  inputProps,
}: {
  id: string;
  mode: ShareMode;
  value: string;
  onChange: (app: string) => void;
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "value" | "onChange">;
}) {
  const t = useTranslations("share");
  const tp = useTranslations("post");
  const all =
    mode === "skill"
      ? SKILL_APPS.map((m) => ({ id: m.name, label: m.name, detail: m.vendor }))
      : WORKFLOW_APPS.map((name) => ({ id: name, label: name }));
  const typed = value.trim().toLowerCase();
  // A full match is a choice already made: show the whole list again, to change it.
  const options = all.some((o) => o.id === typed) ? all : all.filter((o) => o.id.includes(typed));
  const groups: ComboGroup[] = options.length ? [{ id: "apps", label: t("apps"), options }] : [];
  return (
    <Combobox
      id={id}
      value={value}
      onInputChange={onChange}
      groups={groups}
      listLabel={t("apps")}
      status={tp("comboResults", { count: options.length })}
      onSelect={(o) => onChange(o.id)}
      inputProps={inputProps}
    />
  );
}
