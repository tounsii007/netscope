"use client";

import { useActionState } from "react";
import { Megaphone } from "lucide-react";
import { useTranslations } from "next-intl";
import { createIncident, type ActionResult } from "@/app/[locale]/account/actions";

const STATUSES = ["INVESTIGATING", "IDENTIFIED", "MONITORING", "RESOLVED"];
const IMPACTS = ["MINOR", "MAJOR", "CRITICAL"];

export function IncidentForm({ pageId }: { pageId: string }) {
  const t = useTranslations("account");
  const [state, action, pending] = useActionState(
    async (_prev: ActionResult | null, fd: FormData) => createIncident(pageId, fd),
    null,
  );

  return (
    <form action={action} className="mt-3 space-y-3 rounded-lg border border-border-subtle bg-bg-elevated/50 p-3">
      <p className="flex items-center gap-1.5 text-xs font-medium text-fg-muted">
        <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
        {t("post_incident")}
      </p>
      <input name="title" required maxLength={200} className="input w-full text-sm" placeholder={t("incident_title")} />
      <textarea name="body" required maxLength={10000} rows={2} className="input w-full text-sm" placeholder={t("incident_body")} />
      <div className="flex flex-wrap items-center gap-2">
        <select name="status" required className="input text-sm">
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select name="impact" required className="input text-sm">
          {IMPACTS.map((i) => (
            <option key={i} value={i}>{i}</option>
          ))}
        </select>
        <button type="submit" disabled={pending} className="btn-ghost text-sm disabled:opacity-60">
          {pending ? t("loading") : t("publish")}
        </button>
        {state && !state.ok && <span className="text-xs text-danger">{t("err_generic")}</span>}
        {state && state.ok && <span className="text-xs text-success">{t("posted")}</span>}
      </div>
    </form>
  );
}
