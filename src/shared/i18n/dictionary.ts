import {
  DEFAULT_SITE_LOCALE,
  matchSiteLocale,
  type SiteLocale,
} from "./site-locale";

type Primitive = string | number | boolean | null | undefined;

export type DeepPartial<T> = T extends Primitive
  ? T
  : T extends readonly (infer Item)[]
    ? readonly DeepPartial<Item>[]
    : T extends (infer Item)[]
      ? DeepPartial<Item>[]
      : {
          [Key in keyof T]?: DeepPartial<T[Key]>;
        };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mergeUnknownWithFallback(
  fallback: unknown,
  override?: unknown,
): unknown {
  if (override === undefined || override === fallback) {
    return fallback;
  }

  if (Array.isArray(fallback) || Array.isArray(override)) {
    return override;
  }

  if (isRecord(fallback) && isRecord(override)) {
    const merged: Record<string, unknown> = { ...fallback };

    for (const [key, value] of Object.entries(override)) {
      merged[key] = mergeUnknownWithFallback(fallback[key], value);
    }

    return merged;
  }

  return override;
}

export function mergeWithFallback<T>(
  fallback: T,
  override?: DeepPartial<T>,
): T {
  return mergeUnknownWithFallback(fallback, override) as T;
}

export function createDictionaryGetter<T>(
  fallback: T,
  dictionaries: Partial<Record<SiteLocale, DeepPartial<T>>>,
) {
  // Dictionaries contain static copy only. Cache by supported locale, never raw request data.
  const resolved = new Map<SiteLocale, T>();

  return function getDictionary(locale = DEFAULT_SITE_LOCALE): T {
    const matchedLocale = matchSiteLocale(locale) ?? DEFAULT_SITE_LOCALE;
    const cached = resolved.get(matchedLocale);
    if (cached !== undefined) return cached;

    const copy = mergeWithFallback(fallback, dictionaries[matchedLocale]);
    resolved.set(matchedLocale, copy);
    return copy;
  };
}
