"use client";

import { getYouTubeThumbnailApiUrl } from "@sovia/youtube-api/lib/thumbnail-url";
import Image from "next/image";
import { useState } from "react";

interface Props {
  u2bId: string;
  alt: string;
  blurDataURL?: string | null;
  unavailableLabel?: string;
  eager?: boolean;
}

export function U2BThumbnail({
  u2bId,
  alt,
  blurDataURL,
  unavailableLabel = alt,
  eager = false,
}: Props) {
  const [unavailable, setUnavailable] = useState<string>();

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-[rgb(var(--ink)/0.07)]">
      {unavailable === u2bId ? (
        <div className="absolute inset-0 grid place-items-center px-4 text-center text-sm text-[var(--design-muted)]">
          {unavailableLabel}
        </div>
      ) : (
        <Image
          key={u2bId}
          alt={alt}
          className="object-cover"
          fill
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          placeholder={blurDataURL ? "blur" : "empty"}
          blurDataURL={blurDataURL ?? undefined}
          onError={() => setUnavailable(u2bId)}
          src={getYouTubeThumbnailApiUrl(u2bId)}
          unoptimized
        />
      )}
    </div>
  );
}
