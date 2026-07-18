"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { accountFetch, AuthRequiredError } from "@/lib/account/api";

export type ActionResult = { ok: true } | { ok: false; error: string };

function fail(e: unknown): ActionResult {
  if (e instanceof AuthRequiredError) return { ok: false, error: "auth" };
  return { ok: false, error: e instanceof Error ? e.message : "unknown" };
}

/** Create a public status page in the given workspace. */
export async function createStatusPage(
  workspaceId: string,
  formData: FormData,
): Promise<ActionResult> {
  const slug = String(formData.get("slug") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!/^[a-z0-9-]{3,64}$/.test(slug)) return { ok: false, error: "slug" };
  if (!name) return { ok: false, error: "name" };
  try {
    await accountFetch("/api/v1/status-pages", {
      method: "POST",
      body: JSON.stringify({ workspaceId, slug, name, description }),
    });
    revalidatePath("/account/status");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Post an incident update to a status page. */
export async function createIncident(
  pageId: string,
  formData: FormData,
): Promise<ActionResult> {
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  const impact = String(formData.get("impact") ?? "").trim();
  if (!title || !body || !status || !impact) return { ok: false, error: "required" };
  try {
    await accountFetch(`/api/v1/status-pages/${encodeURIComponent(pageId)}/incidents`, {
      method: "POST",
      body: JSON.stringify({ title, body, status, impact }),
    });
    revalidatePath("/account/status");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/**
 * Open the Stripe customer portal for a workspace. Redirects to the hosted
 * portal URL on success. Requires an existing Stripe customer (a subscribed
 * workspace); free workspaces will surface a backend error.
 */
export async function openBillingPortal(workspaceId: string): Promise<ActionResult> {
  let url: string | undefined;
  try {
    const res = await accountFetch<{ url?: string }>("/api/v1/billing/portal", {
      method: "POST",
      body: JSON.stringify({ workspaceId }),
    });
    url = res?.url;
  } catch (e) {
    return fail(e);
  }
  if (!url) return { ok: false, error: "no_portal" };
  redirect(url);
}
