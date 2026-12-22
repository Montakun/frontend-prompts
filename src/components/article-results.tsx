"use client";

import { Button } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useMorePages } from "@/lib/use-more-pages";
import type { Article, Page } from "@/server/api-types";
import { ArticleList } from "./article-list";

/** Blog posts with "Older posts". Remount (key) to reset on a new filter. */
export function ArticleResults({
  initial,
  endpoint,
  byline,
}: {
  /** First page, rendered on the server. */
  initial: Page<Article>;
  /** Backend path without cursor, e.g. "/articles?tag=claude". */
  endpoint: string;
  byline?: boolean;
}) {
  const t = useTranslations("blog");
  const { page, status, added, load } = useMorePages(endpoint, initial);
  return (
    <>
      <ArticleList items={page.items} byline={byline} />
      {status === "error" ? (
        <p role="alert" className="mt-6">
          {t("moreError")}
        </p>
      ) : null}
      {page.nextCursor ? (
        <Button
          variant="vien"
          className="mt-6"
          onClick={() => void load()}
          pending={status === "loading"}
        >
          {t("more")}
        </Button>
      ) : null}
      <p role="status" className="sr-only">
        {added === null ? "" : t("loaded", { count: added })}
      </p>
    </>
  );
}
