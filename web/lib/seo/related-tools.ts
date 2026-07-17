/**
 * Curated related-tool groups for on-page internal linking.
 *
 * Internal links between topically-related pages are one of the
 * strongest on-page SEO levers a tools site has: they spread crawl
 * depth, cluster related pages into a topic Google can recognise, and
 * flow internal PageRank to deeper pages. The groups mirror the home
 * page's five categories, so "related" always means genuinely adjacent
 * tools a visitor is likely to want next.
 *
 * Hrefs match {@link file://../tool-links.ts} (the nav / sitemap source
 * of truth); `/reachability` appears here as a *source* only — it is not
 * in TOOL_LINKS, so the renderer filters it out as a link *target*
 * (no nav label exists for it).
 */
const GROUPS: string[][] = [
  // DNS & domain
  ["/dns-lookup", "/dns-propagation", "/dnssec", "/whois", "/subdomains", "/doh"],
  // Network & routing
  ["/port-checker", "/ip-lookup", "/ipv6", "/bgp", "/cdn-detector", "/reachability"],
  // Security & certificates
  ["/ssl-check", "/blacklist", "/jwt", "/password-leak", "/mixed-content", "/ct-logs"],
  // Email deliverability
  ["/email-verify", "/email-auth", "/dkim"],
  // Web & HTTP
  ["/http-headers", "/tech-stack", "/redirects", "/opengraph", "/cookies", "/robots", "/websocket"],
];

/**
 * Up to `max` sibling tools in the same category as `href`, excluding
 * `href` itself. Returns [] for an unknown route.
 */
export function relatedTools(href: string, max = 4): string[] {
  const group = GROUPS.find((g) => g.includes(href));
  if (!group) return [];
  return group.filter((h) => h !== href).slice(0, max);
}
