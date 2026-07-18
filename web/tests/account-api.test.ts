import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

/**
 * Unit coverage for the authenticated account data layer. The auth path is
 * security-relevant: a missing session must NOT reach the backend, the JWT
 * must travel as a Bearer header, and backend 401/403 must surface as an
 * auth error (so the account layout redirects to sign-in).
 */

// Mock the session helper so we control "signed in" vs "signed out" without
// pulling NextAuth into the test.
const getNetscopeJwt = vi.fn<() => Promise<string | undefined>>();
vi.mock("@/auth", () => ({ getNetscopeJwt: () => getNetscopeJwt() }));

import {
  accountFetch,
  listWorkspaces,
  listStatusPages,
  AuthRequiredError,
} from "@/lib/account/api";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  getNetscopeJwt.mockReset();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("accountFetch", () => {
  it("throws AuthRequiredError and never calls the backend when signed out", async () => {
    getNetscopeJwt.mockResolvedValue(undefined);
    await expect(accountFetch("/api/v1/workspaces")).rejects.toBeInstanceOf(AuthRequiredError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("attaches the JWT as a Bearer header and returns parsed JSON", async () => {
    getNetscopeJwt.mockResolvedValue("jwt-123");
    fetchMock.mockResolvedValue(jsonResponse([{ id: "a" }]));
    const out = await accountFetch<{ id: string }[]>("/api/v1/workspaces");
    expect(out).toEqual([{ id: "a" }]);
    const [, init] = fetchMock.mock.calls[0];
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer jwt-123");
    expect(init.cache).toBe("no-store");
  });

  it("maps 401 and 403 to AuthRequiredError", async () => {
    getNetscopeJwt.mockResolvedValue("jwt-123");
    for (const status of [401, 403]) {
      fetchMock.mockResolvedValueOnce(jsonResponse({ error: "no" }, status));
      await expect(accountFetch("/api/v1/workspaces")).rejects.toBeInstanceOf(AuthRequiredError);
    }
  });

  it("throws a generic error with status on other non-OK responses", async () => {
    getNetscopeJwt.mockResolvedValue("jwt-123");
    fetchMock.mockResolvedValue(new Response("boom", { status: 500 }));
    await expect(accountFetch("/api/v1/workspaces")).rejects.toThrow(/500/);
  });

  it("returns undefined for 204 No Content (e.g. delete)", async () => {
    getNetscopeJwt.mockResolvedValue("jwt-123");
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(accountFetch("/api/v1/x", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("passes method + body through and keeps the Bearer header", async () => {
    getNetscopeJwt.mockResolvedValue("jwt-xyz");
    fetchMock.mockResolvedValue(jsonResponse({ id: "p1" }));
    await accountFetch("/api/v1/status-pages", {
      method: "POST",
      body: JSON.stringify({ slug: "acme" }),
    });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ slug: "acme" }));
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer jwt-xyz");
  });
});

describe("typed helpers", () => {
  it("listWorkspaces hits the workspaces endpoint", async () => {
    getNetscopeJwt.mockResolvedValue("jwt");
    fetchMock.mockResolvedValue(jsonResponse([{ id: "w", name: "W", plan: "free", isOwner: true }]));
    const ws = await listWorkspaces();
    expect(ws[0].plan).toBe("free");
    expect(String(fetchMock.mock.calls[0][0])).toContain("/api/v1/workspaces");
  });

  it("listStatusPages url-encodes the workspace id", async () => {
    getNetscopeJwt.mockResolvedValue("jwt");
    fetchMock.mockResolvedValue(jsonResponse([]));
    await listStatusPages("id/with space");
    expect(String(fetchMock.mock.calls[0][0])).toContain("workspaceId=id%2Fwith%20space");
  });
});
