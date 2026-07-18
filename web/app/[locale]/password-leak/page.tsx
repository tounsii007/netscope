import type { Metadata } from "next";
import { alternatesFor } from "@/lib/seo/site";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { KeyRound } from "lucide-react";
import { ToolShell } from "@/components/tool-shell";
import { ToolExplainer } from "@/components/tool-explainer";
import { PasswordLeakClient } from "./client";

const SLUG = "password-leak";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: `tools.${SLUG}` });
  return {
    title:       t("meta_title"),
    description: t("meta_description"),
    alternates:  alternatesFor(`/password-leak`, locale),
  };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations(`tools.${SLUG}`);
  return (
    <ToolShell
      title={t("title")}
      subtitle={t("desc")}
      icon={<KeyRound className="h-6 w-6" />}
      accent="violet"
    >
      <PasswordLeakClient />
      <ToolExplainer slug={SLUG} locale={locale} />
    </ToolShell>
  );
}
