# Implementation spec — unblock account, monitoring, API keys, traceroute & pricing

**Status:** the frontend for the account area (overview + status-page management) is shipped and wired to the existing JWT/workspace endpoints. The items below are the **backend** (and product) pieces that must land in a backend-capable environment (Maven/Java + Postgres + Redis) to finish the loop. Each is self-contained.

Frontend integration points already in place:
- `web/lib/account/api.ts` — authenticated `accountFetch` (Bearer = first-party JWT via `getNetscopeJwt`), `listWorkspaces`, `listStatusPages`.
- `web/app/[locale]/account/actions.ts` — `createStatusPage`, `createIncident`, `openBillingPortal`.
- `web/app/[locale]/account/*` — auth-gated pages (overview, status pages).

---

## 1. `ApiKeyController` — self-service API keys (unblocks: API-keys UI, monitoring UI)

Today API keys exist only as an internal auth primitive (`ApiKeyFilter`/`ApiKeyService`/`ApiKey`), with **no REST endpoint** for a signed-in user to obtain one. This is the single highest-leverage gap.

**Auth:** workspace-scoped, via the first-party JWT (same user/workspace context `StatusPageController`/`WorkspaceController` use — `WorkspaceService.requireRole/requireAccess`). Not `X-API-Key`.

**Endpoints** (`@RequestMapping("/api/v1/keys")`):

| Method | Path | Body / params | Returns | Notes |
|---|---|---|---|---|
| `POST` | `/` | `{ workspaceId: UUID, name: string(≤64), plan?: "free"\|"pro"\|"business" }` | `{ id, name, plan, rateLimit, createdAt, token }` | `token` = the **plaintext key, returned exactly once**. Store only the hash (reuse `ApiKeyService` hashing). Require OWNER/ADMIN. |
| `GET` | `/?workspaceId=UUID` | — | `[{ id, name, plan, rateLimit, createdAt, lastUsedAt, prefix }]` | Never return the token or full key; show a `prefix` (first 6–8 chars) for identification. |
| `DELETE` | `/{id}` | — | `204` | Atomic owner check (single query returning empty for both "not found" and "other workspace" — mirror `StatusPageController.createIncident`'s pattern to avoid a cross-tenant 404/403 oracle). |

**Security:** rate-limit key creation (a few/min/workspace); cap keys per workspace (e.g. 20); audit-log create/revoke via `SecurityAuditService`; enforce plan → `rateLimit` mapping (free 600/min today).

**Frontend wiring after this lands:** add `listApiKeys/createApiKey/revokeApiKey` to `lib/account/api.ts`, a `createApiKey`/`revokeApiKey` server action, and an "API keys" tab under `/account` (show the plaintext token once in a copy-to-clipboard panel).

---

## 2. Monitoring — make monitors reachable by a signed-in user (unblocks: monitoring UI)

`MonitorController` authenticates via `ApiKeyContext.get().getId()` (**X-API-Key only**). A signed-in user has no key, so the monitoring UI has no valid auth path today. Pick one:

- **Option A (recommended): workspace-scoped monitors over JWT.** Add JWT/workspace auth to `MonitorController` (owner = `workspaceId` + `WorkspaceService.requireAccess`), keeping `X-API-Key` as an alternative principal. Requires a `workspaceId` column on `Monitor` (migration) and a `list(workspaceId)` filter. This makes monitors first-class account resources like status pages.
- **Option B: API keys as the bridge.** Ship §1 first; the account UI creates a key and uses it for monitor calls. Simpler backend change, worse UX (users juggle keys for their own dashboard).

**Frontend after this lands:** an `/account/monitors` tab — list (name/type/target, last check, 24h uptime%), create form (type http|tcp|ping, target, port, intervalSec 60–86400, alertEmail), delete, and a per-monitor history sparkline from `GET /api/v1/monitor/{id}/history`. The status-page editor can then also wire monitor rollups into the public page (currently stubbed in `StatusPageController`).

---

## 3. Traceroute / MTR endpoint (unblocks: traceroute tool)

No traceroute controller exists. Add one; then a frontend tool + 11-locale strings can follow (client shell is a small clone of the reachability tool).

**Endpoint:** `GET /api/v1/trace/{host}` (public, like the other tools).

**Behavior & safety:**
- Validate `host` through `TargetValidator.resolveAndValidate` (reject RFC1918/loopback/link-local/metadata) **before** tracing — same SSRF stance as every other tool.
- Prefer a **TCP traceroute** to a configurable port (default 443/80) to avoid needing raw-socket/ICMP privileges in the container; or shell out to the platform tool (`traceroute`/`tracert`) with a strict arg allowlist and no shell interpolation. If ICMP is used, it needs `CAP_NET_RAW`.
- Cap hops (e.g. 30), per-hop timeout (~2 s), whole-request ceiling (~20 s), and mark the batch with Resilience4j like the other controllers.

**Response shape** (match the client's export/JSON conventions):
```json
{ "host": "example.com", "resolvedIp": "93.184.216.34", "protocol": "tcp", "port": 443,
  "hops": [ { "ttl": 1, "host": "10.0.0.1", "ip": "10.0.0.1", "rttMs": 1.2, "timeout": false } ],
  "reachedTarget": true, "totalMs": 842 }
```

---

## 4. Pricing / checkout (unblocks: pricing page + upgrade flow)

`/billing/checkout` + `/billing/portal` already exist, but (a) the **Stripe price IDs aren't exposed to the frontend**, and (b) **prices and per-tier feature gating are undefined** (the code only stores `plan = free|pro|business`).

**Backend:** add `GET /api/v1/billing/plans` → `[{ plan, priceId, amount, currency, interval, features: string[] }]` (server reads the price IDs from env — `PRICE_PRO`, `PRICE_BUSINESS`). Then the frontend never hardcodes Stripe IDs.

**Product decisions needed (not code):**
- The three monthly prices (Free = 0).
- Which capabilities gate to each tier (suggested, based on existing entities): Free = all 29 tools + community rate limit; Pro = API key(s) + higher rate limit + uptime monitors + 1 status page + CT monitoring + webhooks + result history; Business = team workspaces & roles + more monitors + priority support (+ SSO later). Note: today there is **no hard feature-gating** in code — add plan checks where enforced.

**Frontend after this lands:** a public `/pricing` page (tiers from `GET /billing/plans`, i18n), and an "Upgrade" CTA calling `/billing/checkout` with the workspace + priceId.

---

## Suggested order

1. **§1 `ApiKeyController`** — unblocks the most (API-keys UI + monitoring via Option B, and is needed regardless).
2. **§2 Option A** — makes monitoring a proper account feature.
3. **§4** — turns the built billing plumbing into a usable upgrade flow (needs the product price/feature decisions).
4. **§3 traceroute** — independent; nice tool-parity win.

Each ships behind the existing security posture (rate limiting, SSRF validation, audit logging, workspace RBAC) and the CI Java build/test gate.
