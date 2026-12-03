import { getLayoutCopy } from "@sovia/layout/i18n/copy";
import { createSiteMetadata } from "@sovia/shared/i18n/metadata";
import { getCurrentSiteLocale } from "@sovia/shared/i18n/server";
import {
  isSiteTrafficEnabled,
  SITE_TRAFFIC_PATH,
} from "@/features/site-traffic/data";
import { VisitorMap } from "@/features/site-traffic/visitor-map";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getCurrentSiteLocale();
  const copy = getLayoutCopy(locale).visitorMap;
  return createSiteMetadata({
    locale,
    path: SITE_TRAFFIC_PATH,
    title: copy.title,
    description: copy.description,
    openGraph: {
      images: [
        {
          url: `/assets/site-traffic/visitor-map-${locale}.png`,
          width: 1200,
          height: 630,
          alt: copy.title,
        },
      ],
    },
    robots: isSiteTrafficEnabled() ? undefined : { index: false, follow: true },
  });
}

export default async function VisitorMapRoute() {
  const locale = await getCurrentSiteLocale();
  return <VisitorMap copy={getLayoutCopy(locale).visitorMap} locale={locale} />;
}
