import { getNavItems } from "@sovia/shared/constants/nav";
import type { SharedCopy } from "@sovia/shared/i18n/copy";
import type { SiteLocale } from "@sovia/shared/i18n/site-locale";
import { SoviaLogo } from "@sovia/shared/ui/sovia-logo";
import type { LayoutCopy } from "../i18n/copy";
import { LayoutNav, LayoutNavMobile } from "./layout-nav";
import { SiteLanguageSwitcher } from "./site-language-switcher";
import { ThemeToggle } from "./theme-toggle";

type LayoutHeaderProps = {
  layoutCopy: LayoutCopy;
  locale: SiteLocale;
  sharedCopy: SharedCopy;
};

export function LayoutHeader({
  layoutCopy,
  locale,
  sharedCopy,
}: LayoutHeaderProps) {
  const navItems = getNavItems(sharedCopy, locale);
  const { navigation, brand } = sharedCopy;
  return (
    <header className="site-header">
      <a href="#main-content" className="site-skip">
        {layoutCopy.main.skip}
      </a>
      <div className="site-header-inner">
        <SoviaLogo copy={sharedCopy} locale={locale} />
        <LayoutNav navItems={navItems} label={navigation.mainLabel} />
        <div className="site-header-controls">
          <SiteLanguageSwitcher
            label={layoutCopy.siteLanguage.label}
            locale={locale}
          />
          <ThemeToggle copy={layoutCopy.theme} />
          <LayoutNavMobile
            navItems={navItems}
            navigation={navigation}
            brand={brand}
          />
        </div>
      </div>
    </header>
  );
}
