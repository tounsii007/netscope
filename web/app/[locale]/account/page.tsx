import { getTranslations } from "next-intl/server";
import { AlertCircle, Building2, KeyRound } from "lucide-react";
import { listWorkspaces, AuthRequiredError, type Workspace } from "@/lib/account/api";
import { BillingButton } from "./_components/billing-button";

export const dynamic = "force-dynamic";

const PLAN_TONE: Record<string, string> = {
  free: "bg-bg-elevated text-fg-muted ring-border",
  pro: "bg-brand/10 text-brand ring-brand/30",
  business: "bg-violet-brand/10 text-violet-soft ring-violet-brand/30",
};

export default async function AccountOverview() {
  const t = await getTranslations("account");

  let workspaces: Workspace[] = [];
  let loadError = false;
  try {
    workspaces = await listWorkspaces();
  } catch (e) {
    // The layout already gates auth; a stray auth error here is treated
    // as an empty state rather than crashing the page.
    if (!(e instanceof AuthRequiredError)) loadError = true;
  }

  return (
    <div className="space-y-8">
      {/* Workspaces + plan */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-fg-subtle">
          <Building2 className="h-4 w-4" aria-hidden="true" />
          {t("workspaces")}
        </h2>

        {loadError ? (
          <div className="flex items-center gap-2 rounded-xl border border-warn/30 bg-warn/10 px-4 py-3 text-sm text-warn">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            {t("load_error")}
          </div>
        ) : workspaces.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-bg-card/40 px-6 py-8 text-center text-sm text-fg-muted">
            {t("no_workspaces")}
          </div>
        ) : (
          <ul className="space-y-2">
            {workspaces.map((w) => {
              const tone = PLAN_TONE[w.plan] ?? PLAN_TONE.free;
              return (
                <li
                  key={w.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-border bg-bg-card px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-fg">{w.name}</p>
                    <p className="mt-0.5 text-xs text-fg-subtle">
                      {w.isOwner ? t("role_owner") : t("role_member")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold uppercase ring-1 ${tone}`}
                    >
                      {w.plan}
                    </span>
                    {w.isOwner && <BillingButton workspaceId={w.id} />}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* API access note — key issuance isn't self-service yet. */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-fg-subtle">
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          {t("api_access")}
        </h2>
        <div className="rounded-xl border border-border bg-bg-card/60 px-4 py-3 text-sm text-fg-muted">
          {t("api_access_note")}
        </div>
      </section>
    </div>
  );
}
