import type { SiteLocale } from "@sovia/shared/i18n/site-locale";
import { getSoundCopy } from "../i18n/copy";
import type { MusicWorkWithContent } from "../model/music";

function stripMarkdown(value: string) {
  return value
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#>*_~|-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(value: string, maxLength: number) {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength - 1).trimEnd()}...`;
}

export function getWorkTitle(work: MusicWorkWithContent) {
  return work.title;
}

export function getLocalizedWorkTitle(
  work: MusicWorkWithContent,
  _locale?: SiteLocale,
) {
  return getWorkTitle(work);
}

export function getWorkDescription(
  work: MusicWorkWithContent,
  locale?: SiteLocale,
) {
  const firstDescription = [
    work.shortDescription,
    work.introText,
    work.productionNotes,
  ].find((text) => text?.trim());

  if (firstDescription?.trim()) {
    return truncate(stripMarkdown(firstDescription), 155);
  }

  const copy = getSoundCopy(locale);
  const source = work.original
    ? copy.card.adaptedFrom.replace("{{original}}", work.original)
    : copy.card.originalWork;

  return truncate(
    [work.title, source, work.series, copy.page.openGraphDescription]
      .filter(Boolean)
      .join(" · "),
    155,
  );
}
