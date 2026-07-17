import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { JsonLd } from "@/components/seo/json-ld";

/**
 * The JsonLd component is a thin wrapper, but its `<`-escaping is a
 * security boundary: a translated string containing `</script>` must not
 * be able to break out of the script element.
 */
describe("JsonLd", () => {
  it("renders an application/ld+json script with the serialized data", () => {
    const { container } = render(
      <JsonLd data={{ "@type": "WebSite", name: "Traceronix" }} />,
    );
    const script = container.querySelector(
      'script[type="application/ld+json"]',
    );
    expect(script).not.toBeNull();
    const parsed = JSON.parse(script!.textContent ?? "{}");
    expect(parsed["@type"]).toBe("WebSite");
    expect(parsed.name).toBe("Traceronix");
  });

  it("escapes '<' so a </script> in the data can't break out", () => {
    const { container } = render(
      <JsonLd data={{ name: "evil</script><script>alert(1)</script>" }} />,
    );
    const html = container.innerHTML;
    // No raw closing-script sequence survives in the emitted markup.
    expect(html).not.toContain("</script><script>");
    expect(html).toContain("\\u003c");
    // …and it still round-trips to the original string when parsed.
    const script = container.querySelector('script[type="application/ld+json"]');
    expect(JSON.parse(script!.textContent ?? "{}").name).toBe(
      "evil</script><script>alert(1)</script>",
    );
  });

  it("accepts an array of schema objects", () => {
    const { container } = render(
      <JsonLd data={[{ "@type": "WebSite" }, { "@type": "Organization" }]} />,
    );
    const parsed = JSON.parse(
      container.querySelector('script[type="application/ld+json"]')!
        .textContent ?? "[]",
    );
    expect(Array.isArray(parsed)).toBe(true);
    expect(parsed).toHaveLength(2);
  });
});
