import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Be_Vietnam_Pro, Bricolage_Grotesque, IBM_Plex_Mono } from "next/font/google";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { Analytics } from "@/components/analytics";
import { AskWidget } from "@/components/ask/ask-widget";
import { FestiveEffects } from "@/components/festive/festive-effects";
import { LocaleNudge } from "@/components/locale-nudge";
import { MobileTabs } from "@/components/mobile-tabs";
import { NavProgress } from "@/components/nav-progress";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { routing } from "@/i18n/routing";
import { env } from "@/lib/env";
import { backend, getViewer } from "@/server/backend";
import "../globals.css";

// Self-hosted by next/font, split by unicode-range: /en pages only fetch Latin files (NFR-UI-04).
// "swap": text shows at once in a fallback of nearly the same width, then takes its real font
// whenever the file arrives. Not "optional": a file that misses the first ~100 ms is then ignored
// until the next full page load, and in-site links never do one, so the whole visit stayed in Arial.
const ui = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ui-src",
  display: "swap",
});
const display = Bricolage_Grotesque({
  subsets: ["latin", "vietnamese"],
  weight: ["800"],
  variable: "--font-display-src",
  display: "swap",
});
// The one cut the site uses (weight 800, INFM 100, BNCE 0; Latin and Vietnamese): 33 KB. The
// variable file from Google Fonts is 170 KB and made the headline change font seconds later.
const brush = localFont({
  src: "../../fonts/shantell-sans-800.woff2",
  weight: "800",
  variable: "--font-brush-src",
  display: "swap",
});
const mono = IBM_Plex_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "700"],
  variable: "--font-mono-src",
  display: "swap",
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(env().NEXT_PUBLIC_SITE_URL),
    title: { default: t("title"), template: `%s · Montakun Prompts` },
    description: t("description"),
    openGraph: {
      title: t("title"),
      description: t("description"),
      locale: locale === "vi" ? "vi_VN" : "en_US",
      alternateLocale: locale === "vi" ? "en_US" : "vi_VN",
      siteName: "Montakun Prompts",
      type: "website",
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function LocaleLayout({
  children,
  modal,
  params,
}: {
  children: ReactNode;
  modal: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [viewer, latestSerial, t] = await Promise.all([
    getViewer(),
    backend.latestSerial(),
    getTranslations({ locale, namespace: "nav" }),
  ]);

  return (
    <html
      lang={locale}
      className={`${ui.variable} ${display.variable} ${brush.variable} ${mono.variable}`}
    >
      <body className="phieu-paper phieu-grain min-h-screen pb-[68px] md:pb-0">
        <NextIntlClientProvider>
          <a
            href="#main"
            className="bg-ink text-paper sr-only z-50 px-4 py-2 focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
          >
            {t("skip")}
          </a>
          <Suspense>
            <NavProgress />
          </Suspense>
          <SiteHeader viewer={viewer} latestSerial={latestSerial} />
          <Suspense>
            <LocaleNudge />
          </Suspense>
          <main id="main">{children}</main>
          {modal}
          <SiteFooter />
          <MobileTabs />
          <FestiveEffects />
          <Analytics />
          <AskWidget signedIn={Boolean(viewer)} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
