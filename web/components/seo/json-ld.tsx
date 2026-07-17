import type { Json } from "@/lib/seo/structured-data";

/**
 * Renders one or more JSON-LD nodes into a single non-executable
 * `<script type="application/ld+json">` data block.
 *
 * Why this is CSP-safe under our strict `strict-dynamic` policy: a
 * script element whose type is not a JavaScript MIME type is treated by
 * the browser as a data block and is never executed, so `script-src`
 * does not apply and no per-request nonce is needed. Keeping it
 * nonce-free also means the surrounding page does not have to read
 * `headers()`, so tool pages stay statically renderable.
 *
 * The `<` → `<` escape prevents a `"</script>"` sequence inside any
 * translated string from breaking out of the script element.
 */
export function JsonLd({ data }: { data: Json | Json[] }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
