import type { HomeCardItem } from "@sovia/home/data/home-cards";
import { Routes } from "@sovia/shared";
import type { SiteLocale } from "@sovia/shared/i18n/site-locale";
import { getSiteLocalizedPath } from "@sovia/shared/i18n/site-routing";
import Link from "next/link";
import type { HomeCopy } from "../i18n/copy";
import { CommunityChannels } from "./community-channels";

type HomeCardPageProps = {
  card: HomeCardItem;
  copy: HomeCopy;
  locale: SiteLocale;
  serial: string;
};

export function HomeCardPage({
  card,
  copy,
  locale,
  serial,
}: HomeCardPageProps) {
  return (
    <section className="space-y-10">
      <div className="manifesto grid gap-8 md:grid-cols-[14rem_1fr]">
        <div className="space-y-4">
          <div className="inline-block bg-block px-3 py-2 text-xs font-black uppercase tracking-[0.12em] text-relief">
            {copy.cardPage.eyebrow}
          </div>
          <div
            aria-hidden
            className="text-6xl font-black leading-none text-ink"
          >
            {serial}
          </div>
        </div>
        <div className="space-y-5">
          <div className="meta">{card.subTitle}</div>
          <h1 className="max-w-4xl">{card.title}</h1>
          <p className="max-w-3xl text-lg font-medium">{card.pageIntro}</p>
        </div>
      </div>

      {card.id === "community" ? (
        <CommunityChannels copy={copy.community} locale={locale} />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {card.links.map((link) => {
            const isExternal = link.href.startsWith("http");

            const Destination = isExternal ? "a" : Link;
            return (
              <Destination
                className="card min-h-40"
                href={
                  isExternal
                    ? link.href
                    : getSiteLocalizedPath(link.href, locale)
                }
                key={link.href}
                rel={isExternal ? "noopener noreferrer" : undefined}
                target={isExternal ? "_blank" : undefined}
              >
                <div className="absolute right-0 top-0 h-14 w-20 -skew-x-12 bg-red" />
                <div className="relative z-10 flex h-full flex-col justify-between gap-6">
                  <div>
                    <div className="meta">{copy.cardPage.openChannel}</div>
                    <h2 className="mt-3 text-3xl">{link.label}</h2>
                  </div>
                  <span className="btn-primary w-fit">
                    {isExternal
                      ? copy.cardPage.openLink
                      : copy.cardPage.enterArchive}
                  </span>
                </div>
              </Destination>
            );
          })}
        </div>
      )}

      <Link
        className="btn-outline"
        href={getSiteLocalizedPath(Routes.Center.href, locale)}
      >
        {copy.cardPage.backToCenter}
      </Link>
    </section>
  );
}
