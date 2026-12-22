import { buttonClass } from "@montakun/ui";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { ShareMode } from "@/lib/share-form";
import { getViewer } from "@/server/backend";
import { ShareSkillForm } from "./share-skill-form";
import { ShareTabs } from "./share-tabs";

/** Body of /post/skill and /post/workflow. Signed-in only. */
export async function SharePage({ mode }: { mode: ShareMode }) {
  const [t, viewer] = await Promise.all([getTranslations("share"), getViewer()]);
  return (
    <section className="wrap py-10 pb-20 md:py-14">
      <ShareTabs current={mode} />
      <h1 className="font-display text-[40px] font-extrabold tracking-tight md:text-[48px]">
        {t(`title_${mode}`)}
      </h1>
      <p className="text-ink-muted mt-2 max-w-[60ch]">{t(`intro_${mode}`)}</p>
      {viewer ? (
        <ShareSkillForm mode={mode} viewerId={viewer.id} />
      ) : (
        <Link href="/sign-in" className={buttonClass("son", "mt-8")}>
          {t("signIn")}
        </Link>
      )}
    </section>
  );
}
