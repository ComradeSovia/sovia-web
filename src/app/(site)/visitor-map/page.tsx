import { getLayoutCopy } from "@sovia/layout/i18n/copy";
import { getCurrentSiteLocale } from "@sovia/shared/i18n/server";
import { getSiteMetadataAlternates } from "@sovia/shared/i18n/site-routing";
import {
  isSiteTrafficEnabled,
  SITE_TRAFFIC_PATH,
} from "@/features/site-traffic/data";
import { VisitorMap } from "@/features/site-traffic/visitor-map";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getCurrentSiteLocale();
  const copy = getLayoutCopy(locale).visitorMap;
  return {
    title: copy.title,
    description: copy.description,
    alternates: getSiteMetadataAlternates(SITE_TRAFFIC_PATH, locale),
    robots: isSiteTrafficEnabled() ? undefined : { index: false, follow: true },
  };
}

export default async function VisitorMapRoute() {
  const locale = await getCurrentSiteLocale();
  return <VisitorMap copy={getLayoutCopy(locale).visitorMap} locale={locale} />;
}
