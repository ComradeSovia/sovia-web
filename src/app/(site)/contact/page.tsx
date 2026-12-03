import { SONG_PLANS_PATH } from "@sovia/shared/constants/routes";
import { getSharedCopy } from "@sovia/shared/i18n/copy";
import { createSiteMetadata } from "@sovia/shared/i18n/metadata";
import { getCurrentSiteLocale } from "@sovia/shared/i18n/server";
import { getSiteLocalizedPath } from "@sovia/shared/i18n/site-routing";
import { ContactPage } from "@/features/contact";
export async function generateMetadata() {
  const locale = await getCurrentSiteLocale();
  const copy = getSharedCopy(locale).contact;
  return createSiteMetadata({
    locale,
    path: "/contact",
    title: copy.title,
    description: copy.intro,
  });
}
export default async function ContactRoute({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const locale = await getCurrentSiteLocale();
  const copy = getSharedCopy(locale);
  const { kind } = await searchParams;
  return (
    <ContactPage
      copy={copy.contact}
      locale={locale}
      plansCopy={copy.songPlans}
      initialKind={kind === "song" ? "song" : "letter"}
      plansHref={getSiteLocalizedPath(SONG_PLANS_PATH, locale)}
      plansLabel={copy.songPlans.title}
    />
  );
}
