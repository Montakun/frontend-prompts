import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Skill } from "@/server/api-types";

/** Skills as index cards in a ruled list (not a grid of identical rounded cards). */
export async function SkillList({ items }: { items: Skill[] }) {
  const [t, format] = await Promise.all([getTranslations("skills"), getFormatter()]);
  return (
    <ul className="border-ink border-t">
      {items.map((s) => (
        <li key={s.id} className="border-rule border-b">
          <Link
            href={`/skills/${s.slug}`}
            className="group grid gap-1 py-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] md:items-baseline md:gap-8"
          >
            <span>
              <span className="font-display text-xl font-extrabold tracking-tight group-hover:underline">
                {s.name}
              </span>
              <span className="text-ink-muted mt-1 block font-mono text-xs tracking-[0.1em] uppercase">
                {t(`type_${s.type}`)}
              </span>
            </span>
            <span className="text-ink-muted line-clamp-2">{s.description}</span>
            <span className="font-mono text-sm whitespace-nowrap">
              {t("usedBy", { count: s.promptCount })}
              <span className="sr-only"> · {format.number(s.promptCount)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
