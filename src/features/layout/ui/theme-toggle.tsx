"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import type { LayoutCopy } from "../i18n/copy";

export function ThemeToggle({ copy }: { copy: LayoutCopy["theme"] }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const theme = document.documentElement.dataset.theme;
    setDark(
      theme
        ? theme === "dark"
        : window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
  }, []);

  function toggle() {
    const mode = dark ? "light" : "dark";
    document.documentElement.dataset.theme = mode;
    setDark(!dark);
    try {
      window.localStorage.setItem("sovia-theme", mode);
    } catch {
      // Keep the new theme active for this document.
    }
  }

  const label = dark ? copy.light : copy.dark;
  return (
    <button
      type="button"
      className="site-theme-toggle"
      aria-label={label}
      title={label}
      onClick={toggle}
    >
      <Sun aria-hidden size={18} />
      <Moon aria-hidden size={18} />
    </button>
  );
}
