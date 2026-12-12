import { characterAccents } from "@sovia/home/data/character-art";
import { getCharacterDisplayName } from "@sovia/home/data/character-names";
import { getHomeCards } from "@sovia/home/data/home-cards";
import { getHomeCopy } from "@sovia/home/i18n/copy";
import { getOpenCultureCopy } from "@sovia/home/i18n/open-culture/copy";
import {
  OPEN_CULTURE_PATH,
  SONG_PLANS_PATH,
  WORLD_ORIGIN_PATH,
} from "@sovia/shared/constants/routes";
import { getSharedCopy } from "@sovia/shared/i18n/copy";
import { SITE_LOCALES, type SiteLocale } from "@sovia/shared/i18n/site-locale";
import { stripSiteLocaleFromPath } from "@sovia/shared/i18n/site-routing";
import {
  characterIds,
  getCharacterPath,
} from "@sovia/shared/seo/character-path";
import { getSoundCopy } from "@sovia/sound/i18n/copy";
import {
  SOVIA_TEST_LOCALES,
  SOVIA_TEST_PATH,
} from "@sovia/sovia-test/i18n/config";
import {
  getDefaultSoviaTestCopy,
  getSoviaTestCopy,
} from "@sovia/sovia-test/i18n/copy";
import { getPublicPlan } from "@/features/song-plans/data";
import canon from "../../../../data/canon/sovia.json";
import type { ShareCardSymbol } from "./design";

export type ShareCard = {
  title: string;
  symbol: ShareCardSymbol;
  artwork?: string | string[];
  characterAccent?: string;
};

const characterHeroes = characterIds.map((id) =>
  canon.entities.characters[id].images.hero.slice(1),
);

const cardSymbols = {
  "lyrics-library": "lyrics",
  "music-release": "record",
  "concept-design": "design",
  "video-images": "film",
  community: "community",
} as const;

function getTestCard(path: string, language: string): ShareCard | null {
  const locale = SOVIA_TEST_LOCALES.find((value) => value === language);
  if (!locale) return null;

  const copy = getSoviaTestCopy(locale);
  if (path === SOVIA_TEST_PATH)
    return { title: copy.page.title, symbol: "test" };
  if (path === `${SOVIA_TEST_PATH}/types`) {
    return { title: copy.typesPage.title, symbol: "types" };
  }

  const match = /^\/lab\/sovia-test\/(type|result)\/([a-z0-9-]+)$/i.exec(path);
  if (!match) return null;

  const code = match[2].toUpperCase();
  const types = getDefaultSoviaTestCopy().types;
  if (!Object.hasOwn(types, code)) return null;
  if (match[1] === "result") {
    return { title: `${code} | ${copy.page.title}`, symbol: "result" };
  }
  const archetype = copy.types[code] ?? types[code];
  return { title: `${code} | ${archetype.title}`, symbol: "types" };
}

async function getSiteCard(
  path: string,
  locale: SiteLocale,
): Promise<ShareCard | null> {
  const shared = getSharedCopy(locale);
  const home = getHomeCopy(locale);
  const cards: Record<string, ShareCard> = {
    "/": { title: shared.site.title, symbol: "home" },
    "/sound": { title: getSoundCopy(locale).page.title, symbol: "music" },
    "/about": { title: home.about.title, symbol: "archive" },
    "/characters": {
      title: home.characters.title,
      symbol: "archive",
      artwork: characterHeroes,
      characterAccent: characterAccents.sovia,
    },
    "/creator": {
      title: home.creator.title,
      symbol: "person",
      artwork: "assets/about/creator.png",
    },
    [WORLD_ORIGIN_PATH]: { title: home.worldOrigin.title, symbol: "world" },
    [OPEN_CULTURE_PATH]: {
      title: getOpenCultureCopy(locale).title,
      symbol: "culture",
    },
    [SONG_PLANS_PATH]: {
      title: shared.songPlans.title,
      symbol: "plans",
      artwork: "assets/home-cards/song-plans.webp",
    },
    "/soviet-anime": { title: home.sovietAnime.metadataTitle, symbol: "anime" },
    "/gallery": { title: shared.pages.gallery.title, symbol: "gallery" },
    "/lab": { title: shared.pages.tools.title, symbol: "lab" },
    "/lab/air-con": { title: shared.pages.airCon.title, symbol: "air" },
    "/lab/model-viewer": {
      title: shared.pages.modelViewer.title,
      symbol: "model",
    },
    "/notice": { title: shared.pages.notice.title, symbol: "notice" },
    "/usage": { title: shared.pages.usage.title, symbol: "usage" },
    "/request": { title: shared.pages.request.title, symbol: "request" },
    "/report": { title: shared.pages.report.title, symbol: "report" },
    "/contact": { title: shared.contact.title, symbol: "contact" },
  };
  if (cards[path]) return cards[path];

  if (path.startsWith("/characters/")) {
    const id = characterIds.find((value) => getCharacterPath(value) === path);
    if (!id) return null;
    return {
      title: getCharacterDisplayName(id, locale),
      symbol: "person",
      artwork: canon.entities.characters[id].images.hero.slice(1),
      characterAccent: characterAccents[id],
    };
  }

  if (path.startsWith(`${SONG_PLANS_PATH}/`)) {
    const id = path.slice(SONG_PLANS_PATH.length + 1);
    if (!/^[a-z0-9-]{1,100}$/i.test(id)) return null;
    const plan = await getPublicPlan(id);
    return plan ? { title: plan.title, symbol: "plans" } : null;
  }

  const card = getHomeCards(home, shared, locale).find(
    (item) => stripSiteLocaleFromPath(item.route.href) === path,
  );
  if (!card || !Object.hasOwn(cardSymbols, card.id)) return null;
  return {
    title: card.title,
    symbol: cardSymbols[card.id as keyof typeof cardSymbols],
  };
}

export async function getShareCard(path: string, language: string) {
  if (!path.startsWith("/") || path.length > 180) return null;

  if (path === SOVIA_TEST_PATH || path.startsWith(`${SOVIA_TEST_PATH}/`)) {
    return getTestCard(path, language);
  }
  const locale = SITE_LOCALES.find((value) => value === language);
  return locale ? getSiteCard(path, locale) : null;
}
