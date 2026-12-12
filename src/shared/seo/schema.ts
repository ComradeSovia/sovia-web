import canon from "../../../data/canon/sovia.json";
import { ORGANIZATION_SAME_AS } from "../config/external-links";
import { SITE_URL, siteUrl } from "../config/site";
import { WORLD_ORIGIN_PATH } from "../constants/routes";
import type { SiteLocale } from "../i18n/site-locale";
import { getSiteLocalizedPath } from "../i18n/site-routing";
import {
  type CharacterId,
  characterIds,
  getCharacterDataPath,
  getCharacterPath,
} from "./character-path";

type GraphNode = Record<string, unknown>;

export type SiteSchemaCopy = {
  site: {
    description: string;
    name: string;
    title: string;
  };
};

export type MusicRecordingSchemaInput = {
  locale: SiteLocale;
  description?: string;
  image?: string;
  original?: string | null;
  path: string;
  series?: string | null;
  title: string;
  u2bId?: string | null;
};

const { project, creator, characters } = canon.entities;
const websiteId = `${canon.canonicalSite}/#website`;

function stripUndefined<T extends GraphNode>(node: T) {
  return Object.fromEntries(
    Object.entries(node).filter(([, value]) => value !== undefined),
  );
}

export function createJsonLd(graph: GraphNode | GraphNode[]) {
  return {
    "@context": "https://schema.org",
    "@graph": Array.isArray(graph) ? graph : [graph],
  };
}

export function createProjectSchema() {
  return {
    "@type": "CreativeWork",
    "@id": project["@id"],
    name: project.name,
    alternateName: Object.values(project.localizedNames),
    description: project.description,
    url: project.url,
    creator: { "@id": creator["@id"] },
    character: Object.values(characters).map((character) => ({
      "@id": character["@id"],
    })),
    sameAs: ORGANIZATION_SAME_AS,
  };
}

export function createCreatorSchema() {
  return {
    "@type": "Person",
    "@id": creator["@id"],
    name: creator.name,
    alternateName: Object.values(creator.localizedNames),
    description: creator.description,
    disambiguatingDescription: creator.role,
    url: creator.url,
  };
}

export function getCharacterImageUrls(id: CharacterId) {
  const { images, expressionFrames } = characters[id];
  return [
    images.hero,
    images.portrait,
    images.outfits,
    images.avatar,
    ...expressionFrames,
  ].map(siteUrl);
}

export function createCharacterSchema(
  id: CharacterId,
  locale: SiteLocale = "en-US",
  description = characters[id].description,
  fullName = characters[id].nativeName,
) {
  const character = characters[id];
  const url = siteUrl(getSiteLocalizedPath(getCharacterPath(id), locale));
  return {
    "@type": "Person",
    "@id": character["@id"],
    name: character.name,
    alternateName: [
      ...new Set(
        [
          character.displayName,
          character.nativeName,
          fullName,
          ...Object.values(character.localizedNames),
        ].filter((value) => value !== character.name),
      ),
    ],
    description,
    disambiguatingDescription:
      id === "runa"
        ? characters.runa.identityNote
        : character.identity === "Undisclosed"
          ? "Fictional character in Comrade Sovia."
          : `Fictional character in Comrade Sovia. ${character.identity}.`,
    url,
    mainEntityOfPage: { "@id": `${url}#webpage` },
    image: getCharacterImageUrls(id),
    identifier: character.identityNumber ?? undefined,
    knowsLanguage: character.languages,
    subjectOf: [
      { "@id": project["@id"] },
      {
        "@type": "CreativeWork",
        url: siteUrl(getCharacterDataPath(id)),
        encodingFormat: "application/json",
        inLanguage: canon.language,
      },
    ],
  };
}

