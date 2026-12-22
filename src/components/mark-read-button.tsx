"use client";

import { Button } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { inAction, useAction } from "@/lib/use-action";

export function MarkReadButton() {
  const t = useTranslations("notifications");
  const router = useRouter();
  const { pending, run } = useAction();
  return (
    <Button
      variant="vien"
      pending={pending}
      onClick={() =>
        run("read", async () => {
          await api("/notifications/read", { body: {} }).catch(() => undefined);
          inAction(() => router.refresh());
        })
      }
    >
      {t("markAll")}
    </Button>
  );
}
