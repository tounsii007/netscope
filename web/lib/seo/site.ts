/**
 * Canonical site constants + locale-aware URL / hreflang helpers.
 *
 * Single source of truth for how a route maps to an absolute, locale-
 * correct URL under our `localePrefix: "as-needed"` routing (see
 * {@link file://../../i18n/routing.ts}): the default locale (`en`) is
 * served at the bare path (`/dns-lookup`) while every other locale is
 * prefixed (`/de/dns-lookup`). Getting this wrong silently ships
 * mismatched canonical / hreflang tags, which is one of the most common
 * ways a multilingual site tanks its own indexing — so it lives in one
 * tested place that both `generateMetadata` and `sitemap.ts` consume.
 */
import { routing } from "@/i18n/routing";

/** Absolute origin, no trailing slash. Overridable per-environment. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://traceronix.io"
).replace(/\/+$/, "");

/** Brand name used across metadata + structured data. */
export const SITE_NAME = "Traceronix";

/**
 * Build an absolute URL for `path` in `locale`, honouring the
 * `as-needed` prefix rule. `path` is the un-prefixed route beginning
 * with `/` (use `"/"` for the home page).
 */
export function localizedUrl(path: string, locale: string): string {
  const route = path === "/" ? "" : path.replace(/\/+$/, "");
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  return `${SITE_URL}${prefix}${route}` || `${SITE_URL}/`;
}

/**
 * hreflang alternates map for `Metadata.alternates.languages`. Includes
 * every locale plus `x-default` (pointing at the default-locale URL) so
 * search engines have an unambiguous fallback for unmatched languages.
 */
export function hreflangAlternates(path: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of routing.locales) {
    languages[locale] = localizedUrl(path, locale);
  }
  languages["x-default"] = localizedUrl(path, routing.defaultLocale);
  return languages;
}

/**
 * Full `Metadata.alternates` for a tool route: a self-referential
 * canonical (each localized page is canonical to *itself*, not to the
 * default locale) plus the cross-linking hreflang set.
 */
export function alternatesFor(path: string, locale: string) {
  return {
    canonical: localizedUrl(path, locale),
    languages: hreflangAlternates(path),
  };
}
