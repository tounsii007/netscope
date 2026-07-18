/**
 * Server-only data layer for the authenticated account area.
 *
 * Every call attaches the first-party NetScope JWT (obtained from the
 * signed-in session via {@link getNetscopeJwt}) as a Bearer token to the
 * backend. These endpoints are gated by workspace membership on the
 * backend, so an unauthenticated caller gets {@link AuthRequiredError},
 * which the account layout turns into a redirect to sign-in.
 *
 * NOTE: this module must never be imported from a client component — it
 * reads the session cookie and would leak the token into the client
 * bundle. Import it only from server components / server actions.
 */
import { getNetscopeJwt } from "@/auth";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

export class AuthRequiredError extends Error {
  constructor() {
    super("authentication required");
    this.name = "AuthRequiredError";
  }
}

export interface Workspace {
  id: string;
  name: string;
  plan: "free" | "pro" | "business" | string;
  isOwner: boolean;
}

export interface StatusPage {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  workspaceId: string;
}

/** Authenticated JSON fetch to the backend account API. */
export async function accountFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const jwt = await getNetscopeJwt();
  if (!jwt) throw new AuthRequiredError();

  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${jwt}`,
      ...(init?.headers ?? {}),
    },
    // Account data is per-user and must never be cached at the fetch layer.
    cache: "no-store",
  });

  if (res.status === 401 || res.status === 403) throw new AuthRequiredError();
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`account API ${res.status}: ${detail.slice(0, 200)}`);
  }
  // 204 (e.g. delete) → no body.
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Workspaces the signed-in user belongs to, with their plan. */
export function listWorkspaces(): Promise<Workspace[]> {
  return accountFetch<Workspace[]>("/api/v1/workspaces");
}

/** Status pages owned by a workspace. */
export function listStatusPages(workspaceId: string): Promise<StatusPage[]> {
  return accountFetch<StatusPage[]>(
    `/api/v1/status-pages?workspaceId=${encodeURIComponent(workspaceId)}`,
  );
}
