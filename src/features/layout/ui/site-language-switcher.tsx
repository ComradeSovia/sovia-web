"use client";

import {
  SITE_LOCALE_LABELS,
  SITE_LOCALE_STORAGE_KEY,
  SITE_LOCALES,
  type SiteLocale,
} from "@sovia/shared/i18n/site-locale";
import {
  getSiteLocalizedPath,
  stripSiteLocaleFromPath,
} from "@sovia/shared/i18n/site-routing";
import { SOVIA_TEST_PATH } from "@sovia/sovia-test/i18n/config";
import { getSoviaTestCanonicalPath } from "@sovia/sovia-test/i18n/routing";
import { Check, ChevronDown, Languages } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

function languageHref(url: URL, locale: SiteLocale) {
  const path = stripSiteLocaleFromPath(url.pathname);
  const target =
    path === SOVIA_TEST_PATH || path.startsWith(`${SOVIA_TEST_PATH}/`)
      ? getSoviaTestCanonicalPath(path, locale)
      : getSiteLocalizedPath(url.pathname, locale);
  return target + url.search + url.hash;
}

export function SiteLanguageSwitcher({
  label,
  locale,
}: {
  label: string;
  locale: SiteLocale;
}) {
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [currentUrl, setCurrentUrl] = useState<URL | null>(null);

  // The proxy resolves the URL and cookie before rendering. Stale storage must
  // never redirect a visitor away from a shared link.
  useEffect(() => {
    try {
      window.localStorage.setItem(SITE_LOCALE_STORAGE_KEY, locale);
    } catch {
      // The URL remains usable if storage is disabled.
    }
  }, [locale]);

  useEffect(() => {
    if (!currentUrl) return;
    function closeOutside(event: Event) {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      )
        setCurrentUrl(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setCurrentUrl(null);
      buttonRef.current?.focus();
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [currentUrl]);

  function toggle() {
    if (currentUrl) {
      setCurrentUrl(null);
      return;
    }
    const url = new URL(window.location.href);
    if (url.searchParams.has("lang")) url.searchParams.delete("lang");
    setCurrentUrl(url);
  }

  return (
    <div className="relative shrink-0" ref={rootRef}>
      <button
        ref={buttonRef}
        aria-controls={currentUrl ? menuId : undefined}
        aria-expanded={!!currentUrl}
        aria-label={`${label} · ${SITE_LOCALE_LABELS[locale]}`}
        className="site-language-toggle"
        onClick={toggle}
        title={label}
        type="button"
      >
        <Languages aria-hidden size={18} />
        <span>{SITE_LOCALE_LABELS[locale]}</span>
        <ChevronDown aria-hidden size={14} />
      </button>
      {currentUrl && (
        <nav
          className="site-popover site-language-menu"
          id={menuId}
          aria-label={label}
        >
          {SITE_LOCALES.map((option) => (
            // Language prefixes rewrite to the same route. A document navigation
            // also refreshes the root layout, its translations, fonts and html lang.
            <a
              key={option}
              href={languageHref(currentUrl, option)}
              lang={option}
              hrefLang={option}
              aria-current={option === locale ? "true" : undefined}
              onClick={(event) => {
                if (option === locale) {
                  event.preventDefault();
                  buttonRef.current?.focus();
                }
                setCurrentUrl(null);
              }}
            >
              {SITE_LOCALE_LABELS[option]}
              {option === locale && <Check aria-hidden size={16} />}
            </a>
          ))}
        </nav>
      )}
    </div>
  );
}
