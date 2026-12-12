import type { SiteLocale } from "@sovia/shared/i18n/site-locale";
import type { CharacterId } from "@sovia/shared/seo/character-path";
import canon from "../../../../data/canon/sovia.json";

export function getCharacterDisplayName(id: CharacterId, locale: SiteLocale) {
  return canon.entities.characters[id].localizedNames[locale];
}

export function getCharacterPageTitle(
  id: CharacterId,
  locale: SiteLocale,
  title: string,
) {
  const name = getCharacterDisplayName(id, locale);
  const english = canon.entities.characters[id].displayName;
  return `${name === english ? name : `${name} (${english})`} | ${title}`;
}
