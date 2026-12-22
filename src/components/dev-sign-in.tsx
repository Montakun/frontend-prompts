"use client";

import { Avatar } from "@montakun/ui";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Author } from "@/server/api-types";

/** Dev sign-in picker, shown only when GET /api/health says auth: "dev". */
export function DevSignIn({ next }: { next?: string }) {
  const t = useTranslations("signIn");
  const locale = useLocale();
  const [users, setUsers] = useState<Author[] | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    api<{ items: Author[] }>("/dev/users")
      .then((r) => setUsers(r.items))
      .catch(() => setUsers([]));
  }, []);

  async function signIn(handle: string) {
    setBusy(handle);
    setError(false);
    try {
      await api("/dev/sign-in", { body: { handle } });
      const target =
        next && /^\/(en|vi)(\/|$)/.test(next) && !next.startsWith("//") ? next : `/${locale}`;
      window.location.assign(target);
    } catch {
      setError(true);
      setBusy("");
    }
  }

  return (
    <section
      aria-labelledby="dev-h"
      className="border-ink-muted mt-8 max-w-md border border-dashed p-5"
    >
      <h2 id="dev-h" className="font-mono text-xs tracking-[0.14em] uppercase">
        {t("devTitle")}
      </h2>
      <p className="text-ink-muted mt-1 text-sm">{t("devIntro")}</p>
      {users === null ? (
        <div className="mt-4 flex flex-col gap-2" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} className="bg-paper-deep h-12" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <p className="mt-4">{t("devEmpty")}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {users.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                disabled={Boolean(busy)}
                aria-busy={busy === u.handle || undefined}
                onClick={() => void signIn(u.handle)}
                aria-label={t("devAs", { name: `${u.displayName} (@${u.handle})` })}
                className="btn btn-vien w-full justify-start gap-3 px-3"
              >
                <Avatar name={u.displayName} src={u.avatarUrl} size={28} />
                <span className="flex-1 text-left">{u.displayName}</span>
                <span className="text-ink-muted font-mono text-xs font-normal">@{u.handle}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {error ? (
        <p role="alert" className="mt-3 text-sm">
          {t("error")}
        </p>
      ) : null}
    </section>
  );
}
