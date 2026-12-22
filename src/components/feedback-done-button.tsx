"use client";

import { Button } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { inAction, useAction } from "@/lib/use-action";
import type { FeedbackStatus } from "@/server/api-types";

/** Marks one message done, or puts it back among the new ones. */
export function FeedbackDoneButton({ id, status }: { id: string; status: FeedbackStatus }) {
  const t = useTranslations("feedback");
  const router = useRouter();
  const action = useAction();
  const [failed, setFailed] = useState(false);
  const next = status === "new" ? "done" : "new";
  return (
    <div>
      <Button
        variant="vien"
        className="text-sm"
        pending={action.pending}
        onClick={() => {
          setFailed(false);
          action.run(next, async () => {
            try {
              await api(`/admin/feedback/${id}`, { method: "PATCH", body: { status: next } });
              inAction(() => router.refresh());
            } catch {
              setFailed(true);
            }
          });
        }}
      >
        {t(next === "done" ? "markDone" : "markNew")}
      </Button>
      {failed ? (
        <p role="alert" className="mt-1 text-sm">
          {t("error")}
        </p>
      ) : null}
    </div>
  );
}
