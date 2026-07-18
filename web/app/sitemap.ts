import type { MetadataRoute } from "next";
import { execFileSync } from "node:child_process";
import { TOOL_LINKS } from "@/lib/tool-links";
import { localizedUrl, hreflangAlternates } from "@/lib/seo/site";

/**
 * Locale-aware sitemap.
 *
 * Every indexable route is emitted once (at its default-locale URL) with
 * a full `alternates.languages` hreflang set so Google can discover and
 * cross-associate all 11 locale variants of each page. The route list is
 * derived from {@link TOOL_LINKS} — the single source of truth also used
 * by the nav, home grid and 404 matcher — so a new tool is picked up
 * automatically instead of drifting out of the sitemap (the previous
 * hand-maintained list had already lost ct-logs, dkim, doh and
 * websocket).
 *
 * `/reachability` is a public, indexable tool that is intentionally kept
 * out of the nav's TOOL_LINKS, so it is appended explicitly. Operational
 * / gated routes (dashboard, sign-in, status) are deliberately excluded
 * — dashboard and sign-in are `noindex`, and status is not content.
 *
 * `lastModified` is the real last-commit date of each page's source
 * file (resolved at build time from git), not `Date.now()` — emitting
 * "changed today" for every page on every deploy trains crawlers to
 * ignore the signal. Falls back to the build time if git history is
 * unavailable (e.g. a shallow CI checkout of a single commit).
 */
const EXTRA_INDEXABLE = ["/reachability"];

/** Map a route path to its App-Router source file. */
function pageFile(path: string): string {
  return path === "/"
    ? "app/[locale]/page.tsx"
    : `app/[locale]${path}/page.tsx`;
}

/** Last git commit date for a file, or null if unavailable. */
function gitLastModified(file: string): Date | null {
  try {
    const iso = execFileSync("git", ["log", "-1", "--format=%cI", "--", file], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (!iso) return null;
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

export default function sitemap(): MetadataRoute.Sitemap {
  const buildTime = new Date();
  const paths = ["/", ...TOOL_LINKS.map((t) => t.href), ...EXTRA_INDEXABLE];

  return paths.map((path) => ({
    url: localizedUrl(path, "en"),
    lastModified: gitLastModified(pageFile(path)) ?? buildTime,
    changeFrequency: "weekly",
    priority: path === "/" ? 1.0 : 0.8,
    alternates: { languages: hreflangAlternates(path) },
  }));
}
