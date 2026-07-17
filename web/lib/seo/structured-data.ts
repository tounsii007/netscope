/**
 * JSON-LD (schema.org) builders.
 *
 * These return plain, serialisable objects — the {@link file://../../components/seo/json-ld.tsx}
 * component renders them into a non-executable
 * `<script type="application/ld+json">` data block (Next.js's documented
 * pattern; such blocks are not subject to `script-src`, so no CSP nonce
 * is required and pages stay statically renderable).
 *
 * We only emit schema we can back with real, on-page facts — no invented
 * ratings, prices beyond the genuine "free", or SearchAction pointing at
 * an endpoint that doesn't exist. Invalid/ dishonest structured data is
 * worse than none: it risks manual actions and erodes trust signals.
 */
import { SITE_NAME, SITE_URL, localizedUrl } from "./site";

/** Loosely-typed JSON-LD node. */
export type Json = Record<string, unknown>;

/** Publisher identity — emitted once site-wide from the root layout. */
export function organizationLd(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/icon.png`,
  };
}

/** The website itself — emitted once site-wide from the root layout. */
export function websiteLd(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}

/** A single free web tool — emitted per tool page. */
export function webApplicationLd(opts: {
  name: string;
  description: string;
  path: string;
  locale: string;
}): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: opts.name,
    description: opts.description,
    url: localizedUrl(opts.path, opts.locale),
    inLanguage: opts.locale,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript. Requires HTML5.",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    provider: { "@id": `${SITE_URL}/#organization` },
  };
}

/** Breadcrumb trail — emitted per tool page (Home › Tool). */
export function breadcrumbLd(items: { name: string; url: string }[]): Json {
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

/** FAQ block — emitted per tool page from its explainer copy. */
export function faqLd(items: { question: string; answer: string }[], locale?: string): Json {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    ...(locale ? { inLanguage: locale } : {}),
    mainEntity: items.map((it) => ({
      "@type": "Question",
      name: it.question,
      acceptedAnswer: { "@type": "Answer", text: it.answer },
    })),
  };
}
