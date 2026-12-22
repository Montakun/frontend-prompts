import { buttonClass } from "@montakun/ui";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("errors");
  return (
    <section className="wrap py-24">
      <h1 className="brush text-[44px]">{t("notFoundTitle")}</h1>
      <p className="text-ink-muted mt-4">{t("notFoundBody")}</p>
      <Link href="/" className={buttonClass("vien", "mt-8")}>
        {t("home")}
      </Link>
    </section>
  );
}
