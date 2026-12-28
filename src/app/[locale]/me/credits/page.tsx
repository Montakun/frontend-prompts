import { buttonClass, CreditStamp } from "@montakun/ui";
import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { percent, signedAmount } from "@/lib/format";
import { one } from "@/lib/query";
import { backend, getViewer } from "@/server/backend";

// Owner-only: depends on the session cookie, never prerender.
export const dynamic = "force-dynamic";

/** Credit spent on the assistant is a "spend" like a try-run; its reason tells them apart. */
const ASK_LABELS: Record<string, "type_ask" | "type_ask_refund" | "type_ask_clarify"> = {
  ask: "type_ask",
  ask_failed: "type_ask_refund",
  ask_clarify: "type_ask_clarify",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("wallet"), robots: { index: false, follow: false } };
}

/**
 * Credit wallet (SRS screen 5, UC-PR-06, T-CR-04). View only: no exchange, transfer or
 * withdrawal anywhere. Credit numbers live only on this owner page and the header stamp.
 */
export default async function CreditsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const cursor = one((await searchParams).cursor);
  // Asked together with the viewer, not after it: signed out, the backend answers 401 → null.
  const [t, tn, tf, format, viewer, wallet] = await Promise.all([
    getTranslations("credit"),
    getTranslations("nav"),
    getTranslations("footer"),
    getFormatter(),
    getViewer(),
    backend.wallet(cursor),
  ]);
  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: "medium" });
  const n = (x: number) => format.number(x);

  const pendingRows = wallet?.entries.items.filter((e) => e.status === "pending") ?? [];
  const isEmpty =
    wallet && wallet.available === 0 && wallet.pending === 0 && wallet.entries.items.length === 0;

  return (
    <section className="wrap py-10 pb-28 md:py-16 md:pb-28">
      <h1 className="font-display text-[40px] font-extrabold tracking-tight md:text-[44px]">
        {t("title")}
      </h1>
      {!viewer || !wallet ? (
        <Link href="/sign-in" className={buttonClass("son", "mt-6")}>
          {t("signIn")}
        </Link>
      ) : (
        <>
          <p className="text-ink-muted mt-2">{t("intro")}</p>

          {isEmpty ? (
            <div className="mt-10 max-w-[34ch]">
              <p className="brush text-[34px]">{t("empty")}</p>
              <p className="mt-3 text-[17px]">{t("emptyHow")}</p>
              <Link href="/post" className={buttonClass("son", "mt-6")}>
                {tn("post")}
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-10 grid gap-10 md:grid-cols-[auto_1fr_1fr] md:items-start md:gap-14">
                <div className="h-[120px] w-[150px] pt-2 pl-2">
                  <div className="origin-top-left scale-[1.9]">
                    <CreditStamp
                      amount={n(wallet.available)}
                      label={t("stampLabel")}
                      title={t("stampTitle")}
                    />
                  </div>
                </div>
                <dl className="flex flex-col gap-5">
                  <div>
                    <dt className="text-ink-muted text-sm">{t("available")}</dt>
                    <dd className="font-mono text-[34px] leading-tight">{n(wallet.available)}</dd>
                    <dd className="mt-1 text-sm">
                      {t("tryRunsLeft", {
                        runs: Math.max(
                          0,
                          Math.floor(wallet.available / (viewer.credit.tryRunCost ?? 1)),
                        ),
                      })}
                    </dd>
                    <dd className="text-ink-muted mt-1 max-w-[36ch] text-[13px]">{t("earnHow")}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted text-sm">{t("pending")}</dt>
                    <dd className="font-mono text-[24px] leading-tight">{n(wallet.pending)}</dd>
                    <dd>
                      {pendingRows.length ? (
                        <ul className="mt-1.5 text-sm">
                          {pendingRows.map((e) => (
                            <li key={e.id} className="font-mono">
                              {t("pendingUntil", {
                                amount: signedAmount(e.amount, locale),
                                date: e.availableAt ? date(e.availableAt) : "—",
                              })}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-ink-muted text-sm">{t("pendingNone")}</p>
                      )}
                    </dd>
                  </div>
                </dl>
                <div>
                  <h2 className="font-semibold">{t("month")}</h2>
                  <p className="mt-1 font-mono text-sm">
                    {t("monthOf", { earned: n(wallet.month.earned), cap: n(wallet.month.cap) })}
                  </p>
                  <div
                    className="meter mt-2"
                    role="progressbar"
                    aria-label={t("month")}
                    aria-valuemin={0}
                    aria-valuemax={wallet.month.cap}
                    aria-valuenow={wallet.month.earned}
                  >
                    <span style={{ width: `${percent(wallet.month.earned, wallet.month.cap)}%` }} />
                  </div>
                  <p className="text-ink-muted mt-2 text-[13px]">{t("monthNote")}</p>
                </div>
              </div>

              <section className="mt-14" aria-labelledby="ms-h">
                <h2 id="ms-h" className="font-display text-[26px] font-extrabold tracking-tight">
                  {t("milestones")}
                </h2>
                {wallet.nextMilestones.length ? (
                  <ul className="mt-4 grid gap-5 md:grid-cols-2">
                    {wallet.nextMilestones.map((m) => (
                      <li key={m.promptId} className="border-rule border-t border-dashed pt-3">
                        <Link href={`/p/${m.slug}`} className="font-semibold hover:underline">
                          {m.title}
                        </Link>
                        {m.next ? (
                          <>
                            <p className="mt-1 font-mono text-sm">
                              {t("milestoneRow", {
                                likes: n(Math.floor(m.validLikes)),
                                target: n(m.next.validLikes),
                                credit: n(m.next.credit),
                              })}
                            </p>
                            <div
                              className="meter mt-2"
                              role="progressbar"
                              aria-label={m.title}
                              aria-valuemin={0}
                              aria-valuemax={m.next.validLikes}
                              aria-valuenow={Math.floor(m.validLikes)}
                            >
                              <span
                                style={{ width: `${percent(m.validLikes, m.next.validLikes)}%` }}
                              />
                            </div>
                          </>
                        ) : (
                          <p className="text-ink-muted mt-1 text-sm">{t("milestoneDone")}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-ink-muted mt-3">{t("milestonesEmpty")}</p>
                )}
              </section>

              <section className="mt-14" aria-labelledby="hist-h">
                <h2 id="hist-h" className="font-display text-[26px] font-extrabold tracking-tight">
                  {t("history")}
                </h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[560px] border-collapse text-left text-[15px]">
                    <thead>
                      <tr className="border-ink text-ink-muted border-b text-sm">
                        <th scope="col" className="py-2 pr-4 font-medium">
                          {t("date")}
                        </th>
                        <th scope="col" className="py-2 pr-4 font-medium">
                          {t("reason")}
                        </th>
                        <th scope="col" className="py-2 pr-4 text-right font-medium">
                          {t("amount")}
                        </th>
                        <th scope="col" className="py-2 font-medium">
                          {t("status")}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {wallet.entries.items.map((e) => (
                        <tr key={e.id} className="border-rule border-b border-dashed">
                          <td className="py-2.5 pr-4 font-mono text-sm whitespace-nowrap">
                            {date(e.createdAt)}
                          </td>
                          <td className="py-2.5 pr-4">
                            {t(ASK_LABELS[e.reason ?? ""] ?? `type_${e.type}`)}
                            {e.prompt ? (
                              <>
                                {" · "}
                                <Link
                                  href={`/p/${e.prompt.slug}`}
                                  className="underline underline-offset-4"
                                >
                                  {e.prompt.title}
                                </Link>
                              </>
                            ) : e.type === "clawback" && e.reason ? (
                              <span className="text-ink-muted"> · {e.reason}</span>
                            ) : null}
                          </td>
                          <td
                            className={`py-2.5 pr-4 text-right font-mono tabular-nums ${e.status === "revoked" ? "text-ink-muted line-through" : ""}`}
                          >
                            {signedAmount(e.amount, locale)}
                          </td>
                          <td className="py-2.5 text-sm">
                            {e.status === "pending"
                              ? t("statusPending")
                              : e.status === "available"
                                ? t("statusAvailable")
                                : t("statusRevoked")}
                            {e.status === "pending" && e.availableAt ? (
                              <span className="text-ink-muted"> · {date(e.availableAt)}</span>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {wallet.entries.nextCursor ? (
                  <Link
                    href={{ pathname: "/me/credits", query: { cursor: wallet.entries.nextCursor } }}
                    className={buttonClass("vien", "mt-4")}
                  >
                    {t("more")}
                  </Link>
                ) : null}
              </section>
            </>
          )}
        </>
      )}
      <p
        className="bg-paper border-ink text-ink fixed inset-x-0 bottom-[68px] z-10 border-t px-4 py-2.5 text-center font-mono text-[12.5px] tracking-[0.04em] md:bottom-0"
        data-testid="wallet-footer"
      >
        {tf("credit")}
      </p>
    </section>
  );
}
