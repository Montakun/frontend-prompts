import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

const TABS = [
  { key: "prompt", href: "/post" },
  { key: "skill", href: "/post/skill" },
  { key: "workflow", href: "/post/workflow" },
  { key: "blog", href: "/post/blog" },
] as const;
export type ShareTab = (typeof TABS)[number]["key"];

/** The four things people can share, on top of each form. */
export async function ShareTabs({ current }: { current: ShareTab }) {
  const t = await getTranslations("share");
  return (
    <nav aria-label={t("tabs")} className="tabs mb-8">
      {TABS.map(({ key, href }) => (
        <Link key={key} href={href} aria-current={key === current ? "page" : undefined}>
          {t(`tab_${key}`)}
        </Link>
      ))}
    </nav>
  );
}
