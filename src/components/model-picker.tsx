"use client";

import { Button } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { type usePathname, useRouter } from "@/i18n/navigation";
import type { ModelCount } from "@/server/api-types";
import { Dialog } from "./dialog";

/**
 * Every model in one list with checkboxes (Phúc, 2026-12-22): tick several, then load the feed
 * once. The chips beside it do the same one model at a time and work without JavaScript.
 */
export function ModelPicker({
  models,
  picked,
  max,
  target,
}: {
  models: ModelCount[];
  picked: string[];
  max: number;
  /** The current page and its other filters, without a model. */
  target: { pathname: ReturnType<typeof usePathname>; query: Record<string, string | string[]> };
}) {
  const t = useTranslations("feed");
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [ticked, setTicked] = useState(picked);
  const [find, setFind] = useState("");
  const [pending, start] = useTransition();

  const close = () => {
    setOpen(false);
    setTicked(picked);
    setFind("");
  };
  // What is already picked comes first, also when no public prompt uses it any more.
  const count = (model: string) => models.find((m) => m.model === model)?.count ?? 0;
  const names = [
    ...picked.map((model) => ({ model, count: count(model) })),
    ...models.filter((m) => !picked.includes(m.model)),
  ];
  const needle = find.trim().toLowerCase();
  const shown = names.filter((m) => m.model.toLowerCase().includes(needle));

  return (
    <>
      <button
        type="button"
        className="chip chip-sm"
        aria-haspopup="dialog"
        aria-busy={pending || undefined}
        onClick={() => setOpen(true)}
      >
        {t("pickModels")}
        {picked.length ? <b className="font-mono">{picked.length}</b> : null}
      </button>
      <Dialog
        open={open}
        onClose={close}
        labelledBy={`${id}-title`}
        closeLabel={t("closeModels")}
        small
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setOpen(false);
            const query = ticked.length ? { ...target.query, model: ticked } : target.query;
            start(() => router.push({ pathname: target.pathname, query }, { scroll: false }));
          }}
        >
          <h2 id={`${id}-title`} className="font-display pr-12 text-2xl font-extrabold">
            {t("pickModels")}
          </h2>
          <p className="text-ink-muted mt-1 text-sm">{t("pickModelsHint")}</p>
          <input
            type="search"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            aria-label={t("findModel")}
            placeholder={t("findModel")}
            className="field mt-4 h-11"
          />
          <ul className="border-rule mt-3 max-h-[min(46vh,420px)] overflow-y-auto border-y">
            {shown.map(({ model, count }) => {
              const on = ticked.includes(model);
              return (
                <li key={model}>
                  <label className="hover:bg-paper-deep flex min-h-11 cursor-pointer items-center gap-3 px-2">
                    <input
                      type="checkbox"
                      className="accent-son h-[18px] w-[18px] shrink-0"
                      checked={on}
                      disabled={!on && ticked.length >= max}
                      onChange={() =>
                        setTicked(on ? ticked.filter((m) => m !== model) : [...ticked, model])
                      }
                    />
                    <span className="min-w-0 flex-1 font-mono text-sm break-words">{model}</span>
                    {count ? (
                      <span className="text-ink-muted font-mono text-xs tabular-nums">{count}</span>
                    ) : null}
                  </label>
                </li>
              );
            })}
            {shown.length === 0 ? (
              <li className="text-ink-muted px-2 py-4 text-sm">{t("noModel")}</li>
            ) : null}
          </ul>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <Button variant="vien" disabled={ticked.length === 0} onClick={() => setTicked([])}>
              {t("untickModels")}
            </Button>
            <Button variant="muc" type="submit">
              {t("showModels", { count: ticked.length })}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
