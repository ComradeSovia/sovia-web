import {
  checkYouTubeVideoPublished,
  ensureYouTubeThumbnailCache,
  readYouTubeThumbnailBlurDataUrl,
  readYouTubeThumbnailCacheEntries,
} from "@sovia/youtube-api";
import { cache } from "react";
import type { MusicWork, MusicWorkWithContent } from "../model/music";
import { isDatabaseConnectionError } from "./database-errors";
import { getMusicWorkByPath, listMusicWorks } from "./music-repository";
import { hasDatabaseUrl } from "./prisma";

// An unavailable database (undefined) is distinct from a missing song (null)
// and an empty collection ([]). Use the actual query instead of a COUNT probe.
async function readPublicMusic<T>(query: () => Promise<T>) {
  if (!hasDatabaseUrl()) return undefined;
  try {
    return await query();
  } catch (error) {
    if (isDatabaseConnectionError(error)) return undefined;
    throw error;
  }
}

export async function loadMusicIndex(): Promise<MusicWork[]> {
  return listMusicWorks();
}

/* -------------------------
   Public API
------------------------- */

export async function loadAllMusicWorks(): Promise<MusicWork[] | undefined> {
  const works = await readPublicMusic(listMusicWorks);
  if (!works) return undefined;
  const candidates = works.filter(
    (work): work is MusicWork & { u2bId: string } => Boolean(work.u2bId),
  );
  const cachedByVideoId = await readYouTubeThumbnailCacheEntries(
    candidates.map((work) => work.u2bId),
  );
  const now = new Date();

  const resolved = await mapWithConcurrency(candidates, 4, async (work) => {
    const cached = cachedByVideoId.get(work.u2bId);
    let thumbnailBlurDataUrl: string | null;
    if (cached?.status === "available") {
      thumbnailBlurDataUrl = cached.blurDataUrl;
    } else if (
      cached?.nextRetryAt &&
      cached.nextRetryAt > now &&
      (cached.status === "failed" || cached.status === "missing")
    ) {
      return null;
    } else if (cached?.status === "pending") {
      return null;
    } else {
      const thumbnail = await ensureYouTubeThumbnailCache(work.u2bId);
      if (!thumbnail.exists) return null;
      thumbnailBlurDataUrl = thumbnail.blurDataUrl;
    }

    const availabilityFresh =
      cached?.availabilityNextCheckAt && cached.availabilityNextCheckAt > now;
    if (availabilityFresh && cached.availabilityStatus === "public") {
      return { ...work, thumbnailBlurDataUrl };
    }
    if (
      availabilityFresh &&
      (cached.availabilityStatus === "unavailable" ||
        cached.availabilityStatus === "failed")
    ) {
      return null;
    }
    if (availabilityFresh && cached.availabilityStatus === "checking") {
      return null;
    }

    const publication = await checkYouTubeVideoPublished(work.u2bId);
    return publication.status === "published"
      ? { ...work, thumbnailBlurDataUrl }
      : null;
  });

  // Keep the text used by search, but don't send the full lyrics to every
  // visitor of the index. They remain available on the detail page.
  return resolved.flatMap((work) => {
    if (!work) return [];
    const { lyrics: _lyrics, ...item } = work;
    return [item];
  });
}

// Metadata and the page read the same work during a single server render.
export const loadMusicWorkWithContent = cache(
  async (
    workPath: string,
  ): Promise<MusicWorkWithContent | null | undefined> => {
    const work = await readPublicMusic(() => getMusicWorkByPath(workPath));

    if (!work?.u2bId) {
      return work;
    }

    return {
      ...work,
      thumbnailBlurDataUrl: await readYouTubeThumbnailBlurDataUrl(work.u2bId),
    };
  },
);

export async function getAvailableLanguages(
  workPath: string,
): Promise<string[]> {
  await loadMusicWorkWithContent(workPath);
  return [];
}

async function mapWithConcurrency<T, R>(
  values: readonly T[],
  concurrency: number,
  mapValue: (value: T) => Promise<R>,
) {
  const results = new Array<R>(values.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < values.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await mapValue(values[index]);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, values.length) }, worker),
  );
  return results;
}
