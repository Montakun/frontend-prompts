"use client";

import { Button } from "@montakun/ui";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { SignInProvider } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

/**
 * Supabase Auth (shared with Montakun Video). Production shows Google only; GitHub and the email
 * magic link appear when SIGN_IN_PROVIDERS lists them.
 */
export function SignInForm({ providers }: { providers: SignInProvider[] }) {
  const t = useTranslations("signIn");
  const locale = useLocale();
  const [status, setStatus] = useState<"idle" | "sent" | "error">("idle");
  // Which button is waiting: the page leaves for the provider, which takes a moment.
  const [busy, setBusy] = useState<"" | "google" | "github" | "email">("");
  const supabase = createSupabaseBrowserClient();

  if (!supabase) return <p className="text-ink-muted mt-6 max-w-[48ch]">{t("notConfigured")}</p>;

  const redirectTo = `${window.location.origin}/auth/callback?next=/${locale}`;
  const oauth = async (provider: "google" | "github") => {
    setBusy(provider);
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo } });
    if (error) {
      setStatus("error");
      setBusy("");
    }
  };

  return (
    <div className="mt-8 flex max-w-sm flex-col gap-3">
      {providers.includes("google") ? (
        <Button
          variant="muc"
          pending={busy === "google"}
          disabled={Boolean(busy)}
          onClick={() => oauth("google")}
        >
          {t("google")}
        </Button>
      ) : null}
      {providers.includes("github") ? (
        <Button
          variant="vien"
          pending={busy === "github"}
          disabled={Boolean(busy)}
          onClick={() => oauth("github")}
        >
          {t("github")}
        </Button>
      ) : null}
      {providers.includes("email") ? (
        <form
          className="border-rule mt-4 flex flex-col gap-2 border-t pt-6"
          onSubmit={async (e) => {
            e.preventDefault();
            const email = String(new FormData(e.currentTarget).get("email") ?? "");
            setBusy("email");
            const { error } = await supabase.auth.signInWithOtp({
              email,
              options: { emailRedirectTo: redirectTo },
            });
            setStatus(error ? "error" : "sent");
            setBusy("");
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
          <Button type="submit" variant="son" pending={busy === "email"}>
            {t("emailSend")}
          </Button>
        </form>
      ) : null}
      <p role="status" className="text-sm">
        {status === "sent" ? t("emailSent") : status === "error" ? t("error") : ""}
      </p>
    </div>
  );
}
