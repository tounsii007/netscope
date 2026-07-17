/**
 * Renders one or more schema.org objects as a `<script type="application/
 * ld+json">` block.
 *
 * CSP note: a script element whose `type` is not a JavaScript MIME type is
 * treated by the browser as a *data block*, not executable code, so it is
 * NOT subject to `script-src` and needs no nonce — the strict nonce/
 * 'strict-dynamic' CSP this app ships (see middleware.ts) leaves JSON-LD
 * untouched.
 *
 * Security: we escape `<` to its unicode form so a `</script>` sequence in
 * any translated string can never break out of the script element.
 */
export function JsonLd({ data }: { data: object | object[] }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
