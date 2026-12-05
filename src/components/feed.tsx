import { buttonClass } from "@montaku/ui";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { FeedPage } from "@/server/api-types";
import { TILTS } from "./format";
import { PromptTicket } from "./prompt-ticket";

/** The staggered 12-column ledger. Ends with an empty dashed ticket: "The next ticket is yours." */
export async function Feed({
  page,
  q,
  moreHref,
  signedIn,
}: {
  page: FeedPage;
  q?: string;
  moreHref?: { pathname: string; query: Record<string, string> };
  signedIn: boolean;
}) {
  const [t, tn] = await Promise.all([getTranslations("feed"), getTranslations("nav")]);

  if (page.items.length === 0) {
    return (
      <p className="brush text-ink-muted py-16 text-center text-[30px]" role="status">
        {q ? t("none", { q }) : t("end")}
      </p>
    );
  }

  return (
    <>
      <div className="feed pt-10 pb-6">
        {page.items.map((p, i) => (
          <div key={p.id} className={p.wide ? "slot wide" : "slot"}>
            <PromptTicket
              prompt={p}
              tilt={TILTS[i % TILTS.length]}
              signedIn={signedIn}
              priority={i < 4}
              sizes={p.wide ? "(max-width: 860px) 100vw, 50vw" : undefined}
            />
          </div>
        ))}
        {!page.nextCursor ? (
          <div className="slot border-ink-muted flex min-h-[300px] flex-col items-start justify-center gap-4 border-[1.5px] border-dashed p-7">
            <p className="brush text-[30px]">{t("next")}</p>
            <Link href="/post" className={buttonClass("son")}>
              {tn("post")}
            </Link>
          </div>
        ) : null}
      </div>
      {page.nextCursor && moreHref ? (
        <div className="flex justify-center pb-16">
          <Link
            href={{
              pathname: moreHref.pathname,
              query: { ...moreHref.query, cursor: page.nextCursor },
            }}
            className={buttonClass("vien")}
          >
            {t("more")}
          </Link>
        </div>
      ) : (
        <p className="brush text-ink-muted pt-10 pb-24 text-center text-[30px]">{t("end")}</p>
      )}
    </>
  );
}
