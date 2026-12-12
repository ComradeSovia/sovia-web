import { siteUrl } from "../config/site";
import { SONG_PLANS_PATH } from "../constants/routes";
import { stripSiteLocaleFromPath } from "../i18n/site-routing";

export const SHARE_CARD_SIZE = { width: 1200, height: 630 };

export function getPageShareImage(locale: string, path: string, title: string) {
  const pathname = stripSiteLocaleFromPath(path.split(/[?#]/, 1)[0] || "/");
  // Result cards describe the archetype and never encode the individual result.
  const sharePath = pathname.replace(
    /^(\/lab\/sovia-test\/result\/[^/]+)\/[^/]+$/,
    "$1",
  );
  const query = new URLSearchParams({
    locale,
    path: sharePath,
    v:
      sharePath === SONG_PLANS_PATH || sharePath.startsWith("/characters/")
        ? "2"
        : "1",
  });

  return {
    url: siteUrl(`/api/share-card?${query}`),
    ...SHARE_CARD_SIZE,
    alt: title,
  };
}
