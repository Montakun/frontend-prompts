"use client";

import { Button } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { inAction, useAction } from "@/lib/use-action";

/** Signs out of the dev cookie or the Supabase session, then reloads the feed. */
export function SignOutButton({ mode }: { mode: "dev" | "supabase" }) {
  const t = useTranslations("nav");
  const { pending, run } = useAction();
  const router = useRouter();
  return (
    <Button
      variant="vien"
      pending={pending}
      onClick={() =>
        run("signOut", async () => {
          if (mode === "dev") {
            await fetch("/api/dev/sign-out", { method: "POST" }).catch(() => undefined);
          } else {
            // Loaded on click: supabase-js is ~70 KB gzipped and this button sits in the header
            // of every page, so a static import put it in every page's JavaScript.
            const { createSupabaseBrowserClient } = await import("@/lib/supabase/client");
            await createSupabaseBrowserClient()?.auth.signOut();
          }
          inAction(() => {
            router.replace("/");
            router.refresh();
          });
        })
      }
    >
      {t("signOut")}
    </Button>
  );
}
