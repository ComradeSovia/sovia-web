"use client";

import { usePathname, useSearchParams } from "next/navigation";
import Script from "next/script";
import { Suspense, useEffect } from "react";

const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "G-P0019DW5J8";
const GA_DISABLE_KEY = `ga-disable-${GA_MEASUREMENT_ID}` as const;
export const ANALYTICS_COOKIE_MAX_AGE = 180 * 24 * 60 * 60;
export type AnalyticsConsentChoice = "accepted" | "cookieless" | "declined";

let currentChoice: AnalyticsConsentChoice | null | undefined;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

export function setGoogleAnalyticsConsent(
  choice: AnalyticsConsentChoice | null,
) {
  if (choice === currentChoice) return;
  currentChoice = choice;
  const enabled = choice === "accepted" || choice === "cookieless";
  window[GA_DISABLE_KEY] = !enabled;

  if (enabled) {
    window.gtag?.("consent", "update", {
      analytics_storage: choice === "accepted" ? "granted" : "denied",
    });
  }

  if (choice === "accepted") return;

  const cookieNames = ["_ga", `_ga_${GA_MEASUREMENT_ID.replace(/^G-/, "")}`];
  const hostnameParts = window.location.hostname.split(".");

  // Google can write cookies on the current host or one of its parent domains.
  for (const name of cookieNames) {
    const expiredCookie = `${name}=; max-age=0; path=/`;
    // biome-ignore lint/suspicious/noDocumentCookie: Expire the host-only Analytics cookie.
    document.cookie = expiredCookie;
    for (let index = 0; index < hostnameParts.length - 1; index++) {
      const domain = hostnameParts.slice(index).join(".");
      // biome-ignore lint/suspicious/noDocumentCookie: Expire the domain-scoped Analytics cookie.
      document.cookie = `${expiredCookie}; domain=${domain}`;
    }
  }
}

function GoogleAnalyticsPageView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (window[GA_DISABLE_KEY]) return;

    if (!window.gtag) {
      const dataLayer = window.dataLayer ?? [];
      window.dataLayer = dataLayer;
      function gtag() {
        // biome-ignore lint/complexity/noArguments: The Google tag consumes Arguments objects.
        dataLayer.push(arguments);
      }
      window.gtag = gtag;
      window.gtag("consent", "default", {
        ad_personalization: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        analytics_storage: "denied",
      });
      if (currentChoice === "accepted") {
        window.gtag("consent", "update", { analytics_storage: "granted" });
      }
      window.gtag("js", new Date());
    }

    const query = searchParams.toString();
    const pagePath = query ? `${pathname}?${query}` : pathname;

    window.gtag("config", GA_MEASUREMENT_ID, {
      allow_ad_personalization_signals: false,
      allow_google_signals: false,
      cookie_expires: ANALYTICS_COOKIE_MAX_AGE,
      cookie_update: false,
      page_path: pagePath,
    });
  }, [pathname, searchParams]);

  return null;
}

export function GoogleAnalytics() {
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy="afterInteractive"
      />
      <Suspense fallback={null}>
        <GoogleAnalyticsPageView />
      </Suspense>
    </>
  );
}
