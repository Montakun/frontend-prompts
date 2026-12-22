import { PROMPT_KINDS, PROMPT_LANGS, type PromptKind, type PromptLang } from "@montakun/core";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { type CSSProperties, Suspense } from "react";
import { Link } from "@/i18n/navigation";
import type { FeedTab, ModelCount } from "@/server/api-types";
import { ModelPicker } from "./model-picker";

export interface FeedFilters {
  tab: FeedTab;
  kind?: PromptKind;
  /** Prompts made with any of these. */
  model?: string[];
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

/** The backend takes at most this many. */
const MAX_MODELS = 30;

/** Query for a link that changes one filter and keeps the others. */
function href(pathname: "/" | "/search", f: FeedFilters, change: Partial<FeedFilters>) {
  const next = { ...f, ...change };
  const query: Record<string, string | string[]> = {};
  if (next.tab !== defaultTab(pathname)) query.tab = next.tab;
  if (next.kind) query.kind = next.kind;
  if (next.model?.length) query.model = next.model;
  if (next.lang) query.lang = next.lang;
  if (next.q) query.q = next.q;
  return { pathname, query };
}

/**
 * Tabs For you (home) or New (search) / Top week / Following and chips for kind (with its colour bar), model and prompt
 * language. Plain links: filtering works without JavaScript, is shareable and SSR-rendered.
 * rel="nofollow": models combine freely, so the links never end for a crawler (see app/robots.ts).
 */
export async function FeedControls({
  pathname,
  filters: f,
  models,
  signedIn,
}: {
  pathname: "/" | "/search";
  filters: FeedFilters;
  /** Not awaited here: the rest of the controls shows without it. */
  models: Promise<ModelCount[]>;
  signedIn: boolean;
}) {
  const [t, tl] = await Promise.all([getTranslations("feed"), getTranslations("lang")]);
  const tabs: { key: FeedTab; label: string }[] = [
    pathname === "/" ? { key: "mix", label: t("tabMix") } : { key: "new", label: t("tabNew") },
    { key: "top-week", label: t("tabTop") },
    ...(signedIn ? [{ key: "following" as const, label: t("tabFollowing") }] : []),
  ];

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <nav aria-label={t("tabs")} className="tabs">
        {tabs.map(({ key, label }) => (
          <Link
            key={key}
            rel="nofollow"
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
            rel="nofollow"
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
        <Suspense fallback={<ModelFilter pathname={pathname} filters={f} models={[]} />}>
          <LoadedModelFilter pathname={pathname} filters={f} models={models} />
        </Suspense>
        <nav
          aria-label={t("langFilter")}
          className="-mx-4 flex [scrollbar-width:none] items-center gap-1.5 overflow-x-auto px-4 md:mx-0 md:px-0"
        >
          <span className="text-ink-muted mr-1 shrink-0 text-sm">{t("langFilter")}</span>
          <Link
            rel="nofollow"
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
              rel="nofollow"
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

type ModelFilterProps = { pathname: "/" | "/search"; filters: FeedFilters };

async function LoadedModelFilter({
  models,
  ...rest
}: ModelFilterProps & { models: Promise<ModelCount[]> }) {
  return <ModelFilter {...rest} models={await models} />;
}

/** Each chip adds or removes one model; the button lists them all, to pick several at once. */
function ModelFilter({
  pathname,
  filters: f,
  models,
}: ModelFilterProps & { models: ModelCount[] }) {
  const t = useTranslations("feed");
  const picked = f.model ?? [];
  const top = models.slice(0, 8).map((m) => m.model);
  const chips = [...top, ...picked.filter((m) => !top.includes(m))];
  const toggled = (m: string) =>
    picked.includes(m) ? picked.filter((x) => x !== m) : [...picked, m];
  return (
    <nav
      aria-label={t("modelFilter")}
      className="-mx-4 flex [scrollbar-width:none] items-center gap-1.5 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0"
    >
      <span className="text-ink-muted mr-1 shrink-0 text-sm">{t("modelFilter")}</span>
      {models.length > 1 ? (
        <ModelPicker
          key={picked.join("|")}
          models={models}
          picked={picked}
          max={MAX_MODELS}
          target={href(pathname, f, { model: undefined })}
        />
      ) : null}
      <Link
        rel="nofollow"
        href={href(pathname, f, { model: undefined })}
        scroll={false}
        className="chip chip-sm"
        aria-current={picked.length === 0 ? "true" : undefined}
      >
        {t("anyModel")}
      </Link>
      {chips.map((m) => (
        <Link
          key={m}
          rel="nofollow"
          href={href(pathname, f, { model: toggled(m) })}
          scroll={false}
          className="chip chip-sm font-mono"
          aria-current={picked.includes(m) ? "true" : undefined}
        >
          {m}
          {picked.includes(m) ? <span aria-hidden>×</span> : null}
        </Link>
      ))}
    </nav>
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
  const models = [sp.model ?? []].flat().map((m) => m.trim().slice(0, 80));
  const model = [...new Set(models.filter(Boolean))].slice(0, MAX_MODELS);
  const q = one(sp.q)?.trim().slice(0, 200) || undefined;
  return { tab, kind, model: model.length ? model : undefined, lang, q };
}
