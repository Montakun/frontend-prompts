import { Avatar } from "@montakun/ui";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Skill } from "@/server/api-types";
import { purposeLine } from "./format";
import { NeedsTag } from "./needs-tag";

/**
 * Skills as a ruled table (concept A, 2026-12-20): skill and what it does, who made it, where it
 * lives (repo, stars, licence) and how many prompts use it. On phones each row stacks into a block
 * with the prompt count on the right, so nothing scrolls sideways.
 */
export function SkillList({ items }: { items: Skill[] }) {
  const t = useTranslations("skills");
  const format = useFormatter();
  const locale = useLocale();
  return (
    <table className="w-full border-collapse text-left">
      <thead className="max-md:sr-only">
        <tr className="border-ink text-ink-muted border-b font-mono text-xs tracking-[0.1em] uppercase">
          <th scope="col" className="py-2 pr-6 font-normal">
            {t("colSkill")}
          </th>
          <th scope="col" className="py-2 pr-6 font-normal">
            {t("colAuthor")}
          </th>
          <th scope="col" className="py-2 pr-6 font-normal">
            {t("colSource")}
          </th>
          <th scope="col" className="py-2 text-right font-normal">
            {t("colPrompts")}
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((s) => {
          const author =
            s.author ??
            (s.createdBy && {
              name: s.createdBy.displayName,
              handle: s.createdBy.handle,
              avatarUrl: s.createdBy.avatarUrl,
            });
          const purpose = purposeLine(s, locale);
          return (
            <tr
              key={s.id}
              className="border-rule border-b align-top max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-4 max-md:gap-y-2 max-md:py-4"
            >
              <td className="py-4 pr-6 max-md:col-span-1 max-md:py-0 md:w-[46%]">
                <Link
                  href={`/skills/${s.slug}`}
                  className="font-display text-lg font-extrabold tracking-tight hover:underline"
                >
                  {s.name}
                </Link>
                <span className="text-ink-muted ml-2 font-mono text-[11px] tracking-[0.1em] whitespace-nowrap uppercase">
                  {t(`type_${s.type}`)}
                </span>
                {s.needs ? <NeedsTag needs={s.needs} className="ml-2" /> : null}
                {purpose ? (
                  <p lang={purpose.lang} className="mt-1 text-[15px]">
                    {purpose.text}
                  </p>
                ) : s.description ? (
                  <p className="text-ink-muted mt-1 line-clamp-2 text-sm">{s.description}</p>
                ) : null}
              </td>
              <td className="py-4 pr-6 text-sm max-md:col-span-2 max-md:row-start-2 max-md:py-0">
                {author ? (
                  <span className="inline-flex items-center gap-2">
                    <Avatar name={author.name} src={author.avatarUrl} size={22} />
                    {author.url ? (
                      <a
                        href={author.url}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="font-medium hover:underline"
                      >
                        {author.name}
                      </a>
                    ) : author.handle ? (
                      <Link href={`/u/${author.handle}`} className="font-medium hover:underline">
                        {author.name}
                      </Link>
                    ) : (
                      <span className="font-medium">{author.name}</span>
                    )}
                  </span>
                ) : null}
              </td>
              <td className="text-ink-muted py-4 pr-6 font-mono text-xs max-md:col-span-2 max-md:row-start-3 max-md:py-0">
                {s.source ? (
                  <>
                    <a
                      href={s.source.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="text-ink break-all hover:underline"
                    >
                      {s.source.repo ?? s.source.host}
                    </a>
                    <span className="mt-1 flex flex-wrap gap-x-3 md:block">
                      {s.source.stars != null ? (
                        <span className="whitespace-nowrap">
                          ★ {format.number(s.source.stars, { notation: "compact" })}
                          <span className="sr-only">
                            {" "}
                            {t("stars", { count: format.number(s.source.stars) })}
                          </span>
                        </span>
                      ) : null}
                      {s.source.license ? (
                        <span className="whitespace-nowrap md:ml-3">{s.source.license}</span>
                      ) : null}
                    </span>
                  </>
                ) : (
                  <span>{t("sharedOn")}</span>
                )}
              </td>
              <td className="py-4 text-right font-mono text-sm whitespace-nowrap max-md:col-start-2 max-md:row-start-1 max-md:py-0">
                <span className={s.promptCount ? "text-ink" : "text-ink-muted"}>
                  {t("promptCount", { count: s.promptCount })}
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
