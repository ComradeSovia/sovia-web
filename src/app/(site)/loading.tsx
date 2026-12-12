import { getSharedCopy } from "@sovia/shared/i18n/copy";
import { getCurrentSiteLocale } from "@sovia/shared/i18n/server";

export default async function Loading() {
  const locale = await getCurrentSiteLocale();
  return (
    <output className="site-loading">
      <span aria-hidden>
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
      {getSharedCopy(locale).loading}
    </output>
  );
}
