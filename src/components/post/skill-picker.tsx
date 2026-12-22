"use client";

import { CloseIcon } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  type NewSkill,
  type Page,
  type Skill,
  type SkillChip,
  SKILL_TYPES,
} from "@/server/api-types";
import { type ComboGroup, Combobox } from "./combobox";

const NEW = "__new__";

/**
 * Pick existing skills (combobox over GET /skills, recent ones on focus, search while typing)
 * or describe one new skill (sent as `newSkill`). The label and help live in the form.
 */
export function SkillPicker({
  id,
  skills,
  newSkill,
  onChange,
  describedBy,
}: {
  id: string;
  skills: SkillChip[];
  newSkill: NewSkill | null;
  onChange: (skills: SkillChip[], newSkill: NewSkill | null) => void;
  describedBy?: string;
}) {
  const t = useTranslations("post");
  const ts = useTranslations("skills");
  const [q, setQ] = useState("");
  const [recent, setRecent] = useState<Skill[] | null>(null);
  const [results, setResults] = useState<Skill[]>([]);
  const [searched, setSearched] = useState("");

  // Recent skills, shown before anything is typed.
  useEffect(() => {
    const ctrl = new AbortController();
    api<Page<Skill>>("/skills?limit=8", { signal: ctrl.signal })
      .then((r) => setRecent(r.items))
      .catch(() => setRecent([]));
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      api<Page<Skill>>(`/skills?q=${encodeURIComponent(term)}&limit=8`, { signal: ctrl.signal })
        .then((r) => {
          setResults(r.items);
          setSearched(term);
        })
        .catch(() => undefined);
    }, 200);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q]);

  const term = q.trim();
  const searching = term.length >= 2;
  const pool = (searching ? (searched === term ? results : []) : (recent ?? [])).filter(
    (r) => !skills.some((s) => s.id === r.id),
  );
  const byId = new Map(pool.map((s) => [s.id, s]));
  const groups: ComboGroup[] = [];
  if (pool.length)
    groups.push({
      id: "skills",
      label: searching ? t("skillSuggestions") : t("skillsRecent"),
      options: pool.map((s) => ({
        id: s.id,
        label: s.name,
        detail: s.description || undefined,
        meta: `${ts(`type_${s.type}`)} · ${t("skillUsedBy", { count: s.promptCount })}`,
      })),
    });
  if (term && !newSkill)
    groups.push({
      id: "new",
      label: t("skillNewBadge"),
      options: [{ id: NEW, label: t("skillCreate", { name: term }) }],
    });
  const footer =
    (searching && searched !== term) || (!searching && recent === null)
      ? t("skillsLoading")
      : searching && pool.length === 0
        ? t("skillNone")
        : undefined;
  const count = groups.reduce((n, g) => n + g.options.length, 0);

  return (
    <div className="flex flex-col gap-2">
      {skills.length || newSkill ? (
        <ul className="flex flex-wrap gap-2">
          {skills.map((s) => (
            <li key={s.id} className="tag">
              {s.name}
              <button
                type="button"
                className="grid h-6 w-6 place-items-center"
                aria-label={t("skillRemove", { name: s.name })}
                onClick={() =>
                  onChange(
                    skills.filter((x) => x.id !== s.id),
                    newSkill,
                  )
                }
              >
                <CloseIcon size={12} />
              </button>
            </li>
          ))}
          {newSkill ? (
            <li className="tag">
              {newSkill.name} <span className="text-ink-muted">({t("skillNewBadge")})</span>
              <button
                type="button"
                className="grid h-6 w-6 place-items-center"
                aria-label={t("skillRemove", { name: newSkill.name })}
                onClick={() => onChange(skills, null)}
              >
                <CloseIcon size={12} />
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
      <Combobox
        id={id}
        value={q}
        onInputChange={setQ}
        groups={groups}
        listLabel={t("skillSuggestions")}
        status={t("comboResults", { count })}
        footer={footer}
        onSelect={(o) => {
          if (o.id === NEW) {
            onChange(skills, { name: term, type: "other", description: "" });
          } else {
            const s = byId.get(o.id);
            if (s)
              onChange(
                [...skills, { id: s.id, slug: s.slug, name: s.name, type: s.type }],
                newSkill,
              );
          }
          setQ("");
        }}
        inputProps={{
          className: "field",
          placeholder: t("skillSearch"),
          "aria-describedby": describedBy,
        }}
      />
      {newSkill ? (
        <div className="border-ink-muted grid gap-3 border border-dashed p-3 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-semibold">{t("skillNewType")}</span>
            <select
              className="field"
              value={newSkill.type}
              onChange={(e) =>
                onChange(skills, { ...newSkill, type: e.target.value as NewSkill["type"] })
              }
            >
              {SKILL_TYPES.map((s) => (
                <option key={s} value={s}>
                  {ts(`type_${s}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-semibold">{t("skillNewUrl")}</span>
            <input
              className="field"
              type="url"
              placeholder="https://"
              value={newSkill.url ?? ""}
              onChange={(e) => onChange(skills, { ...newSkill, url: e.target.value || undefined })}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm md:col-span-2">
            <span className="font-semibold">{t("skillNewDescription")}</span>
            <input
              className="field"
              value={newSkill.description}
              maxLength={200}
              onChange={(e) => onChange(skills, { ...newSkill, description: e.target.value })}
            />
          </label>
        </div>
      ) : null}
    </div>
  );
}
