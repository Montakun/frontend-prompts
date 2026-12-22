import { buttonClass } from "@montakun/ui";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function ComingSoon({ title }: { title: string }) {
  const [t, te] = await Promise.all([getTranslations("soon"), getTranslations("errors")]);
  return (
    <section className="wrap py-16 md:py-24">
      <h1 className="font-display text-[44px] font-extrabold tracking-tight">{title}</h1>
      <p className="brush mt-6 text-[34px]">{t("title")}</p>
      <p className="text-ink-muted mt-3 max-w-[48ch]">{t("body")}</p>
      <Link href="/" className={buttonClass("vien", "mt-8")}>
        {te("home")}
      </Link>
    </section>
  );
}
