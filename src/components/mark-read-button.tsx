"use client";

import { Button } from "@montaku/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";

export function MarkReadButton() {
  const t = useTranslations("notifications");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="vien"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await api("/notifications/read", { body: {} }).catch(() => undefined);
        router.refresh();
        setBusy(false);
      }}
    >
      {t("markAll")}
    </Button>
  );
}
