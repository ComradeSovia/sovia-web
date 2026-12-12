import { getRoutes } from "@sovia/shared";
import { getDefaultSharedCopy, type SharedCopy } from "@sovia/shared/i18n/copy";
import type { SiteLocale } from "@sovia/shared/i18n/site-locale";
import { getSiteLocalizedPath } from "@sovia/shared/i18n/site-routing";
import type { RouteItem } from "@sovia/shared/model/nav";
import { getDefaultHomeCopy, type HomeCopy } from "../i18n/copy";

export type HomeCardItem = {
  id: string;
  title: string;
  subTitle: string;
  route: RouteItem;
  description: string;
  pageIntro: string;
  links: ReadonlyArray<RouteItem>;
};

function getCardConfig(routes: ReturnType<typeof getRoutes>) {
  return {
    "lyrics-library": {
      route: routes.LyricsLibrary,
      links: [routes.Sound],
    },
    "music-release": {
      route: routes.MusicRelease,
      links: [routes.Spotify, routes.AppleMusic, routes.YoutubeMusic],
    },
    "concept-design": {
      route: routes.ConceptDesign,
      links: [routes.X, routes.Instagram],
    },
    "video-images": {
      route: routes.VideoImages,
      links: [routes.Pixiv],
    },
    community: {
      route: routes.Community,
      links: [routes.Reddit, routes.Discord, routes.VK],
    },
  } as const satisfies Record<
    string,
    {
      links: ReadonlyArray<RouteItem>;
      route: RouteItem;
    }
  >;
}

export function getHomeCards(
  copy: HomeCopy,
  sharedCopy: SharedCopy = getDefaultSharedCopy(),
  locale?: SiteLocale,
): ReadonlyArray<HomeCardItem> {
  const routes = getRoutes(sharedCopy, locale);
  const cardConfig = getCardConfig(routes);

  const cards = copy.cards.map((card) => {
    const config = cardConfig[card.id as keyof typeof cardConfig];

    return {
      ...card,
      links: config.links,
      route: config.route,
    };
  });
  const characterCard: HomeCardItem = {
    id: "characters",
    title: copy.characters.title,
    subTitle: copy.characters.eyebrow,
    description: copy.characters.homeCardDescription,
    pageIntro: copy.characters.homeCardDescription,
    route: {
      label: copy.characters.title,
      href: locale
        ? getSiteLocalizedPath("/characters", locale)
        : "/characters",
    },
    links: [],
  };

  const plans = sharedCopy.songPlans;
  const songPlansCard: HomeCardItem = {
    id: "song-plans",
    title: plans.title,
    subTitle: plans.homeLabel,
    description: plans.intro,
    pageIntro: plans.intro,
    route: { ...routes.SongPlans, label: plans.homeAction },
    links: [],
  };

  return [
    ...cards.slice(0, 2),
    characterCard,
    ...cards.slice(2),
    songPlansCard,
  ];
}

export const HOME_CARDS = getHomeCards(getDefaultHomeCopy());

export function getHomeCard(
  id: HomeCardItem["id"],
  copy = getDefaultHomeCopy(),
  sharedCopy?: SharedCopy,
) {
  return getHomeCards(copy, sharedCopy).find((card) => card.id === id);
}
