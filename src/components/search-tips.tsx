import { cx } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { promptNumber } from "@/lib/format";

/**
 * What the search box understands, as examples to press (Phúc, 2026-12-22: nobody knew that
 * "#600" finds prompt 600). `latestSerial` is a public prompt, so the number always finds one.
 */
export function SearchTips({
  latestSerial,
  className,
}: {
  latestSerial: number;
  className?: string;
}) {
  const t = useTranslations("searchTips");
  const tips = [
    ...(latestSerial ? [{ q: promptNumber(latestSerial), text: t("number") }] : []),
    { q: t("subjectExample"), text: t("subject") },
    { q: "Midjourney", text: t("model") },
  ];
  return (
    <ul aria-label={t("label")} className={cx("flex flex-col gap-1", className)}>
      {tips.map(({ q, text }) => (
        <li key={q}>
          <Link
            href={{ pathname: "/search", query: { q } }}
            className="hover:bg-paper-deep -mx-2 flex min-h-10 items-center gap-3 px-2 py-1 text-sm"
          >
            <span className="w-24 shrink-0">
              <span className="border-rule bg-paper inline-block border px-2 py-0.5 font-mono text-[13px]">
                {q}
              </span>
            </span>
            <span className="text-ink-muted">{text}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
