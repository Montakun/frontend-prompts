"use client";

import { Button, buttonClass, TrashIcon } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { inAction, useAction } from "@/lib/use-action";
import { Dialog } from "./dialog";

/** Edit and delete, on one's own blog post. */
export function ArticleOwnerActions({
  id,
  slug,
  handle,
  editable,
}: {
  id: string;
  slug: string;
  handle: string;
  /** A post a moderator took down cannot be edited back to life. */
  editable: boolean;
}) {
  const t = useTranslations("blog");
  const router = useRouter();
  const action = useAction();
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  const remove = () => {
    setFailed(false);
    action.run("delete", async () => {
      try {
        await api(`/articles/${id}`, { method: "DELETE" });
        inAction(() => {
          router.push(`/u/${handle}?tab=blog`);
          router.refresh();
        });
      } catch {
        setFailed(true);
      }
    });
  };

  return (
    <div className="flex flex-wrap gap-2.5">
      {editable ? (
        <Link
          href={{ pathname: "/post/blog", query: { edit: slug } }}
          className={buttonClass("vien", "text-sm")}
        >
          {t("edit")}
        </Link>
      ) : null}
      <Button variant="vien" className="text-sm" onClick={() => setOpen(true)}>
        <TrashIcon />
        {t("delete")}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        labelledBy={titleId}
        closeLabel={t("cancel")}
        small
      >
        <h2 id={titleId} className="font-display pr-12 text-[26px] font-extrabold">
          {t("deleteTitle")}
        </h2>
        <p className="mt-3">{t("deleteText")}</p>
        {failed ? (
          <p role="alert" className="post-error">
            {t("deleteFailed")}
          </p>
        ) : null}
        <div className="mt-6 flex gap-2.5">
          <Button variant="muc" pending={action.pending} onClick={remove}>
            {t("delete")}
          </Button>
          <Button variant="vien" onClick={() => setOpen(false)}>
            {t("cancel")}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
