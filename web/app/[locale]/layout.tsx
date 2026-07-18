import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { headers, cookies } from "next/headers";
import { routing } from "@/i18n/routing";
import { notFound } from "next/navigation";
import "../globals.css";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { WebVitalsReporter } from "@/components/web-vitals-reporter";
import { ScrollProgress } from "@/components/floating/scroll-progress";
import { BackToTop } from "@/components/floating/back-to-top";
import { ToastProvider } from "@/components/toast/toast";
import { KeyboardHelp } from "@/components/command-palette/keyboard-help";
import { JsonLd } from "@/components/seo/json-ld";
import { organizationLd, websiteLd } from "@/lib/seo/structured-data";
import { SITE_NAME, SITE_URL, localizedUrl, hreflangAlternates } from "@/lib/seo/site";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const url = localizedUrl("/", locale);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t("title"), template: `%s · ${SITE_NAME}` },
    description: t("description"),
    alternates: {
      canonical: url,
      languages: hreflangAlternates("/"),
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: t("title"),
      description: t("description"),
      url,
      locale,
      alternateLocale: routing.locales.filter((l) => l !== locale),
    },
    twitter: {
      card: "summary_large_image",
      title: t("title"),
      description: t("description"),
    },
    // iOS "Add to Home Screen" — makes the installed PWA launch full-screen
    // with the brand title. The Android/desktop manifest is served
    // automatically from app/manifest.ts.
    appleWebApp: {
      capable: true,
      title: SITE_NAME,
      statusBarStyle: "black-translucent",
    },
  };
}

/**
 * Mobile theme + viewport settings. `themeColor` matches the page bg
 * so iOS Safari and Android Chrome paint a consistent address-bar
 * tint instead of the default white. `viewportFit: "cover"` lets us
 * use safe-area insets for notched devices later without revisiting
 * this file.
 */