export function createWebsiteSchema(copy: SiteSchemaCopy) {
  return {
    "@type": "WebSite",
    "@id": websiteId,
    name: copy.site.name,
    headline: copy.site.title,
    description: copy.site.description,
    url: SITE_URL,
    publisher: { "@id": creator["@id"] },
    about: { "@id": project["@id"] },
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl("/sound")}?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function createHomePageSchema(copy: SiteSchemaCopy) {
  return createJsonLd([
    createProjectSchema(),
    createCreatorSchema(),
    createWebsiteSchema(copy),
    {
      "@type": "WebPage",
      "@id": siteUrl("/#webpage"),
      url: SITE_URL,
      name: copy.site.title,
      description: copy.site.description,
      isPartOf: {
        "@id": websiteId,
      },
      about: {
        "@id": project["@id"],
      },
    },
  ]);
}

function createPageNode(
  path: string,
  locale: SiteLocale,
  name: string,
  description: string,
  mainEntityId: string,
) {
  const url = siteUrl(getSiteLocalizedPath(path, locale));
  return {
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: locale,
    isPartOf: { "@id": websiteId },
    mainEntity: { "@id": mainEntityId },
  };
}

export function createAboutProjectPageSchema(
  locale: SiteLocale,
  name: string,
  description: string,
) {
  return createJsonLd([
    createProjectSchema(),
    createCreatorSchema(),
    createPageNode("/about", locale, name, description, project["@id"]),
  ]);
}

export function createCreatorPageSchema(
  locale: SiteLocale,
  name: string,
  description: string,
) {
  return createJsonLd([
    createProjectSchema(),
    createCreatorSchema(),
    createPageNode("/creator", locale, name, description, creator["@id"]),
  ]);
}

export function createCharacterArchiveSchema(
  locale: SiteLocale,
  name: string,
  description: string,
) {
  const listId = siteUrl(
    `${getSiteLocalizedPath("/characters", locale)}#characters`,
  );
  return createJsonLd([
    createProjectSchema(),
    {
      ...createPageNode("/characters", locale, name, description, listId),
      "@type": "CollectionPage",
      about: { "@id": project["@id"] },
    },
    {
      "@type": "ItemList",
      "@id": listId,
      numberOfItems: characterIds.length,
      itemListElement: characterIds.map((id, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Person",
          "@id": characters[id]["@id"],
          name: characters[id].localizedNames[locale],
          url: siteUrl(getSiteLocalizedPath(getCharacterPath(id), locale)),
          image: siteUrl(characters[id].images.avatar),
        },
      })),
    },
  ]);
}

export function createCharacterPageSchema(
  id: CharacterId,
  locale: SiteLocale,
  page: {
    name: string;
    archiveTitle: string;
    description: string;
    fullName: string;
  },
) {
  const profile = characters[id];
  const { name, archiveTitle, description, fullName } = page;
  const related = characterIds.filter((otherId) =>
    profile.relationships.some(({ characterId }) => characterId === otherId),
  );
  return createJsonLd([
    createProjectSchema(),
    createCreatorSchema(),
    createCharacterSchema(id, locale, description, fullName),
    {
      ...createPageNode(
        getCharacterPath(id),
        locale,
        name,
        description,
        profile["@id"],
      ),
      primaryImageOfPage: {
        "@type": "ImageObject",
        contentUrl: siteUrl(profile.images.hero),
        width: profile.imageDimensions.hero.width,
        height: profile.imageDimensions.hero.height,
      },
      breadcrumb: {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: archiveTitle,
            item: siteUrl(getSiteLocalizedPath("/characters", locale)),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: profile.localizedNames[locale],
            item: siteUrl(getSiteLocalizedPath(getCharacterPath(id), locale)),
          },
        ],
      },
      mentions: related.map((otherId) => ({
        "@type": "Person",
        "@id": characters[otherId]["@id"],
        name: characters[otherId].localizedNames[locale],
        url: siteUrl(getSiteLocalizedPath(getCharacterPath(otherId), locale)),
      })),
    },
  ]);
}

export function createMusicRecordingSchema({
  locale,
  description,
  image,
  original,
  path,
  series,
  title,
  u2bId,
}: MusicRecordingSchemaInput) {
  const url = siteUrl(getSiteLocalizedPath(`/sound/${path}`, locale));
  const recordingId = `${url}#music-recording`;

  return createJsonLd([
    createProjectSchema(),
    createCreatorSchema(),
    stripUndefined({
      "@type": "MusicRecording",
      "@id": recordingId,
      name: title,
      description,
      url,
      image,
      byArtist: {
        "@id": creator["@id"],
      },
      creator: {
        "@id": creator["@id"],
      },
      about: { "@id": project["@id"] },
      inAlbum: series
        ? {
            "@type": "MusicAlbum",
            name: series,
          }
        : undefined,
      isBasedOn: original || undefined,
      sameAs: u2bId ? `https://www.youtube.com/watch?v=${u2bId}` : undefined,
    }),
    {
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: title,
      description,
      isPartOf: {
        "@id": websiteId,
      },
      mainEntity: {
        "@id": recordingId,
      },
    },
  ]);
}

export function createWorldOriginPageSchema(
  locale: SiteLocale,
  name: string,
  description: string,
) {
  return createJsonLd([
    createProjectSchema(),
    createCreatorSchema(),
    createPageNode(
      WORLD_ORIGIN_PATH,
      locale,
      name,
      description,
      project["@id"],
    ),
  ]);
}
