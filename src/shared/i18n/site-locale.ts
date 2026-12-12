export const DEFAULT_SITE_LOCALE = "en-US";

export const SITE_LOCALES = [
  "en-US",
  "zh-CN",
  "zh-TW",
  "ja-JP",
  "ko-KR",
  "ru-RU",
] as const;

export type SiteLocale = (typeof SITE_LOCALES)[number];

export const SITE_LOCALE_LABELS: Record<SiteLocale, string> = {
  "en-US": "English",
  "zh-CN": "中文（简体）",
  "zh-TW": "繁體中文",
  "ja-JP": "日本語",
  "ko-KR": "한국어",
  "ru-RU": "Русский",
};

export const SITE_LOCALE_STORAGE_KEY = "sovia-site-locale";

export function normalizeSiteLocale(value: string) {
  return value.trim().replaceAll("_", "-");
}

export function matchSiteLocale(value: string) {
  const normalized = normalizeSiteLocale(value).toLowerCase();
  const [language, variant] = normalized.split("-", 2);

  // The explicit Chinese script takes precedence over a following region.
  if (language === "zh") {
    return variant === "hant" ||
      variant === "tw" ||
      variant === "hk" ||
      variant === "mo"
      ? "zh-TW"
      : "zh-CN";
  }

  return SITE_LOCALES.find((locale) => locale.startsWith(`${language}-`));
}
