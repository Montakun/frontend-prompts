import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SharePage } from "@/components/post/share-page";

export const dynamic = "force-dynamic";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("postWorkflow"), robots: { index: false } };
}

/** Share a workflow. Signed-in only. */
export default async function PostWorkflowPage({ params }: { params: Params }) {
  setRequestLocale((await params).locale);
  return <SharePage mode="workflow" />;
}
