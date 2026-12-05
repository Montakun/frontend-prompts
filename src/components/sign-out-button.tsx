"use client";

import { Button } from "@montaku/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

/** Signs out of the dev cookie or the Supabase session, then reloads the feed. */
export function SignOutButton({ mode }: { mode: "dev" | "supabase" }) {
  const t = useTranslations("nav");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <Button
      variant="vien"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        if (mode === "dev") {
          await fetch("/api/dev/sign-out", { method: "POST" }).catch(() => undefined);
        } else {
          await createSupabaseBrowserClient()?.auth.signOut();
        }
        router.replace("/");
        router.refresh();
      }}
    >
      {t("signOut")}
    </Button>
  );
}
