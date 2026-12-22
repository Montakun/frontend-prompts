import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SharePage } from "@/components/post/share-page";

export const dynamic = "force-dynamic";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("postSkill"), robots: { index: false } };
}

/** Share a skill. Signed-in only. */
export default async function PostSkillPage({ params }: { params: Params }) {
  setRequestLocale((await params).locale);
  return <SharePage mode="skill" />;
}
