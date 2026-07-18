import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getNetscopeJwt } from "@/auth";

export const dynamic = "force-dynamic";

/**
 * Authenticated account area (billing overview, status pages). Gated at
 * the layout so every nested page inherits the check: no session → bounce
 * to sign-in. Renders a simple tab bar shared by the account pages.
 */
export default async function AccountLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const jwt = await getNetscopeJwt();
  if (!jwt) {
    const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
    redirect(`${prefix}/sign-in`);
  }

  const t = await getTranslations("account");

  const tabs = [
    { href: "/account", label: t("tab_overview") },
    { href: "/account/status", label: t("tab_status_pages") },
  ];

  return (
    <div className="mx-auto max-w-4xl py-8 sm:py-10">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-fg-muted">{t("subtitle")}</p>
      </header>

      <nav
        aria-label={t("title")}
        className="mb-8 flex gap-1 border-b border-border"
      >
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className="rounded-t-lg px-4 py-2.5 text-sm font-medium text-fg-muted transition hover:bg-bg-elevated hover:text-fg"
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {children}
    </div>
  );
}
