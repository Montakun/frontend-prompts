import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SettingsForm } from "@/components/settings-form";
import { SignOutButton } from "@/components/sign-out-button";
import { redirect } from "@/i18n/navigation";
import { backend, getHealth, getViewer } from "@/server/backend";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("settings"), robots: { index: false } };
}

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await getViewer();
  if (!viewer) return redirect({ href: "/sign-in", locale });
  const [t, profile, health] = await Promise.all([
    getTranslations("settings"),
    backend.user(viewer.handle).catch(() => null),
    getHealth(),
  ]);
  return (
    <section className="wrap py-10 md:py-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-[40px] font-extrabold tracking-tight md:text-[44px]">
          {t("title")}
        </h1>
        <SignOutButton mode={health?.auth ?? "supabase"} />
      </div>
      <SettingsForm viewer={viewer} profile={profile} />
    </section>
  );
}
