import { SITE_URL } from "@sovia/shared";
import {
  OPEN_CULTURE_PATH,
  SONG_PLANS_PATH,
  WORLD_ORIGIN_PATH,
} from "@sovia/shared/constants/routes";
import { SITE_LOCALES } from "@sovia/shared/i18n/site-locale";
import {
  getSiteLanguageAlternates,
  getSiteLocalizedPath,
} from "@sovia/shared/i18n/site-routing";
import {
  characterIds,
  getCharacterPath,
} from "@sovia/shared/seo/character-path";
import { getCharacterImageUrls } from "@sovia/shared/seo/schema";
import { loadMusicIndex } from "@sovia/sound";
import {
  DEFAULT_SOVIA_TEST_LOCALE,
  SOVIA_TEST_LOCALES,
} from "@sovia/sovia-test/i18n/config";
import { getDefaultSoviaTestCopy } from "@sovia/sovia-test/i18n/copy";
import {
  getSoviaTestCanonicalLanguageAlternates,
  getSoviaTestCanonicalPath,
} from "@sovia/sovia-test/i18n/seo";
import type { MetadataRoute } from "next";
import {
  isSiteTrafficEnabled,
  SITE_TRAFFIC_PATH,
} from "@/features/site-traffic/data";
import { getPublicPlanSitemapEntries } from "@/features/song-plans/data";

export const dynamic = "force-dynamic";

const STATIC_PATHS = [
  "/",
  "/about",
  "/creator",
  WORLD_ORIGIN_PATH,
  OPEN_CULTURE_PATH,
  "/characters",
  "/gallery",
  "/gallery/cosplay",
  "/sound",
  "/contact",
  SONG_PLANS_PATH,
  "/lab/model-viewer",
  "/lyrics-library",
  "/music-release",
  "/concept-design",
  "/soviet-anime",
  "/video-images",
  "/community",
  "/lab",
  "/lab/air-con",
  "/lab/winter-hearth",
  "/usage",
] as const;

const SOVIA_TEST_PATHS = ["/lab/sovia-test", "/lab/sovia-test/types"] as const;

function absoluteUrl(path: string) {
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}

function getAbsoluteLanguageAlternates(path: string) {
  const alternates = getSoviaTestCanonicalLanguageAlternates(path);

  return Object.fromEntries([
    [
      "x-default",
      absoluteUrl(getSoviaTestCanonicalPath(path, DEFAULT_SOVIA_TEST_LOCALE)),
    ],
    ...SOVIA_TEST_LOCALES.map((locale) => [
      locale,
      absoluteUrl(alternates[locale]),
    ]),
  ]);
}

function getAbsoluteSiteLanguageAlternates(path: string) {
  const alternates = getSiteLanguageAlternates(path);

  return Object.fromEntries([
    ["x-default", absoluteUrl(getSiteLocalizedPath(path, "en-US"))],
    ...SITE_LOCALES.map((locale) => [locale, absoluteUrl(alternates[locale])]),
  ]);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = isSiteTrafficEnabled()
    ? [...STATIC_PATHS, SITE_TRAFFIC_PATH]
    : STATIC_PATHS;
  const staticRoutes: MetadataRoute.Sitemap = paths.flatMap((path) =>
    SITE_LOCALES.map((locale) => ({
      url: absoluteUrl(getSiteLocalizedPath(path, locale)),
      changeFrequency: path === "/sound" ? "daily" : "weekly",
      priority: path === "/" ? 1 : path === "/sound" ? 0.9 : 0.7,
      alternates: {
        languages: getAbsoluteSiteLanguageAlternates(path),
      },
    })),
  );

  const characterRoutes: MetadataRoute.Sitemap = characterIds.flatMap((id) => {
    const path = getCharacterPath(id);
    const images = getCharacterImageUrls(id);
    return SITE_LOCALES.map((locale) => ({
      url: absoluteUrl(getSiteLocalizedPath(path, locale)),
      changeFrequency: "weekly" as const,
      priority: 0.7,
      images,
      alternates: { languages: getAbsoluteSiteLanguageAlternates(path) },
    }));
  });

  const testCopy = getDefaultSoviaTestCopy();
  const testTypePaths = Object.keys(testCopy.types).map(
    (type) => `/lab/sovia-test/type/${type.toLowerCase()}`,
  );
  const soviaTestRoutes: MetadataRoute.Sitemap = [
    ...SOVIA_TEST_PATHS,
    ...testTypePaths,
  ].flatMap((path) =>
    SOVIA_TEST_LOCALES.map((locale) => ({
      url: absoluteUrl(getSoviaTestCanonicalPath(path, locale)),
      changeFrequency: "weekly",
      priority: path === "/lab/sovia-test" ? 0.8 : 0.65,
      alternates: {
        languages: getAbsoluteLanguageAlternates(path),
      },
    })),
  );

  const workRoutes: MetadataRoute.Sitemap = (await loadMusicIndex())
    .filter((work) => work.u2bId)
    .flatMap((work) => {
      const path = `/sound/${work.path}`;

      return SITE_LOCALES.map((locale) => ({
        url: absoluteUrl(getSiteLocalizedPath(path, locale)),
        changeFrequency: "monthly",
        priority: 0.7,
        alternates: {
          languages: getAbsoluteSiteLanguageAlternates(path),
        },
      }));
    });

  const plans = await getPublicPlanSitemapEntries();
  const planRoutes: MetadataRoute.Sitemap = plans.flatMap((plan) => {
    const path = `${SONG_PLANS_PATH}/${encodeURIComponent(plan.id)}`;
    return SITE_LOCALES.map((locale) => ({
      url: absoluteUrl(getSiteLocalizedPath(path, locale)),
      lastModified: plan.updatedAt,
      changeFrequency: "weekly",
      priority: 0.5,
      alternates: { languages: getAbsoluteSiteLanguageAlternates(path) },
    }));
  });
  return [
    ...staticRoutes,
    ...characterRoutes,
    ...soviaTestRoutes,
    ...workRoutes,
    ...planRoutes,
  ];
}
