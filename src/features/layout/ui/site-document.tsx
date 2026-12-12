import type { SiteLocale } from "@sovia/shared/i18n/site-locale";
import {
  Geist,
  Noto_Sans,
  Noto_Sans_JP,
  Noto_Sans_KR,
  Noto_Sans_SC,
  Noto_Sans_TC,
} from "next/font/google";
import type { ReactNode } from "react";
import { getLayoutCopy } from "../i18n/copy";
import { AnalyticsConsent } from "./analytics-consent";

const geist = Geist({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-geist",
});

const notoSans = Noto_Sans({
  display: "swap",
  preload: false,
  subsets: ["latin", "cyrillic"],
  variable: "--font-noto-sans",
});

const notoSansJp = Noto_Sans_JP({
  display: "swap",
  preload: false,
  subsets: ["latin", "latin-ext", "cyrillic"],
  variable: "--font-noto-sans-jp",
});

const notoSansKr = Noto_Sans_KR({
  display: "swap",
  preload: false,
  subsets: ["latin", "latin-ext", "cyrillic"],
  variable: "--font-noto-sans-kr",
});

const notoSansSc = Noto_Sans_SC({
  display: "swap",
  preload: false,
  subsets: ["latin", "latin-ext", "cyrillic"],
  variable: "--font-noto-sans-sc",
});

const notoSansTc = Noto_Sans_TC({
  display: "swap",
  preload: false,
  subsets: ["latin", "latin-ext", "cyrillic"],
  variable: "--font-noto-sans-tc",
});

const themeInitScript = `
(function () {
  var mode;
  try { mode = window.localStorage.getItem("sovia-theme"); } catch (_) {}
  if (mode !== "light" && mode !== "dark") {
    mode = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.dataset.theme = mode;
})();
`;

function getSiteFontVariable(locale: SiteLocale) {
  switch (locale) {
    case "ja-JP":
      return notoSansJp.variable;
    case "ko-KR":
      return notoSansKr.variable;
    case "zh-CN":
      return notoSansSc.variable;
    case "zh-TW":
      return notoSansTc.variable;
    default:
      return notoSans.variable;
  }
}

export function SiteDocument({
  children,
  locale,
}: {
  children: ReactNode;
  locale: SiteLocale;
}) {
  return (
    <html
      lang={locale}
      className={`h-full ${geist.variable}`}
      suppressHydrationWarning
    >
      <body
        className={`${getSiteFontVariable(locale)} min-h-full bg-paper text-ink antialiased`}
      >
        <script
          id="theme-init"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: Static theme bootstrap must run before the first paint.
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
        <AnalyticsConsent copy={getLayoutCopy(locale).analyticsConsent}>
          {children}
        </AnalyticsConsent>
      </body>
    </html>
  );
}
