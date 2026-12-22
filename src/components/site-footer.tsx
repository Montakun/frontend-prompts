import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { FeedbackLink } from "./feedback-link";
import { FestiveToggle } from "./festive/festive-toggle";
import { LanguageSwitch } from "./language-switch";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  return (
    <footer
      data-ledge="footer"
      className="wrap border-ink text-ink-muted flex flex-wrap justify-between gap-6 border-t pt-7 pb-12 font-mono text-xs leading-relaxed tracking-[0.06em]"
    >
      <span>{t("ledger")}</span>
      <Suspense>
        <LanguageSwitch className="flex items-center gap-1.5 font-sans text-sm tracking-normal md:hidden" />
      </Suspense>
      <span>{t("credit")}</span>
      <nav aria-label={t("legalNav")} className="flex flex-wrap gap-4">
        <Suspense>
          <FeedbackLink className="hover:text-ink underline-offset-2 hover:underline" />
        </Suspense>
        <Link href="/privacy" className="hover:text-ink underline-offset-2 hover:underline">
          {t("privacy")}
        </Link>
        <Link href="/terms" className="hover:text-ink underline-offset-2 hover:underline">
          {t("terms")}
        </Link>
        <FestiveToggle className="hover:text-ink cursor-pointer tracking-[inherit] underline-offset-2 hover:underline" />
      </nav>
    </footer>
  );
}
