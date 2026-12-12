import { getSharedCopy } from "@sovia/shared/i18n/copy";
import { matchSiteLocale } from "@sovia/shared/i18n/site-locale";
import {
  getSiteLocalizedPath,
  getSiteMetadataAlternates,
} from "@sovia/shared/i18n/site-routing";
import { ContentUnavailable } from "@sovia/shared/ui/content-unavailable";
import {
  getLocalizedWorkTitle,
  getWorkDescription,
  loadMusicWorkWithContent,
  SoundDetail,
} from "@sovia/sound";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

type LocalizedSoundDetailParams = Promise<{ lang: string; path: string }>;

function getLocale(lang: string) {
  return matchSiteLocale(lang);
}

export async function generateMetadata({
  params,
}: {
  params: LocalizedSoundDetailParams;
}): Promise<Metadata> {
  const { lang, path } = await params;
  const locale = getLocale(lang);

  if (!locale) {
    return {};
  }

  const sharedCopy = getSharedCopy(locale);
  const work = await loadMusicWorkWithContent(path);

  if (work === undefined) return { title: sharedCopy.unavailable.title };
  if (!work || !work.u2bId) notFound();

  const basePath = `/sound/${work.path}`;
  const description = getWorkDescription(work, locale);
  const thumbnail = work.u2bId
    ? `https://img.youtube.com/vi/${work.u2bId}/maxresdefault.jpg`
    : "/opengraph-image";
  const title = getLocalizedWorkTitle(work, locale);

  return {
    title,
    description,
    alternates: getSiteMetadataAlternates(basePath, locale),
    openGraph: {
      type: "music.song",
      url: getSiteLocalizedPath(basePath, locale),
      siteName: sharedCopy.site.name,
      title: `${title} | ${sharedCopy.site.name}`,
      description,
      images: [
        {
          url: thumbnail,
          width: 1280,
          height: 720,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${sharedCopy.site.name}`,
      description,
      images: [thumbnail],
    },
  };
}

export default async function LocalizedSoundDetailPage({
  params,
}: {
  params: LocalizedSoundDetailParams;
}) {
  const { lang, path } = await params;
  const locale = getLocale(lang);

  if (!locale) {
    notFound();
  }

  const work = await loadMusicWorkWithContent(path);

  if (work === undefined)
    return <ContentUnavailable copy={getSharedCopy(locale).unavailable} />;
  if (!work || !work.u2bId) {
    notFound();
  }

  if (path !== work.path) {
    permanentRedirect(getSiteLocalizedPath(`/sound/${work.path}`, locale));
  }

  return <SoundDetail locale={locale} work={work} />;
}
