import { getGalleryCopy } from "@sovia/gallery/i18n/copy";
import { CharactersPage } from "@sovia/home";
import { getCharacterPageTitle } from "@sovia/home/data/character-names";
import { getHomeCopy } from "@sovia/home/i18n/copy";
import { getSharedCopy } from "@sovia/shared/i18n/copy";
import { createSiteMetadata } from "@sovia/shared/i18n/metadata";
import { getCurrentSiteLocale } from "@sovia/shared/i18n/server";
import { getSiteLocalizedPath } from "@sovia/shared/i18n/site-routing";
import {
  getCharacterDataPath,
  getCharacterId,
  getCharacterPath,
  getCharacterSlug,
} from "@sovia/shared/seo/character-path";
import { createCharacterPageSchema } from "@sovia/shared/seo/schema";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id: slug } = await params;
  const id = getCharacterId(slug);
  if (!id) notFound();

  const locale = await getCurrentSiteLocale();
  const copy = getHomeCopy(locale).characters;
  return createSiteMetadata({
    locale,
    path: getCharacterPath(id),
    title: getCharacterPageTitle(id, locale, copy.title),
    description: copy.dossiers[id].biography,
    jsonPath: getCharacterDataPath(id),
  });
}

export default async function Page({ params }: PageProps) {
  const { id: slug } = await params;
  const id = getCharacterId(slug);
  if (!id) notFound();

  const locale = await getCurrentSiteLocale();
  if (slug !== getCharacterSlug(id))
    permanentRedirect(getSiteLocalizedPath(getCharacterPath(id), locale));
  const copy = getHomeCopy(locale).characters;
  return (
    <>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Generated from local Canon data.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            createCharacterPageSchema(id, locale, {
              name: getCharacterPageTitle(id, locale, copy.title),
              archiveTitle: copy.title,
              description: copy.dossiers[id].biography,
              fullName: copy.dossiers[id].fullName,
            }),
          ),
        }}
      />
      <CharactersPage
        copy={copy}
        cosplayCopy={getGalleryCopy(locale)}
        modelViewerCopy={getSharedCopy(locale).pages.modelViewer}
        locale={locale}
        selectedId={id}
      />
    </>
  );
}
