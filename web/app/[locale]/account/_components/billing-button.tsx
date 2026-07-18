"use client";

import { useState, useTransition } from "react";
import { CreditCard } from "lucide-react";
import { useTranslations } from "next-intl";
import { openBillingPortal } from "@/app/[locale]/account/actions";

/**
 * Opens the Stripe customer portal for a workspace. The server action
 * redirects to the hosted portal on success; a workspace with no Stripe
 * customer (free plan) surfaces a friendly inline error instead.
 */
export function BillingButton({ workspaceId }: { workspaceId: string }) {
  const t = useTranslations("account");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await openBillingPortal(workspaceId);
            // On success the action redirects; only failures return here.
            if (res && !res.ok) {
              setError(res.error === "no_portal" ? t("billing_none") : t("billing_error"));
            }
          })
        }
        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-bg-elevated px-3 py-1.5 text-sm text-fg-muted transition hover:border-brand/40 hover:text-fg disabled:opacity-60"
      >
        <CreditCard className="h-4 w-4" aria-hidden="true" />
        {pending ? t("loading") : t("manage_billing")}
      </button>
      {error && <span className="text-xs text-danger">{error}</span>}
    </div>
  );
}
