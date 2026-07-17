import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { SITE_NAME } from "./site";

/**
 * Shared factory for per-tool Open Graph / Twitter images.
 *
 * Each tool route ships a 3-line `opengraph-image.tsx` that re-exports
 * `size`/`contentType` and `export default makeToolOgImage("<slug>")`.
 * Centralising the layout here means all 28 tool cards stay visually
 * consistent and a design tweak touches one file instead of 28. The
 * card is localized — the tool's `title` / `desc` are pulled from the
 * `tools.<slug>` namespace for the requested locale.
 */
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function makeToolOgImage(slug: string) {
  return async function OpengraphImage({
    params,
  }: {
    params: Promise<{ locale: string }>;
  }) {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: `tools.${slug}` });
    const title = t("title");
    const desc = t("desc");

    return new ImageResponse(
      (
        <div
          style={{
            height: "100%",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background:
              "radial-gradient(1200px 630px at 15% 10%, rgba(249,115,22,0.30), transparent 55%), radial-gradient(1200px 630px at 88% 92%, rgba(6,182,212,0.22), transparent 55%), #0a0a0a",
            padding: "72px 80px",
            fontFamily: "sans-serif",
            color: "#fafafa",
          }}
        >
          {/* Brand row */}
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: 9999,
                background:
                  "linear-gradient(135deg, #f97316 0%, #fb923c 50%, #f59e0b 100%)",
                boxShadow: "0 0 40px rgba(249,115,22,0.7)",
              }}
            />
            <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: -0.5, color: "#a1a1aa" }}>
              {SITE_NAME}
            </div>
          </div>

          {/* Tool name + description */}
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div
              style={{
                fontSize: 76,
                fontWeight: 800,
                lineHeight: 1.02,
                letterSpacing: -2,
                maxWidth: 1000,
              }}
            >
              {title}
            </div>
            <div style={{ fontSize: 32, color: "#a1a1aa", maxWidth: 960, lineHeight: 1.3 }}>
              {desc}
            </div>
          </div>

          {/* Accent bar */}
          <div
            style={{
              display: "flex",
              height: 8,
              width: "100%",
              borderRadius: 9999,
              background:
                "linear-gradient(90deg, #f97316 0%, #a855f7 50%, #06b6d4 100%)",
            }}
          />
        </div>
      ),
      { ...size },
    );
  };
}
