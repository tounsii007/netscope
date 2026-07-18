import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { type NextRequest, NextResponse } from "next/server";
import { rateLimit, currentLimit } from "./lib/rate-limit";
import { buildCspWithNonce, generateNonce } from "./lib/csp";

const intlMiddleware = createMiddleware(routing);

/**
 * Combined Next.js proxy (formerly the `middleware` file convention,
 * renamed in Next.js 16):
 *   1. Per-IP rate limiting (cheap 429 before hitting upstream)
 *   2. next-intl locale detection & routing
 *   3. CSP nonce — fresh value per request, attached to the response
 *      Content-Security-Policy AND surfaced via the `x-nonce` request
 *      header so the layout can read it via `headers().get('x-nonce')`
 *      and pass it to every <Script> + inline style tag. This is the
 *      "drop 'unsafe-inline' from script-src" pre-req — the static
 *      CSP in next.config.ts stays as a fallback for any route the
 *      middleware doesn't intercept (e.g. static assets that bypass
 *      the matcher).
 *   4. x-pathname forwarding so the localised 404 can echo the URL
 *   5. Structured access logging (one JSON line per non-static request)
 *
 * Order matters: rate limit FIRST so abusers don't even cost us a
 * locale-routing decision.
 */
export default function proxy(req: NextRequest) {
  const start = Date.now();
  const ip = clientIp(req);

  // ─── 1. Rate limit ────────────────────────────────────────────────
  // Exempt the three telemetry endpoints:
  //   • /api/vitals — user web-vitals must always land regardless of
  //     burst, otherwise a monitoring storm locks real users out
  //   • /api/log    — error-boundary reports must always land — a buggy
  //     page generating an error storm is precisely the moment we want
  //     the reports to reach us, not 429
  //   • /api/csp-report — CSP violation reports must always land. If
  //     someone is actively probing the page for XSS holes, that is
  //     precisely when the violation stream should reach us; 429'ing
  //     it would silence the IDS.
  // All three enforce their own per-call body + count caps so they
  // can't be abused as a DoS vector despite the rate-limit exemption.
  //
  // IMPORTANT: rateLimit() *increments* the bucket, so call it ONCE per
  // request and reuse the result for both the 429 path and the trailing
  // X-RateLimit-* headers on the success path. Calling it twice would
  // double-count and effectively halve the configured budget.
  const path = req.nextUrl.pathname;
  const limit = currentLimit();
  const isTelemetry =
    path.startsWith("/api/vitals") ||
    path.startsWith("/api/log") ||
    path.startsWith("/api/csp-report");
  let rl: ReturnType<typeof rateLimit> | null = null;
  if (!isTelemetry) {
    rl = rateLimit(ip, limit);
    if (!rl.allowed) {
      return new NextResponse("Too Many Requests", {
        status: 429,
        headers: {
          "Retry-After":             String(rl.retryAfterSec),
          "X-RateLimit-Limit":       String(limit),
          "X-RateLimit-Remaining":   "0",
          "X-RateLimit-Reset":       String(Math.ceil(rl.resetMs / 1000)),
        },
      });
    }
  }

  // ─── 2. CSP nonce ─────────────────────────────────────────────────
  // Generate once per request. The nonce is propagated through both:
  //   • the REQUEST headers (so the rendered layout can read it via
  //     `headers().get('x-nonce')` and thread it into <Script nonce={n}>);
  //   • the RESPONSE Content-Security-Policy header (so the browser
  //     enforces 'nonce-<value>' on script-src and style-src instead of
  //     the static CSP's 'unsafe-inline').
  //
  // For the REQUEST-header side we mutate `req.headers` in place
  // BEFORE delegating to intlMiddleware. The canonical
  // `NextResponse.next({ request: { headers } })` pattern would be
  // cleaner but isn't reachable here because intlMiddleware
  // constructs its own NextResponse internally. Mutating in place is
  // documented as working in Next.js 13+ — verified end-to-end via
  // the layout's `headers().get('x-nonce')` call.
  //
  // Static assets bypass the matcher below, so they still inherit the
  // 'unsafe-inline'-bearing static CSP from next.config.ts. That's
  // fine — static assets are content-hashed and HTML routes are the
  // XSS surface.
  const nonce = generateNonce();
  req.headers.set("x-nonce", nonce);

  // ─── 3. next-intl ─────────────────────────────────────────────────
  const res = intlMiddleware(req);
  if (res instanceof NextResponse) {
    res.headers.set("x-pathname", path);
    res.headers.set("x-nonce", nonce);
    res.headers.set("Content-Security-Policy", buildCspWithNonce(nonce));
    // Surface remaining quota to the client so clients can self-throttle.
    if (rl) {
      res.headers.set("X-RateLimit-Limit",     String(limit));
      res.headers.set("X-RateLimit-Remaining", String(rl.remaining));
      res.headers.set("X-RateLimit-Reset",     String(Math.ceil(rl.resetMs / 1000)));
    }
  }

  // ─── 4. Access log (non-static only) ──────────────────────────────
  // mwMs is the time spent in middleware only — rate-limit decision,
  // intl routing, header rewriting. It is NOT the total response
  // time: the actual route handler runs AFTER middleware returns,
  // and its duration is invisible from here. End-to-end timing
  // belongs in the route handlers themselves or in an instrumentation
  // hook (next.config.ts → instrumentation.ts). Renaming the field
  // from "ms" makes the boundary explicit so dashboards don't
  // misread it as request latency.
  const mwMs = Date.now() - start;
  const status = res instanceof NextResponse ? res.status : 200;
  const isStatic =
    path.startsWith("/_next/") ||
    path.startsWith("/favicon") ||
    /\.(?:png|svg|ico|jpg|jpeg|gif|webp|avif|css|js|woff|woff2|ttf|otf)$/.test(path);

  if (!isStatic) {
    console.log(
      JSON.stringify({
        type: "access",
        ts: new Date().toISOString(),
        method: req.method,
        path,
        status,
        mwMs,
        ip,
        ua: req.headers.get("user-agent")?.slice(0, 120) ?? "-",
      })
    );
  }

  return res;
}

