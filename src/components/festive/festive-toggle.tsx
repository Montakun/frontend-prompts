"use client";

import { useTranslations } from "next-intl";
import { setEffectsOff, useEffectsOff, useFestiveToday } from "@/lib/festive/store";

/** "Turn effects off" for the menus and the footer; shown only on days that have an effect. */
export function FestiveToggle({ className }: { className?: string }) {
  const t = useTranslations("festive");
  const today = useFestiveToday();
  const off = useEffectsOff();
  if (!today) return null;
  return (
    <button type="button" className={className} onClick={() => setEffectsOff(!off)}>
      {off ? t("turnOn") : t("turnOff")}
    </button>
  );
}
