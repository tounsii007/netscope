import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/lib/seo/site";

/**
 * PWA web app manifest, served at `/manifest.webmanifest`. Makes the
 * toolbox installable (Add to Home Screen / desktop install) and gives it
 * a standalone, app-like window with the brand theme color.
 *
 * The `<link rel="manifest">` tag is injected automatically by Next.js
 * from this file convention. `theme_color` intentionally matches the dark
 * surface used by the default theme; the light theme's address-bar tint is
 * handled per-request by `viewport.themeColor` in the locale layout.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Network Diagnostics`,
    short_name: SITE_NAME,
    description:
      "29 free network-diagnostics tools — DNS, WHOIS, SSL, IP intelligence, email auth and more. No login, in 11 languages.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#0a0a0a",
    theme_color: "#0a0a0a",
    categories: ["utilities", "developer", "productivity"],
    icons: [
      { src: "/icon.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
