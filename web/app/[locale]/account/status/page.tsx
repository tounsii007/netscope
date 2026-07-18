import { getTranslations } from "next-intl/server";
import { ExternalLink, Globe } from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  listWorkspaces,
  listStatusPages,
  AuthRequiredError,
  type Workspace,
  type StatusPage,
} from "@/lib/account/api";
import { CreateStatusPageForm } from "../_components/create-status-page-form";
import { IncidentForm } from "../_components/incident-form";

export const dynamic = "force-dynamic";

export default async function StatusPagesPage() {
  const t = await getTranslations("account");

  let workspaces: Workspace[] = [];
  let loadError = false;
  try {
    workspaces = await listWorkspaces();
  } catch (e) {
    if (!(e instanceof AuthRequiredError)) loadError = true;
  }

  // Status pages require OWNER/ADMIN, so prefer an owned workspace.
  const primary = workspaces.find((w) => w.isOwner) ?? workspaces[0];

  let pages: StatusPage[] = [];
  if (primary) {
    try {
      pages = await listStatusPages(primary.id);
    } catch (e) {
      if (!(e instanceof AuthRequiredError)) loadError = true;
    }
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-warn/30 bg-warn/10 px-4 py-3 text-sm text-warn">
        {t("load_error")}
      </div>
    );
  }

  if (!primary) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-bg-card/40 px-6 py-8 text-center text-sm text-fg-muted">
        {t("no_workspaces")}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-fg-muted">
        {t("status_intro", { workspace: primary.name })}
      </p>

      <CreateStatusPageForm workspaceId={primary.id} />

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-fg-subtle">
          <Globe className="h-4 w-4" aria-hidden="true" />
          {t("your_status_pages")}
        </h2>

        {pages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-bg-card/40 px-6 py-8 text-center text-sm text-fg-muted">
            {t("no_status_pages")}
          </div>
        ) : (
          <ul className="space-y-3">
            {pages.map((p) => (
              <li key={p.id} className="rounded-xl border border-border bg-bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-fg">{p.name}</p>
                    {p.description && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-fg-muted">{p.description}</p>
                    )}
                  </div>
                  <Link
                    href={`/status/${p.slug}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-bg-elevated px-2 py-1 text-xs text-fg-muted transition hover:border-brand/40 hover:text-fg"
                  >
                    {t("view_public")}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
                <IncidentForm pageId={p.id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
