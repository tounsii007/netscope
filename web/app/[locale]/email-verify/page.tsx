import type { Metadata } from "next";
import { alternatesFor } from "@/lib/seo/site";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Mail } from "lucide-react";
import { ToolShell } from "@/components/tool-shell";
import { ToolExplainer } from "@/components/tool-explainer";
import { EmailVerifyClient } from "./client";

const SLUG = "email-verify";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: `tools.${SLUG}` });
  return {
    title:       t("meta_title"),
    description: t("meta_description"),
    alternates:  alternatesFor(`/email-verify`, locale),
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
      icon={<Mail className="h-6 w-6" />}
      accent="success"
    >
      <EmailVerifyClient />
      <ToolExplainer slug={SLUG} locale={locale} />
    </ToolShell>
  );
}
