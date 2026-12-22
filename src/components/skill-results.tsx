"use client";

import { Button } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useMorePages } from "@/lib/use-more-pages";
import type { Page, Skill } from "@/server/api-types";
import { SkillList } from "./skill-list";

/** Skills table with "Show more". Remount (key) to reset on new filters. */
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
  const { page, status, added, load } = useMorePages(endpoint, initial);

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
        {added === null ? "" : t("loaded", { count: added })}
      </p>
    </>
  );
}