/**
 * Resolve the client's IP for the per-IP rate-limit bucket.
 *
 * On Vercel and Cloudflare-fronted deployments the platform replaces
 * the X-Forwarded-For with its own validated value before the request
 * reaches our middleware, AND publishes the validated source in
 * a dedicated header (`cf-connecting-ip` for Cloudflare,
 * `x-vercel-forwarded-for` for Vercel). Those headers cannot be
 * spoofed from outside — they're added by the platform.
 *
 * RAW X-Forwarded-For from an arbitrary client IS spoofable per
 * request, so using it as the rate-limit key lets an attacker
 * trivially bypass the limit with:
 *
 *     for i in {1..10000}; do
 *       curl -H "X-Forwarded-For: $RANDOM.$RANDOM.$RANDOM.$RANDOM" ...
 *     done
 *
 * Preference order:
 *   1. cf-connecting-ip   (Cloudflare-validated)
 *   2. x-vercel-forwarded-for (Vercel-validated; first hop)
 *   3. x-real-ip          (set by ingress / nginx if configured)
 *   4. x-forwarded-for first hop — only if NEXTSCOPE_TRUST_XFF=1
 *      (deployments behind a custom validating proxy can opt in)
 *   5. "unknown"          (fallback — uses a shared bucket)
 *
 * When option 5 is reached, every anonymous request shares one
 * bucket. That's still safer than the previous spoofable scheme.
 */
function clientIp(req: NextRequest): string {
  const cf = req.headers.get("cf-connecting-ip");
  if (cf && cf.length > 0) return cf;

  const vercel = req.headers.get("x-vercel-forwarded-for");
  if (vercel) {
    const first = vercel.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = req.headers.get("x-real-ip");
  if (realIp && realIp.length > 0) return realIp;

  // Opt-in trust of raw XFF — only enable when behind a proxy that
  // strips spoofed values before the request reaches us.
  if (process.env.NETSCOPE_TRUST_XFF === "1") {
    const xff = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (xff) return xff;
  }

  return "unknown";
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|icon\\.png|icon\\.svg|apple-icon\\.png|manifest\\.webmanifest|robots\\.txt|sitemap\\.xml|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|avif|css|js|woff|woff2|ttf|otf|eot|map|json|txt|xml|webmanifest)$).*)",
  ],
};
