"use client";

import {
  ANALYTICS_COOKIE_MAX_AGE,
  type AnalyticsConsentChoice,
  GoogleAnalytics,
  setGoogleAnalyticsConsent,
} from "@sovia/shared/ui/google-analytics";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { LayoutCopy } from "../i18n/copy";

const CONSENT_COOKIE = "sovia-analytics-consent";
const PANEL_ID = "analytics-cookie-settings";
const AnalyticsConsentContext = createContext<{
  expanded: boolean;
  openSettings: (trigger: HTMLButtonElement) => void;
} | null>(null);

function readChoice(): AnalyticsConsentChoice | null {
  const value = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith(`${CONSENT_COOKIE}=`))
    ?.slice(CONSENT_COOKIE.length + 1);
  return value === "accepted" || value === "cookieless" || value === "declined"
    ? value
    : null;
}

export function AnalyticsConsent({
  children,
  copy,
}: {
  children: ReactNode;
  copy: LayoutCopy["analyticsConsent"];
}) {
  const [choice, setChoice] = useState<AnalyticsConsentChoice | null>();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const settingsTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function syncChoice() {
      const savedChoice = readChoice();
      setGoogleAnalyticsConsent(savedChoice);
      setChoice(savedChoice);
    }

    syncChoice();
    window.addEventListener("focus", syncChoice);
    window.addEventListener("pageshow", syncChoice);
    window.cookieStore?.addEventListener("change", syncChoice);
    return () => {
      window.removeEventListener("focus", syncChoice);
      window.removeEventListener("pageshow", syncChoice);
      window.cookieStore?.removeEventListener("change", syncChoice);
    };
  }, []);

  useEffect(() => {
    if (settingsOpen) panel.current?.focus();
  }, [settingsOpen]);

  function openSettings(trigger: HTMLButtonElement) {
    settingsTrigger.current = trigger;
    setSettingsOpen(true);
    panel.current?.focus();
  }

  function choose(nextChoice: AnalyticsConsentChoice) {
    const secure = window.location.protocol === "https:" ? "; secure" : "";
    setGoogleAnalyticsConsent(nextChoice);
    // biome-ignore lint/suspicious/noDocumentCookie: Store the visitor's cookie preference.
    document.cookie = `${CONSENT_COOKIE}=${nextChoice}; path=/; max-age=${ANALYTICS_COOKIE_MAX_AGE}; samesite=lax${secure}`;
    setChoice(nextChoice);
    setSettingsOpen(false);
    settingsTrigger.current?.focus();
    settingsTrigger.current = null;
  }

  const expanded = choice === null || settingsOpen;
  const options = [
    ["declined", copy.reject],
    ["cookieless", copy.cookieless],
    ["accepted", copy.accept],
  ] as const;

  return (
    <AnalyticsConsentContext.Provider value={{ expanded, openSettings }}>
      {children}
      {expanded && (
        <section
          aria-labelledby="analytics-cookie-title"
          className="fixed inset-x-3 bottom-3 z-50 mx-auto max-h-[calc(100dvh-1.5rem)] max-w-2xl overflow-y-auto border border-ink/25 bg-paper p-4 text-ink shadow-lg sm:bottom-5 sm:p-5"
          id={PANEL_ID}
          ref={panel}
          tabIndex={-1}
        >
          <h2 className="text-base font-semibold" id="analytics-cookie-title">
            {copy.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed">{copy.description}</p>
          <a
            className="mt-2 inline-block text-sm underline underline-offset-2"
            href="https://policies.google.com/technologies/partner-sites"
          >
            {copy.googlePrivacy}
          </a>
          <div className="mt-4 flex flex-wrap gap-2">
            {options.map(([option, label]) => (
              <button
                aria-pressed={choice === option}
                className={`cursor-pointer border px-3 py-2 text-sm font-medium hover:bg-ink/10 aria-pressed:bg-ink/10 ${
                  option === "accepted"
                    ? "border-[rgb(var(--red))] text-red-800 [html[data-theme=dark]_&]:text-red-300"
                    : "border-ink/40"
                }`}
                key={option}
                onClick={() => choose(option)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
        </section>
      )}
      {(choice === "accepted" || choice === "cookieless") && (
        <GoogleAnalytics />
      )}
    </AnalyticsConsentContext.Provider>
  );
}

export function AnalyticsSettingsButton({ label }: { label: string }) {
  const consent = useContext(AnalyticsConsentContext);
  if (!consent) return null;

  return (
    <button
      aria-controls={consent.expanded ? PANEL_ID : undefined}
      aria-expanded={consent.expanded}
      className="hover-text-yellow cursor-pointer text-start"
      onClick={(event) => consent.openSettings(event.currentTarget)}
      type="button"
    >
      {label}
    </button>
  );
}
