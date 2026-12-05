"use client";

import { CloseIcon } from "@montaku/ui";
import { useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";
import { api } from "@/lib/api";
import {
  type NewSkill,
  type Page,
  type Skill,
  type SkillChip,
  SKILL_TYPES,
} from "@/server/api-types";

/** Pick existing skills (GET /skills?q) or describe one new skill (sent as `newSkill`). */
export function SkillPicker({
  skills,
  newSkill,
  onChange,
}: {
  skills: SkillChip[];
  newSkill: NewSkill | null;
  onChange: (skills: SkillChip[], newSkill: NewSkill | null) => void;
}) {
  const t = useTranslations("post");
  const ts = useTranslations("skills");
  const id = useId();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Skill[]>([]);
  const [searched, setSearched] = useState("");

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      api<Page<Skill>>(`/skills?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        .then((r) => {
          setResults(r.items.slice(0, 6));
          setSearched(term);
        })
        .catch(() => undefined);
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q]);

  const visible =
    q.trim().length >= 2 ? results.filter((r) => !skills.some((s) => s.id === r.id)) : [];

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 font-semibold">{t("skills")}</legend>
      <p className="text-ink-muted text-[13px]">{t("skillsHint")}</p>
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
      <label htmlFor={`${id}-q`} className="sr-only">
        {t("skillSearch")}
      </label>
      <input
        id={`${id}-q`}
        type="search"
        className="field"
        placeholder={t("skillSearch")}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoComplete="off"
      />
      {q.trim().length >= 2 ? (
        <ul className="border-rule flex flex-col border" aria-live="polite">
          {visible.map((s) => (
            <li key={s.id} className="border-rule border-b last:border-b-0">
              <button
                type="button"
                className="hover:bg-paper-deep flex min-h-11 w-full items-center justify-between gap-3 px-3 text-left"
                onClick={() => {
                  onChange(
                    [...skills, { id: s.id, slug: s.slug, name: s.name, type: s.type }],
                    newSkill,
                  );
                  setQ("");
                }}
              >
                <span>{s.name}</span>
                <span className="text-ink-muted font-mono text-xs">{ts(`type_${s.type}`)}</span>
              </button>
            </li>
          ))}
          {searched === q.trim() && visible.length === 0 ? (
            <li className="text-ink-muted px-3 py-2 text-sm">{t("skillNone")}</li>
          ) : null}
          {!newSkill ? (
            <li className="border-rule border-t border-dashed">
              <button
                type="button"
                className="hover:bg-paper-deep min-h-11 w-full px-3 text-left font-semibold"
                onClick={() => {
                  onChange(skills, { name: q.trim(), type: "other", description: "" });
                  setQ("");
                }}
              >
                {t("skillCreate", { name: q.trim() })}
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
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
    </fieldset>
  );
}
