import { describe, it, expect } from "vitest";
import { routing } from "@/i18n/routing";
import {
  SITE_URL,
  localizedPath,
  absoluteUrl,
  alternatesFor,
  ogLocale,
  webSiteSchema,
  organizationSchema,
  softwareApplicationSchema,
  breadcrumbSchema,
} from "@/lib/seo";

/**
 * Unit coverage for the SEO helpers that drive canonicals, hreflang, the
 * sitemap, and JSON-LD. The prefixing rules mirror `localePrefix:
 * "as-needed"` — default locale bare, every other locale prefixed.
 */

describe("localizedPath", () => {
  it("leaves default-locale paths un-prefixed", () => {
    expect(localizedPath("en", "/whois")).toBe("/whois");
    expect(localizedPath("en", "/")).toBe("/");
  });

  it("prefixes non-default locales", () => {
    expect(localizedPath("de", "/whois")).toBe("/de/whois");
    expect(localizedPath("de", "/")).toBe("/de");
    expect(localizedPath("fr", "/dns-lookup")).toBe("/fr/dns-lookup");
  });

  it("normalises stray leading/trailing slashes", () => {
    expect(localizedPath("de", "whois")).toBe("/de/whois");
    expect(localizedPath("de", "/whois/")).toBe("/de/whois");
    expect(localizedPath("en", "/whois/")).toBe("/whois");
  });
});

describe("absoluteUrl", () => {
  it("prepends the site origin", () => {
    expect(absoluteUrl("en", "/whois")).toBe(`${SITE_URL}/whois`);
    expect(absoluteUrl("de", "/whois")).toBe(`${SITE_URL}/de/whois`);
    expect(absoluteUrl("en", "/")).toBe(`${SITE_URL}/`);
  });
});

describe("alternatesFor", () => {
  it("canonical is the current locale's absolute URL", () => {
    expect(alternatesFor("de", "/whois").canonical).toBe(`${SITE_URL}/de/whois`);
    expect(alternatesFor("en", "/whois").canonical).toBe(`${SITE_URL}/whois`);
  });

  it("languages cover every locale plus x-default", () => {
    const { languages } = alternatesFor("de", "/whois");
    for (const loc of routing.locales) {
      expect(languages[loc]).toBe(absoluteUrl(loc, "/whois"));
    }
    expect(languages["x-default"]).toBe(absoluteUrl(routing.defaultLocale, "/whois"));
    // en (default) must not carry a prefix; de must.
    expect(languages.en).toBe(`${SITE_URL}/whois`);
    expect(languages.de).toBe(`${SITE_URL}/de/whois`);
    expect(Object.keys(languages)).toHaveLength(routing.locales.length + 1);
  });
});

describe("ogLocale", () => {
  it("maps to territory codes and lists the rest as alternates", () => {
    const og = ogLocale("de");
    expect(og.locale).toBe("de_DE");
    expect(og.alternateLocale).toContain("en_US");
    expect(og.alternateLocale).not.toContain("de_DE");
    expect(og.alternateLocale).toHaveLength(routing.locales.length - 1);
  });

  it("falls back to the default territory for an unknown locale", () => {
    expect(ogLocale("xx").locale).toBe("en_US");
  });
});

describe("JSON-LD builders", () => {
  it("webSiteSchema is locale-aware", () => {
    const s = webSiteSchema("de");
    expect(s["@type"]).toBe("WebSite");
    expect(s.url).toBe(`${SITE_URL}/de`);
    expect(s.inLanguage).toBe("de");
  });

  it("organizationSchema points at the canonical origin + logo", () => {
    const s = organizationSchema();
    expect(s["@type"]).toBe("Organization");
    expect(s.url).toBe(SITE_URL);
    expect(s.logo).toBe(`${SITE_URL}/icon.png`);
  });

  it("softwareApplicationSchema is a free web app", () => {
    const s = softwareApplicationSchema({
      name: "WHOIS Lookup",
      description: "RDAP-based lookup",
      url: `${SITE_URL}/de/whois`,
      inLanguage: "de",
    });
    expect(s["@type"]).toBe("SoftwareApplication");
    expect(s.offers.price).toBe("0");
    expect(s.isAccessibleForFree).toBe(true);
    expect(s.url).toBe(`${SITE_URL}/de/whois`);
  });

  it("breadcrumbSchema numbers items from 1", () => {
    const s = breadcrumbSchema([
      { name: "Traceronix", url: SITE_URL },
      { name: "WHOIS", url: `${SITE_URL}/whois` },
    ]);
    expect(s["@type"]).toBe("BreadcrumbList");
    expect(s.itemListElement).toHaveLength(2);
    expect(s.itemListElement[0].position).toBe(1);
    expect(s.itemListElement[1].position).toBe(2);
    expect(s.itemListElement[1].item).toBe(`${SITE_URL}/whois`);
  });
});
