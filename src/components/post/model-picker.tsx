"use client";

import { useTranslations } from "next-intl";
import { type InputHTMLAttributes, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { isListed, modelSuggestionGroups } from "@/lib/model-suggestions";
import type { ModelCount } from "@/server/api-types";
import { type ComboGroup, Combobox } from "./combobox";

const CUSTOM = "__custom__";

/**
 * Model field: free text with grouped suggestions (models already used on Montakun first,
 * then the curated list in src/data/models.ts by kind).
 */
export function ModelPicker({
  id,
  value,
  onChange,
  inputProps,
}: {
  id: string;
  value: string;
  onChange: (model: string) => void;
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "value" | "onChange">;
}) {
  const t = useTranslations("post");
  const [used, setUsed] = useState<ModelCount[]>([]);

  // One cheap, cached call (GET /prompts/models, max-age 300) the first time the form shows.
  useEffect(() => {
    const ctrl = new AbortController();
    api<{ items: ModelCount[] }>("/prompts/models", { signal: ctrl.signal })
      .then((r) => setUsed(r.items))
      .catch(() => undefined);
    return () => ctrl.abort();
  }, []);

  const groups = useMemo<ComboGroup[]>(() => {
    const found = modelSuggestionGroups(value, used);
    const list: ComboGroup[] = found.map((g) => ({
      id: g.key,
      label: t(`modelGroup_${g.key}`),
      options: g.options.map((o) => ({
        id: `${g.key}:${o.value}`,
        label: o.value,
        detail: o.vendor,
        meta: o.count != null ? t("modelUsedCount", { count: o.count }) : undefined,
      })),
    }));
    const typed = value.trim();
    if (typed && !isListed(typed, found)) {
      list.push({
        id: "custom",
        label: t("modelGroup_custom"),
        options: [{ id: CUSTOM, label: t("modelCustom", { name: typed }) }],
      });
    }
    return list;
  }, [value, used, t]);

  const count = groups.reduce((n, g) => n + g.options.length, 0);

  return (
    <Combobox
      id={id}
      value={value}
      onInputChange={onChange}
      groups={groups}
      listLabel={t("modelSuggestions")}
      status={t("comboResults", { count })}
      onSelect={(o) => {
        if (o.id !== CUSTOM) onChange(String(o.label));
        else onChange(value.trim());
      }}
      inputProps={inputProps}
    />
  );
}
