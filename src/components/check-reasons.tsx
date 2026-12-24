import { useTranslations } from "next-intl";
import type { ContentCheck } from "@/server/api-types";

/** Why a post is not public yet, in the words of the system model. */
export function CheckReasons({ check }: { check: ContentCheck | null | undefined }) {
  const t = useTranslations("blog");
  if (!check || check.verdict === "error") return <p>{t("unchecked")}</p>;
  if (check.verdict === "valid") return <p>{t("heldByModerator")}</p>;
  return (
    <>
      {check.summary ? <p>{check.summary}</p> : null}
      {check.reasons.length ? (
        <ul className="mt-2 list-disc pl-5">
          {check.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
