"use client";

import { Download } from "lucide-react";
import { useTranslations } from "next-intl";
import { CopyButton } from "@/components/copy-button";

/**
 * Export bar for a tool result — a "Copy" (pretty JSON) button paired with
 * a "Download" button that saves the same JSON as a `.json` file. Drop it
 * next to a result heading so users can pull structured output into a
 * ticket, a script, or an attachment without re-running the tool.
 *
 * `data` is any JSON-serialisable result object (or a pre-formatted
 * string). `name` is the filename stem — the download is `${name}.json`.
 * Render it only where `data` is known to be present (inside the
 * success branch) so the export never serialises `null`.
 */
export function ResultActions({
  data,
  name,
  className = "",
}: {
  data: string | object;
  name: string;
  className?: string;
}) {
  const tc = useTranslations("common");

  function download() {
    const text = typeof data === "string" ? data : JSON.stringify(data, null, 2);
    const blob = new Blob([text], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(name || "traceronix").replace(/[^\w.-]+/g, "-")}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <CopyButton value={data} />
      <button
        type="button"
        onClick={download}
        className="inline-flex items-center gap-1 rounded-md border border-border bg-bg-elevated px-2 py-1 text-[11px] text-fg-muted transition hover:border-brand/40 hover:text-fg"
      >
        <Download className="h-3 w-3" aria-hidden="true" />
        <span>{tc("download")}</span>
      </button>
    </div>
  );
}
