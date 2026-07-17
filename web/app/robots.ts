import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/site";

/**
 * robots.txt.
 *
 * `dashboard` and `sign-in` are also `noindex` at the page level; the
 * disallow rules here stop crawlers spending budget fetching them at
 * all. Both the bare (default-locale) path and the `/{locale}/…`
 * variants are covered because our `as-needed` routing serves e.g.
 * `/de/dashboard`.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/dashboard",
          "/sign-in",
          "/*/dashboard",
          "/*/sign-in",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
