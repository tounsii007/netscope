import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // /dashboard and /sign-in are also noindex via page metadata; listing
      // them here keeps crawlers from spending budget on them at all.
      { userAgent: "*", allow: "/", disallow: ["/dashboard", "/sign-in", "/api/"] },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
