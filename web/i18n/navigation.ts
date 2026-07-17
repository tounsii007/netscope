import { createNavigation } from "next-intl/navigation";
import { routing } from "@/i18n/routing";

/**
 * Locale-aware navigation primitives bound to our {@link routing}
 * config (`localePrefix: "as-needed"`).
 *
 * Use the exported {@link Link} for ALL internal navigation instead of
 * `next/link`. It transparently prefixes the active locale — `/whois`
 * becomes `/de/whois` on a German page but stays `/whois` on the
 * default (en) locale — so users never get dropped out of their locale
 * by clicking a nav/footer/tool link, and crawlers see /de pages link
 * to /de pages (keeping the hreflang locale clusters intact).
 *
 * Works in both Server and Client Components: the locale is resolved
 * from the request context on the server and from `useLocale()` on the
 * client. Pass a bare, locale-less href (`/whois`, `/`) — the prefixing
 * is automatic; do NOT hand-prefix.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
