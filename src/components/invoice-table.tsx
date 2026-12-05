import { formatSerial } from "@montaku/core";
import { getFormatter, getTranslations } from "next-intl/server";
import type { Detail } from "@/server/api-types";
import { licenseKey } from "./format";

/** Receipt-style table with dotted leaders. "Credit earned" row only for the owner. */
export async function InvoiceTable({
  prompt: p,
  creditEarned,
}: {
  prompt: Detail;
  creditEarned?: number;
}) {
  const [t, tk, tl, tlic, format] = await Promise.all([
    getTranslations("detail"),
    getTranslations("feed"),
    getTranslations("lang"),
    getTranslations("license"),
    getFormatter(),
  ]);
  const params = Object.entries(p.params)
    .map(([k, v]) => `${k} ${v}`)
    .join(" · ");
  const rows: [string, string][] = [
    [t("serial"), formatSerial(p.serial)],
    [t("kind"), tk(p.kind)],
    [t("model"), p.model],
    ...(params ? ([[t("params"), params]] as [string, string][]) : []),
    ...(p.seed != null ? ([[t("seed"), String(p.seed)]] as [string, string][]) : []),
    [t("promptLang"), tl(p.lang)],
    [t("posted"), format.dateTime(new Date(p.publishedAt), { dateStyle: "medium" })],
    [t("copies"), format.number(p.copyCount)],
    [t("remixes"), t("remixCount", { n: p.remixCount })],
    [t("license"), tlic(licenseKey(p.license))],
    ...(creditEarned != null
      ? ([[t("creditEarned"), format.number(creditEarned)]] as [string, string][])
      : []),
  ];
  return (
    <table className="mt-7 w-full border-collapse text-[14.5px]">
      <caption className="sr-only">{t("invoice")}</caption>
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <th
              scope="row"
              className="text-ink-muted py-2 pr-2 text-left align-bottom font-normal whitespace-nowrap"
            >
              {k}
            </th>
            <td className="leader" aria-hidden />
            <td
              className={
                k === t("params")
                  ? "min-w-[14ch] py-2 pl-2 text-right align-bottom font-mono text-[13.5px] break-words"
                  : "py-2 pl-2 text-right align-bottom font-mono text-[13.5px] whitespace-nowrap"
              }
            >
              {v}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
