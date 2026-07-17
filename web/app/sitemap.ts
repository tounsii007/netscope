import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { TOOL_LINKS } from "@/lib/tool-links";
import { absoluteUrl } from "@/lib/seo";

/**
 * Multilingual sitemap.
 *
 * Routes are derived from the single-source-of-truth tool registry
 * ({@link TOOL_LINKS}) plus the home route and `/reachability` (a tool
 * page that isn't in the nav registry), so the sitemap can never drift
 * out of sync with the actual routes as tools are added.
 *
 * Every route is emitted once per locale, and each entry carries the full
 * `alternates.languages` (hreflang) set — including `x-default` — so
 * crawlers see the complete locale cluster for each page. `noindex` routes
 * (dashboard, sign-in) and dynamic external-data routes (`/status/*`) are
 * intentionally excluded.
 */
const ROUTES: string[] = [
  "/",
  ...TOOL_LINKS.map((l) => l.href),
  "/reachability",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  return ROUTES.flatMap((route) => {
    // One shared hreflang map per route, reused across its locale entries.
    const languages: Record<string, string> = {};
    for (const loc of routing.locales) {
      languages[loc] = absoluteUrl(loc, route);
    }
    languages["x-default"] = absoluteUrl(routing.defaultLocale, route);

    return routing.locales.map((loc) => ({
      url: absoluteUrl(loc, route),
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: route === "/" ? 1.0 : 0.8,
      alternates: { languages },
    }));
  });
}
