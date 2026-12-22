import { PROMPT_KINDS, PROMPT_LANGS, type PromptKind, type PromptLang } from "@montakun/core";
import { getTranslations } from "next-intl/server";
import type { CSSProperties } from "react";
import { Link } from "@/i18n/navigation";
import type { FeedTab, ModelCount } from "@/server/api-types";

export interface FeedFilters {
  tab: FeedTab;
  kind?: PromptKind;
  model?: string;
  lang?: PromptLang;
  q?: string;
}

const STRIPE: Record<PromptKind | "all", string> = {
  all: "var(--color-ink)",
  image: "var(--color-kind-image)",
  video: "var(--color-kind-video)",
  app: "var(--color-kind-app)",
  agent: "var(--color-kind-agent)",
};

/** The home page shuffles; search results stay newest first. */
const defaultTab = (pathname: "/" | "/search"): FeedTab => (pathname === "/" ? "mix" : "new");

/** Query for a link that changes one filter and keeps the others. */
function href(pathname: "/" | "/search", f: FeedFilters, change: Partial<FeedFilters>) {
  const next = { ...f, ...change };
  const query: Record<string, string> = {};
  if (next.tab !== defaultTab(pathname)) query.tab = next.tab;
  if (next.kind) query.kind = next.kind;
  if (next.model) query.model = next.model;
  if (next.lang) query.lang = next.lang;
  if (next.q) query.q = next.q;
  return { pathname, query };
}

/**
 * Tabs For you (home) or New (search) / Top week / Following and chips for kind (with its colour bar), model and prompt
 * language. Plain links: filtering works without JavaScript, is shareable and SSR-rendered.
 */
export async function FeedControls({
  pathname,
  filters: f,
  models,
  signedIn,
}: {
  pathname: "/" | "/search";
  filters: FeedFilters;
  models: ModelCount[];
  signedIn: boolean;
}) {
  const [t, tl] = await Promise.all([getTranslations("feed"), getTranslations("lang")]);
  const tabs: { key: FeedTab; label: string }[] = [
    pathname === "/" ? { key: "mix", label: t("tabMix") } : { key: "new", label: t("tabNew") },
    { key: "top-week", label: t("tabTop") },
    ...(signedIn ? [{ key: "following" as const, label: t("tabFollowing") }] : []),
  ];
  const topModels = models.slice(0, 8);
  if (f.model && !topModels.some((m) => m.model === f.model))
    topModels.push({ model: f.model, count: 0 });

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <nav aria-label={t("tabs")} className="tabs">
        {tabs.map(({ key, label }) => (
          <Link
            key={key}
            href={href(pathname, f, { tab: key })}
            scroll={false}
            aria-current={f.tab === key ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      <nav
        aria-label={t("filters")}
        data-tour="filters"
        className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0"
      >
        {(["all", ...PROMPT_KINDS] as const).map((k) => (
          <Link
            key={k}
            href={href(pathname, f, { kind: k === "all" ? undefined : k })}
            scroll={false}
            className="chip"
            aria-current={(k === "all" && !f.kind) || k === f.kind ? "true" : undefined}
            style={{ "--k": STRIPE[k] } as CSSProperties}
          >
            <i aria-hidden />
            {t(k)}
          </Link>
        ))}
      </nav>
      <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:gap-6">
        {topModels.length > 0 ? (
          <nav
            aria-label={t("modelFilter")}
            className="-mx-4 flex [scrollbar-width:none] items-center gap-1.5 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0"
          >
            <span className="text-ink-muted mr-1 shrink-0 text-sm">{t("modelFilter")}</span>
            <Link
              href={href(pathname, f, { model: undefined })}
              scroll={false}
              className="chip chip-sm"
              aria-current={!f.model ? "true" : undefined}
            >
              {t("anyModel")}
            </Link>
            {topModels.map((m) => (
              <Link
                key={m.model}
                href={href(pathname, f, { model: m.model })}
                scroll={false}
                className="chip chip-sm font-mono"
                aria-current={f.model === m.model ? "true" : undefined}
              >
                {m.model}
              </Link>
            ))}
          </nav>
        ) : null}
        <nav
          aria-label={t("langFilter")}
          className="-mx-4 flex [scrollbar-width:none] items-center gap-1.5 overflow-x-auto px-4 md:mx-0 md:px-0"
        >
          <span className="text-ink-muted mr-1 shrink-0 text-sm">{t("langFilter")}</span>
          <Link
            href={href(pathname, f, { lang: undefined })}
            scroll={false}
            className="chip chip-sm"
            aria-current={!f.lang ? "true" : undefined}
          >
            {t("anyLang")}
          </Link>
          {PROMPT_LANGS.map((l) => (
            <Link
              key={l}
              href={href(pathname, f, { lang: l })}
              scroll={false}
              className="chip chip-sm"
              aria-current={f.lang === l ? "true" : undefined}
            >
              <span className="inline-block first-letter:uppercase">{tl(l)}</span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}

/**
 * Filters for a feed page without waiting for the viewer: only `tab=following` depends on being
 * signed in, so every other URL starts its feed request at once instead of after GET /me.
 */
export async function filtersFor(
  sp: Record<string, string | string[] | undefined>,
  viewer: Promise<unknown>,
  pathname: "/" | "/search",
): Promise<FeedFilters> {
  const f = parseFilters(sp, true, pathname);
  return f.tab === "following" ? parseFilters(sp, Boolean(await viewer), pathname) : f;
}

/** Reads tab/kind/model/lang/q from search params (invalid values are ignored). */
export function parseFilters(
  sp: Record<string, string | string[] | undefined>,
  signedIn: boolean,
  pathname: "/" | "/search",
): FeedFilters {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const tabRaw = one(sp.tab);
  const tab: FeedTab =
    tabRaw === "top-week" || (tabRaw === "following" && signedIn) ? tabRaw : defaultTab(pathname);
  const kindRaw = one(sp.kind);
  const kind = (PROMPT_KINDS as readonly string[]).includes(kindRaw ?? "")
    ? (kindRaw as PromptKind)
    : undefined;
  const langRaw = one(sp.lang);
  const lang = (PROMPT_LANGS as readonly string[]).includes(langRaw ?? "")
    ? (langRaw as PromptLang)
    : undefined;
  const model = one(sp.model)?.trim().slice(0, 80) || undefined;
  const q = one(sp.q)?.trim().slice(0, 200) || undefined;
  return { tab, kind, model, lang, q };
}
