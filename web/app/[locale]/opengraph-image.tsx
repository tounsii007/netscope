import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { SITE_NAME } from "@/lib/seo/site";

/**
 * Site-wide social preview image (Open Graph + Twitter).
 *
 * Placing this at the `[locale]` segment gives every page a branded,
 * localized 1200×630 card — previously the app shipped a
 * `summary_large_image` Twitter card and OG tags with **no image at
 * all**, so link unfurls in Slack / iMessage / X / LinkedIn rendered
 * blank. Next.js auto-wires the output into `og:image` and
 * `twitter:image`, and also emits a matching `twitter-image` because we
 * re-export this from `twitter-image.tsx`.
 *
 * Rendered with the built-in font (no network fetch at build time) and
 * the brand palette from tailwind.config.ts.
 */
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = SITE_NAME;

type Props = { params: Promise<{ locale: string }> };

export default async function OpengraphImage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });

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
            "radial-gradient(1200px 630px at 18% 12%, rgba(249,115,22,0.28), transparent 55%), radial-gradient(1200px 630px at 85% 90%, rgba(6,182,212,0.22), transparent 55%), #0a0a0a",
          padding: "72px 80px",
          fontFamily: "sans-serif",
          color: "#fafafa",
        }}
      >
        {/* Brand wordmark + accent dot */}
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 9999,
              background: "linear-gradient(135deg, #f97316 0%, #fb923c 50%, #f59e0b 100%)",
              boxShadow: "0 0 40px rgba(249,115,22,0.7)",
            }}
          />
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: -0.5 }}>
            {SITE_NAME}
          </div>
        </div>

        {/* Headline (localized site title) */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              fontSize: 68,
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: -1.5,
              maxWidth: 980,
            }}
          >
            {t("title")}
          </div>
          <div style={{ fontSize: 30, color: "#a1a1aa", maxWidth: 940, lineHeight: 1.35 }}>
            {t("description")}
          </div>
        </div>

        {/* Bottom accent bar */}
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
}
