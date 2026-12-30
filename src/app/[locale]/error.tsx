"use client";

import { Button } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { reportError } from "@/lib/analytics";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("errors");
  useEffect(() => {
    console.error(error);
    reportError(error);
  }, [error]);
  return (
    <section className="wrap py-24">
      <h1 className="brush text-[44px]">{t("title")}</h1>
      <p className="text-ink-muted mt-4">{t("body")}</p>
      <Button variant="vien" className="mt-8" onClick={reset}>
        {t("retry")}
      </Button>
    </section>
  );
}
