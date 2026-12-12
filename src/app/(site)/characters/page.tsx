import { CharacterArchive } from "@sovia/home";
import { getHomeCopy } from "@sovia/home/i18n/copy";
import { createSiteMetadata } from "@sovia/shared/i18n/metadata";
import { getCurrentSiteLocale } from "@sovia/shared/i18n/server";
import { getCharacterDataPath } from "@sovia/shared/seo/character-path";
import { createCharacterArchiveSchema } from "@sovia/shared/seo/schema";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getCurrentSiteLocale();
  const copy = getHomeCopy(locale).characters;
  return createSiteMetadata({
    locale,
    path: "/characters",
    title: copy.title,
    description: copy.archiveDescription,
    jsonPath: getCharacterDataPath(),
  });
}

export default async function Page() {
  const locale = await getCurrentSiteLocale();
  const copy = getHomeCopy(locale);
  const schema = createCharacterArchiveSchema(
    locale,
    copy.characters.title,
    copy.characters.archiveDescription,
  );
  return (
    <>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Generated from local Canon and locale data.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <CharacterArchive
        copy={copy.characters}
        worldTitle={copy.worldOrigin.title}
        locale={locale}
      />
    </>
  );
}
