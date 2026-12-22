"use client";

import { CreditIcon } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { FeedbackLink } from "./feedback-link";

/** Profile, Credit (with the count) and Settings: shared by the account menu and the small-screen menu. */
export function AccountLinks({
  handle,
  credit,
  admin,
  itemClass,
}: {
  handle: string;
  /** Already locale-formatted. */
  credit: string;
  admin?: boolean;
  itemClass: string;
}) {
  const t = useTranslations("nav");
  return (
    <nav aria-label={t("account")} className="flex flex-col">
      <Link href={`/u/${handle}`} className={itemClass}>
        {t("profile")}
      </Link>
      <Link href="/me/credits" className={itemClass}>
        {t("credit")}
        <span className="ml-auto inline-flex items-center gap-1.5 font-mono text-sm font-bold">
          <CreditIcon size={16} className="text-tem" />
          {credit}
        </span>
      </Link>
      <Link href="/me/settings" className={itemClass}>
        {t("settings")}
      </Link>
      <FeedbackLink className={itemClass} />
      {admin ? (
        <Link href="/admin" className={itemClass}>
          {t("admin")}
        </Link>
      ) : null}
    </nav>
  );
}
