"use client";

import { Button } from "@montaku/ui";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

/** Google, GitHub and email magic link through Supabase Auth (shared with Montaku Video). */
export function SignInForm() {
  const t = useTranslations("signIn");
  const locale = useLocale();
  const [status, setStatus] = useState<"idle" | "sent" | "error">("idle");
  const supabase = createSupabaseBrowserClient();

  if (!supabase) return <p className="text-ink-muted mt-6 max-w-[48ch]">{t("notConfigured")}</p>;

  const redirectTo = `${window.location.origin}/auth/callback?next=/${locale}`;
  const oauth = async (provider: "google" | "github") => {
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo } });
    if (error) setStatus("error");
  };

  return (
    <div className="mt-8 flex max-w-sm flex-col gap-3">
      <Button variant="muc" onClick={() => oauth("google")}>
        {t("google")}
      </Button>
      <Button variant="vien" onClick={() => oauth("github")}>
        {t("github")}
      </Button>
      <form
        className="border-rule mt-4 flex flex-col gap-2 border-t pt-6"
        onSubmit={async (e) => {
          e.preventDefault();
          const email = String(new FormData(e.currentTarget).get("email") ?? "");
          const { error } = await supabase.auth.signInWithOtp({
            email,
            options: { emailRedirectTo: redirectTo },
          });
          setStatus(error ? "error" : "sent");
        }}
      >
        <label htmlFor="email" className="text-sm font-medium">
          {t("emailLabel")}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="border-ink bg-paper-raised h-11 border px-3"
        />
        <Button type="submit" variant="son">
          {t("emailSend")}
        </Button>
      </form>
      <p role="status" className="text-sm">
        {status === "sent" ? t("emailSent") : status === "error" ? t("error") : ""}
      </p>
    </div>
  );
}
