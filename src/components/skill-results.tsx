"use client";

import { Button } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { Page, Skill } from "@/server/api-types";
import { SkillList } from "./skill-list";

type Status = "idle" | "loading" | "error";

/**
 * Lists already extended in this tab, by endpoint, so Back from a skill page shows the same rows
 * (and the browser can restore the scroll position). Written only from the click handler, so the
 * server never fills it.
 */
const extended = new Map<string, Page<Skill>>();

/** The extended list, unless the first page changed since (new skills, new order). */
function restore(endpoint: string, initial: Page<Skill>): Page<Skill> {
  const saved = extended.get(endpoint);
  return saved && initial.items.every((s, i) => saved.items[i]?.id === s.id) ? saved : initial;
}

/**
 * Skills table with "Show more": the next page is added under the rows already shown, so the
 * reader keeps their place. Remount (key) to reset on new filters.
 */
export function SkillResults({
  initial,
  endpoint,
}: {
  /** First page, rendered on the server. */
  initial: Page<Skill>;
  /** Backend path without cursor, e.g. "/skills?type=lora". */
  endpoint: string;
}) {
  const t = useTranslations("skills");
  const [page, setPage] = useState(() => restore(endpoint, initial));
  const [status, setStatus] = useState<Status>("idle");
  const [live, setLive] = useState("");
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const load = async () => {
    if (status === "loading" || !page.nextCursor) return;
    const ctrl = new AbortController();
    abort.current = ctrl;
    setStatus("loading");
    try {
      const cursor = encodeURIComponent(page.nextCursor);
      const next = await api<Page<Skill>>(
        `${endpoint}${endpoint.includes("?") ? "&" : "?"}cursor=${cursor}`,
        { signal: ctrl.signal },
      );
      const seen = new Set(page.items.map((s) => s.id));
      const added = next.items.filter((s) => !seen.has(s.id));
      const merged = { items: [...page.items, ...added], nextCursor: next.nextCursor };
      extended.set(endpoint, merged);
      setPage(merged);
      setStatus("idle");
      setLive(t("loaded", { count: added.length }));
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setStatus("error");
    }
  };

  return (
    <>
      <SkillList items={page.items} />
      {status === "error" ? (
        <p role="alert" className="mt-6">
          {t("error")}
        </p>
      ) : null}
      {page.nextCursor ? (
        <Button
          variant="vien"
          className="mt-6"
          onClick={() => void load()}
          pending={status === "loading"}
        >
          {status === "loading" ? t("loading") : status === "error" ? t("retry") : t("more")}
        </Button>
      ) : null}
      <p role="status" className="sr-only">
        {live}
      </p>
    </>
  );
}
