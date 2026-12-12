"use client";

import { useUnavailableCopy } from "@sovia/shared/i18n/unavailable-context";
import { ContentUnavailable } from "@sovia/shared/ui/content-unavailable";

export default function SiteError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  const copy = useUnavailableCopy();
  if (!copy) throw error;

  return <ContentUnavailable copy={copy} retry={reset} />;
}
