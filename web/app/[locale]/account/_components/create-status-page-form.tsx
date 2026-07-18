"use client";

import { useActionState } from "react";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { createStatusPage, type ActionResult } from "@/app/[locale]/account/actions";

const ERR: Record<string, string> = {
  slug: "err_slug",
  name: "err_name",
  auth: "err_auth",
};

export function CreateStatusPageForm({ workspaceId }: { workspaceId: string }) {
  const t = useTranslations("account");
  const [state, action, pending] = useActionState(
    async (_prev: ActionResult | null, fd: FormData) => createStatusPage(workspaceId, fd),
    null,
  );

  return (
    <form action={action} className="space-y-3 rounded-xl border border-border bg-bg-card p-4">
      <p className="text-sm font-medium text-fg">{t("new_status_page")}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs text-fg-subtle">{t("field_name")}</span>
          <input name="name" required maxLength={200} className="input w-full" placeholder="Acme Status" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-fg-subtle">{t("field_slug")}</span>
          <input
            name="slug"
            required
            pattern="[a-z0-9-]{3,64}"
            className="input w-full font-mono"
            placeholder="acme"
          />
        </label>
      </div>
      <label className="block">
        <span className="mb-1 block text-xs text-fg-subtle">{t("field_description")}</span>
        <input name="description" maxLength={2000} className="input w-full" />
      </label>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn-primary gap-1.5 disabled:opacity-60">
          <Plus className="h-4 w-4" aria-hidden="true" />
          {pending ? t("loading") : t("create")}
        </button>
        {state && !state.ok && (
          <span className="text-xs text-danger">{t(ERR[state.error] ?? "err_generic")}</span>
        )}
        {state && state.ok && <span className="text-xs text-success">{t("created")}</span>}
      </div>
    </form>
  );
}
