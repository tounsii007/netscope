import { routing } from "@/i18n/routing";

/**
 * Central SEO helpers — canonical URLs, hreflang alternates, Open Graph
 * locale blocks, and schema.org JSON-LD builders.
 *
 * All pure functions (no next-intl/server, no async) so they're trivially
 * unit-testable and usable from both `generateMetadata` and the
 * locale-agnostic `sitemap.ts` / `robots.ts` route handlers.
 *
 * Locale handling mirrors the app's routing config
 * (`localePrefix: "as-needed"`): the default locale (`en`) is served at the
 * bare path (`/whois`), every other locale under its prefix (`/de/whois`).
 */

/** Canonical production origin, no trailing slash. Overridable per-env. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://traceronix.io"
).replace(/\/+$/, "");

/**
 * Facebook/Open Graph locale codes (`language_TERRITORY`) keyed by our
 * next-intl locale ids. `og:locale` wants the territory form, unlike the
 * bare ISO-639 code that hreflang uses.
 */
const OG_LOCALES: Record<string, string> = {
  en: "en_US",
  de: "de_DE",
  fr: "fr_FR",
  es: "es_ES",
  it: "it_IT",
  pl: "pl_PL",
  ru: "ru_RU",
  uk: "uk_UA",
  tr: "tr_TR",
  hi: "hi_IN",
  zh: "zh_CN",
};

/**
 * Turn a bare, locale-less route (`/whois`, or `/` for home) into the
 * locale-prefixed pathname per `localePrefix: "as-needed"`.
 *
 *   localizedPath("en", "/whois") → "/whois"
 *   localizedPath("de", "/whois") → "/de/whois"
 *   localizedPath("en", "/")      → "/"
 *   localizedPath("de", "/")      → "/de"
 */
export function localizedPath(locale: string, path: string): string {
  const clean = path === "/" ? "" : `/${path.replace(/^\/+|\/+$/g, "")}`;
  if (locale === routing.defaultLocale) return clean || "/";
  return `/${locale}${clean}`;
}

/** Absolute URL (origin + locale-prefixed path). Used by the sitemap. */
export function absoluteUrl(locale: string, path: string): string {
  return `${SITE_URL}${localizedPath(locale, path)}`;
}

/**
 * Build the `alternates` block for a page's metadata: a locale-correct
 * `canonical` plus a full `hreflang` set (every locale + `x-default`).
 *
 * Values are returned as absolute URLs so the result is unambiguous
 * regardless of whether `metadataBase` is set on the consuming route.
 *
 *   alternatesFor("de", "/whois") → {
 *     canonical: "https://…/de/whois",
 *     languages: { en: "https://…/whois", de: "https://…/de/whois", …,
 *                  "x-default": "https://…/whois" },
 *   }
 */
export function alternatesFor(locale: string, path: string) {
  const languages: Record<string, string> = {};
  for (const loc of routing.locales) {
    languages[loc] = absoluteUrl(loc, path);
  }
  languages["x-default"] = absoluteUrl(routing.defaultLocale, path);
  return {
    canonical: absoluteUrl(locale, path),
    languages,
  };
}

/**
 * `openGraph.locale` + `alternateLocale` for the active locale. Spread
 * into a page/layout `openGraph` object.
 */
export function ogLocale(locale: string) {
  return {
    locale: OG_LOCALES[locale] ?? OG_LOCALES[routing.defaultLocale],
    alternateLocale: routing.locales
      .filter((l) => l !== locale)
      .map((l) => OG_LOCALES[l] ?? l),
  };
}

/* ────────────────────────────────────────────────────────────────────────
 * schema.org JSON-LD builders. Each returns a plain object ready to hand
 * to the <JsonLd> component. Kept minimal and accurate — only claims we
 * can stand behind (free web tool, no fake ratings/FAQ) so we don't trip
 * Google's structured-data spam policies.
 * ──────────────────────────────────────────────────────────────────── */

const ORGANIZATION = {
  "@type": "Organization",
  name: "Traceronix",
  url: SITE_URL,
  logo: `${SITE_URL}/icon.png`,
} as const;

/** Sitewide publisher entity — emitted once on the home page. */
export function organizationSchema() {
  return { "@context": "https://schema.org", ...ORGANIZATION };
}

/** The site as a whole — emitted on the home page, per active locale. */
export function webSiteSchema(locale: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Traceronix",
    url: absoluteUrl(locale, "/"),
    inLanguage: locale,
    publisher: ORGANIZATION,
  };
}

/** A single tool as a free, web-based SoftwareApplication. */
export function softwareApplicationSchema(opts: {
  name: string;
  description: string;
  url: string;
  inLanguage: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: opts.name,
    description: opts.description,
    url: opts.url,
    inLanguage: opts.inLanguage,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any (web-based)",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    publisher: ORGANIZATION,
  };
}

/** Breadcrumb trail (Home › Tool) for a tool page. */
export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}
