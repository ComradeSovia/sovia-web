import { getSharedCopy } from "@sovia/shared/i18n/copy";
import { getSharedPageMetadata } from "@sovia/shared/i18n/metadata";
import { getCurrentSiteLocale } from "@sovia/shared/i18n/server";
import { WinterHearth } from "@/features/winter-hearth/winter-hearth";

export async function generateMetadata() {
  const locale = await getCurrentSiteLocale();
  return getSharedPageMetadata(locale, "winterHearth", "/lab/winter-hearth", {
    openGraph: {
      images: [
        {
          url: "/assets/winter-hearth/fireside-share.jpg",
          width: 1200,
          height: 630,
          alt: getSharedCopy(locale).pages.winterHearth.coverAlt,
        },
      ],
    },
  });
}

export default async function WinterHearthPage() {
  const copy = getSharedCopy(await getCurrentSiteLocale());
  return <WinterHearth copy={copy.pages.winterHearth} />;
}
