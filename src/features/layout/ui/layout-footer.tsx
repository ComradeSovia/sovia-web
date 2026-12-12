import { getRoutes } from "@sovia/shared/constants/routes";
import type { SharedCopy } from "@sovia/shared/i18n/copy";
import type { SiteLocale } from "@sovia/shared/i18n/site-locale";
import { getSiteLocalizedPath } from "@sovia/shared/i18n/site-routing";
import type { RouteItem } from "@sovia/shared/model/nav";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import {
  isSiteTrafficEnabled,
  SITE_TRAFFIC_PATH,
} from "@/features/site-traffic/data";
import { getLayoutCopy } from "../i18n/copy";
import { AnalyticsSettingsButton } from "./analytics-consent";

function FooterLink({ href, label }: RouteItem) {
  if (!href.startsWith("http")) {
    return (
      <Link href={href} prefetch={false}>
        {label}
      </Link>
    );
  }
  return (
    <a href={href} rel="noreferrer" target="_blank">
      {label} <ArrowUpRight aria-hidden size={13} />
    </a>
  );
}

export function LayoutFooter({
  locale,
  sharedCopy,
}: {
  locale: SiteLocale;
  sharedCopy: SharedCopy;
}) {
  const routes = getRoutes(sharedCopy, locale);
  const { footer, visitorMap, analyticsConsent } = getLayoutCopy(locale);
  const archiveLinks = [
    routes.Center,
    routes.Sound,
    routes.SongPlans,
    routes.Characters,
    routes.WorldOrigin,
    routes.Gallery,
    routes.Test,
    routes.Tools,
  ];
  const projectLinks = [
    routes.About,
    routes.Creator,
    routes.OpenCulture,
    routes.Usage,
    routes.Notice,
    routes.Contact,
  ];
  const channelLinks = [
    routes.Youtube,
    routes.Discord,
    routes.X,
    routes.VK,
    routes.Bilibili,
    routes.Spotify,
  ];

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <Link href={routes.Center.href} className="footer-wordmark">
            SOVIA
          </Link>
          <p>{sharedCopy.brand.subtitle}</p>
        </div>
        <nav className="site-footer-group" aria-label={footer.archiveLabel}>
          <h2>{footer.archiveLabel}</h2>
          <div>
            {archiveLinks.map((link) => (
              <FooterLink key={link.href} {...link} />
            ))}
          </div>
        </nav>
        <nav
          className="site-footer-group"
          aria-label={sharedCopy.navigation.about}
        >
          <h2>{sharedCopy.navigation.about}</h2>
          <div>
            {projectLinks.map((link) => (
              <FooterLink key={link.href} {...link} />
            ))}
          </div>
        </nav>
        <nav className="site-footer-group" aria-label={footer.channelsLabel}>
          <h2>{footer.channelsLabel}</h2>
          <div>
            {channelLinks.map((link) => (
              <FooterLink key={link.href} {...link} />
            ))}
          </div>
        </nav>
        <div className="site-footer-bottom">
          <span>© 2026 {sharedCopy.site.name}</span>
          {isSiteTrafficEnabled() && (
            <FooterLink
              href={getSiteLocalizedPath(SITE_TRAFFIC_PATH, locale)}
              label={visitorMap.title}
            />
          )}
          <AnalyticsSettingsButton label={analyticsConsent.settings} />
        </div>
      </div>
    </footer>
  );
}
