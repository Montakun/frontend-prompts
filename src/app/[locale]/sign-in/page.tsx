import { getTranslations, setRequestLocale } from "next-intl/server";
import { SignInForm } from "@/components/sign-in-form";

export default async function SignInPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("signIn");
  return (
    <section className="wrap py-12 md:py-20">
      <h1 className="font-display max-w-[20ch] text-[36px] font-extrabold tracking-tight md:text-[44px]">
        {t("title")}
      </h1>
      <SignInForm />
    </section>
  );
}
