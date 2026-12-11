import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DevSignIn } from "@/components/dev-sign-in";
import { SignInForm } from "@/components/sign-in-form";
import { redirect } from "@/i18n/navigation";
import { env, supabaseConfigured } from "@/lib/env";
import { one } from "@/lib/query";
import { getHealth, getViewer } from "@/server/backend";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("signIn"), robots: { index: false } };
}

export default async function SignInPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const [t, viewer, health] = await Promise.all([
    getTranslations("signIn"),
    getViewer(),
    getHealth(),
  ]);
  if (viewer) return redirect({ href: `/u/${viewer.handle}`, locale });
  const dev = health?.auth === "dev";
  const supa = supabaseConfigured();
  return (
    <section className="wrap py-12 md:py-20">
      <h1 className="font-display max-w-[20ch] text-[36px] font-extrabold tracking-tight md:text-[44px]">
        {t("title")}
      </h1>
      <p className="text-ink-muted mt-3">{t("intro")}</p>
      {one(sp.error) ? (
        <p role="alert" className="mt-4">
          {t("error")}
        </p>
      ) : null}
      {dev ? <DevSignIn next={one(sp.next)} /> : null}
      {supa || !dev ? <SignInForm providers={env().SIGN_IN_PROVIDERS} /> : null}
    </section>
  );
}
