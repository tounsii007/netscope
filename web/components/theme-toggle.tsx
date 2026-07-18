"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

/**
 * Light/dark theme switch. The active theme is driven by a CSS token set
 * (see globals.css) selected via `data-theme` on <html>; the choice is
 * persisted in the `theme` cookie so the server can set `data-theme`
 * during SSR (no flash, no inline script — CSP-safe). This button just
 * flips the attribute + cookie at runtime.
 *
 * Initial render matches the server (which never has data-theme when the
 * OS drives it), so we render a stable placeholder icon until mounted,
 * then resolve the real state from the DOM attribute / OS preference.
 */
function resolveTheme(): "light" | "dark" {
  if (typeof document === "undefined") return "dark";
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "light" || attr === "dark") return attr;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const t = useTranslations("nav");
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- resolve the client theme (DOM attr / matchMedia) after mount */
    setTheme(resolveTheme());
    setMounted(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    document.cookie = `theme=${next}; path=/; max-age=31536000; samesite=lax`;
    setTheme(next);
  }

  // Show the icon of the theme you'd switch TO once mounted; a neutral
  // Sun before mount keeps SSR/CSR markup identical.
  const Icon = mounted && theme === "light" ? Moon : Sun;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t("toggle_theme")}
      title={t("toggle_theme")}
      className={`flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-bg-elevated/70 text-fg-muted transition hover:border-brand/40 hover:text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${className}`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
