import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { TOOL_LINKS } from "@/lib/tool-links";
import { relatedTools } from "@/lib/seo/related-tools";
import { routing } from "@/i18n/routing";

/**
 * "Related tools" internal-linking block rendered at the bottom of every
 * tool page. Links are locale-correct (they keep the visitor — and the
 * crawler — inside the current locale cluster, e.g. /de/dns-lookup →
 * /de/whois), which is what makes this an SEO win rather than a locale
 * leak. Labels come from the same `nav.tools.*` namespace the nav uses.
 */
export async function RelatedTools({
  slug,
  locale,
}: {
  slug: string;
  locale: string;
}) {
  // Only link to routes that have a nav label (excludes /reachability,
  // which is intentionally absent from TOOL_LINKS).
  const related = relatedTools(`/${slug}`).filter((href) =>
    TOOL_LINKS.some((t) => t.href === href),
  );
  if (related.length === 0) return null;

  const t = await getTranslations({ locale, namespace: "nav" });
  const tTools = await getTranslations({ locale, namespace: "nav.tools" });
  const keyOf = (href: string) =>
    TOOL_LINKS.find((tl) => tl.href === href)!.key;
  const localize = (href: string) =>
    locale === routing.defaultLocale ? href : `/${locale}${href}`;

  return (
    <nav aria-labelledby="related-tools-heading" className="mt-10">
      <h2
        id="related-tools-heading"
        className="mb-3 text-sm font-semibold text-fg-muted"
      >
        {t("related_tools")}
      </h2>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {related.map((href) => (
          <li key={href}>
            <Link
              href={localize(href)}
              className="group flex items-center justify-between rounded-lg border border-border bg-bg-card/60 px-3 py-2.5 text-sm text-fg transition hover:border-brand/40 hover:bg-bg-elevated focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <span>{tTools(keyOf(href) as Parameters<typeof tTools>[0])}</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 shrink-0 -translate-x-1 text-fg-subtle opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