export const viewport: Viewport = {
  // Address-bar tint follows the OS preference (an explicit in-app choice
  // can differ slightly from the bar, which is acceptable).
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
    { media: "(prefers-color-scheme: light)", color: "#f7f8fa" },
  ],
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (
    !(routing.locales as readonly string[]).includes(locale)
  ) notFound();
  const messages = await getMessages();
  // All 11 configured locales are LTR (see i18n/routing.ts). If an RTL
  // locale (ar/he/fa/…) is ever added, switch this to a membership check
  // against an RTL-locale set rather than a single hardcoded "ar".
  const dir = "ltr";
  const t = await getTranslations({ locale, namespace: "nav" });
  // Per-request CSP nonce: middleware.ts attaches a fresh value to the
  // request headers AND surfaces it on the response Content-Security-
  // Policy header. Next.js's App Router auto-threads the nonce onto
  // every framework-injected <script> tag in the SSR HTML whenever the
  // response CSP carries 'nonce-{value}' (which middleware ensures), so
  // this layout does NOT need to forward the value to a <meta> tag,
  // <Script nonce={…}>, or any DOM-visible carrier.
  //
  // F-FE-03: previously the nonce was published to the DOM via
  // <meta http-equiv="x-csp-nonce" content={nonce}>, which let any
  // same-origin script (including a compromised dependency or a
  // successful XSS) read it back and mint nonce-attributed <script>
  // tags — defeating 'strict-dynamic'. That tag has been removed; see
  // the head element below.
  //
  // We still call headers() here to keep this layout's render reactive
  // (Next.js treats any `headers()` access as a per-request signal that
  // disables static rendering for the tree). Without it, the layout
  // could be statically optimised and lose the per-request scope its
  // nested components rely on.
  await headers();
  // Theme: an explicit user choice is persisted in the `theme` cookie and
  // set as data-theme on <html> during SSR (no flash, no inline script —
  // CSP-safe). With no cookie, data-theme is omitted and CSS's
  // prefers-color-scheme drives the initial paint from the OS setting.
  const themeCookie = (await cookies()).get("theme")?.value;
  const theme = themeCookie === "light" || themeCookie === "dark" ? themeCookie : undefined;
  return (
    <html
      lang={locale}
      dir={dir}
      data-theme={theme}
      suppressHydrationWarning
      className={`${inter.variable} ${mono.variable}`}
    >
      <head>
        {/* F-FE-03: The previous <meta http-equiv="x-csp-nonce"> tag
            published the per-request nonce into the DOM, where any
            successful XSS injection (or any same-origin script,
            including a compromised dependency) could simply read it via
            document.querySelector('meta[http-equiv="x-csp-nonce"]') and
            mint nonce-attributed <script> tags — defeating the entire
            'strict-dynamic' + nonce CSP we ship in prod.
            The nonce reaches client code through the proper channel:
            Next.js auto-threads it onto framework-injected <script>
            tags whenever the response Content-Security-Policy header
            carries 'nonce-…' (which middleware.ts ensures). Any custom
            <Script nonce={nonce}> in this layout also receives it via
            the server-side `headers()` read above. There is no
            legitimate consumer that needs to recover the nonce from
            the DOM. */}
        {/*
          Preconnect to the four cross-origin asset hosts we hit from
          almost every page so the browser parallelises DNS + TCP +
          TLS setup with the HTML response, shaving ~100-300 ms off
          the first byte of each subresource.

          • flagcdn.com         — country flag PNGs (every locale switch
                                  + every IP / WHOIS result)
          • basemaps.cartocdn.com / *.basemaps.cartocdn.com — map tiles
                                  (the IP-lookup map dynamically lazy-
                                  loads these on demand)
          • tile.openstreetmap.org — OSM tile fallback
          • api.pwnedpasswords.com  — Have-I-Been-Pwned k-anonymity
                                       endpoint used by the password-leak tool

          We deliberately do NOT use dns-prefetch here because preconnect
          subsumes it on every browser shipped after 2020. dns-prefetch
          would add a redundant DNS query when preconnect is already
          warming the same connection. `crossOrigin="anonymous"` matches
          the CORS mode the images/JSON are actually fetched with — a
          mismatched mode would force the browser to open a second
          connection and waste the preconnect entirely.
        */}
        <link rel="preconnect" href="https://flagcdn.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://basemaps.cartocdn.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://tile.openstreetmap.org" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://api.pwnedpasswords.com" crossOrigin="anonymous" />
        {/*
          Favicon declared manually instead of via the app/icon.png file
          convention. The convention auto-generates a route at /icon.png
          which collides with the static asset at public/icon.png that
          the BrandLink / Hero404 / footer / sign-in <img> tags reference
          — Next.js then returns 500 for /icon.png with
          "conflicting public file and page file". Pointing the favicon
          at the same /public asset keeps both behaviours working.
        */}
        <link rel="icon" type="image/png" href="/icon.png" />
      </head>
      <body className="relative min-h-screen bg-bg font-sans antialiased">
        {/* Decorative top-of-page gradient hairline — animated mini-strip
            that ties the brand colours together across every page. Pure
            CSS so it doesn't ship JS; sits below ScrollProgress's z-50. */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-30 h-px bg-gradient-to-r from-brand/0 via-brand/30 to-brand/0"
        />
        {/* Ambient body backdrop — a very faint mesh wash that lifts the
            dark page surface without competing with content. */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-mesh-2 opacity-[0.12]"
        />
        {/* Site-wide structured data (Organization + WebSite). Non-
            executable JSON-LD data block — CSP-safe without a nonce and
            keeps the tree statically renderable. */}
        <JsonLd data={[organizationLd(), websiteLd()]} />
        <NextIntlClientProvider messages={messages}>
          <ToastProvider>
            {/* Skip-to-content link — invisible until focused. Lets keyboard
                and screen-reader users bypass the nav and jump straight to
                the main content of every page. */}
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60]
                         focus:rounded-lg focus:bg-bg-elevated focus:px-4 focus:py-2 focus:text-sm
                         focus:font-medium focus:text-fg focus:ring-2 focus:ring-brand"
            >
              {t("skip_to_content")}
            </a>
            <ScrollProgress />
            <SiteNav />
            <main
              id="main"
              tabIndex={-1}
              className="mx-auto w-full max-w-6xl 2xl:max-w-7xl px-3 sm:px-4 md:px-6 py-4 sm:py-6 md:py-8 outline-none"
            >
              {children}
            </main>
            <SiteFooter />
            <BackToTop />
            <KeyboardHelp />
            <WebVitalsReporter />
          </ToastProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
