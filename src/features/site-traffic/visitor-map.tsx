import type { LayoutCopy } from "@sovia/layout/i18n/copy";
import type { SiteLocale } from "@sovia/shared/i18n/site-locale";
import {
  getSiteTrafficCounts,
  getSiteTrafficRange,
  isSiteTrafficEnabled,
  MIN_PUBLIC_COUNTRY_VIEWS,
  UNKNOWN_COUNTRY,
} from "./data";
// Natural Earth 5.1.2 public-domain Admin 0 countries and tiny country points.
import world from "./world-paths.json";

function mapFill(views: bigint | undefined, peak: bigint) {
  if (!views) return "fill-ink/5";
  if (views * BigInt(4) >= peak * BigInt(3)) return "fill-amber-600";
  if (views * BigInt(2) >= peak) return "fill-amber-500";
  if (views * BigInt(4) >= peak) return "fill-amber-400";
  return "fill-amber-300";
}

export async function VisitorMap({
  locale,
  copy,
}: {
  locale: SiteLocale;
  copy: LayoutCopy["visitorMap"];
}) {
  const { start, end } = getSiteTrafficRange(true);
  const counts = isSiteTrafficEnabled()
    ? await getSiteTrafficCounts(start, end)
    : null;
  const minimum = BigInt(MIN_PUBLIC_COUNTRY_VIEWS);
  const visible = (counts ?? []).filter(
    (row) => row.countryCode !== UNKNOWN_COUNTRY && row.pageViews >= minimum,
  );
  const shown = new Map(visible.map((row) => [row.countryCode, row.pageViews]));
  const other = (counts ?? []).reduce(
    (sum, row) => (shown.has(row.countryCode) ? sum : sum + row.pageViews),
    BigInt(0),
  );
  const peak = visible[0]?.pageViews ?? BigInt(0);
  const regions = new Intl.DisplayNames(locale, { type: "region" });
  const number = new Intl.NumberFormat(locale);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  const lastDay = new Date(end.getTime() - 1);
  const hasPublicCounts = visible.length > 0 || other >= minimum;

  return (
    <article className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold sm:text-4xl">{copy.title}</h1>
        <p className="max-w-3xl leading-relaxed">{copy.description}</p>
        <p className="text-sm text-ink/70">
          {date.formatRange(start, lastDay)} (UTC)
        </p>
      </header>
      {visible.length > 0 && (
        <figure className="space-y-2">
          <svg
            aria-hidden="true"
            className="block h-auto w-full border border-ink/15 bg-ink/5"
            viewBox="0 0 720 310"
          >
            {world.areas.map(({ id, code, path }) => (
              <path
                className={`${mapFill(code ? shown.get(code) : undefined, peak)} stroke-ink/25`}
                d={path}
                fillRule="evenodd"
                key={id}
                strokeWidth={0.45}
              />
            ))}
            {world.points.map(({ code, x, y }) =>
              shown.has(code) ? (
                <circle
                  className={`${mapFill(shown.get(code), peak)} stroke-ink/60`}
                  cx={x}
                  cy={y}
                  key={code}
                  r={2}
                  strokeWidth={0.5}
                />
              ) : null,
            )}
          </svg>
          <figcaption className="flex flex-wrap justify-between gap-2 text-sm text-ink/70">
            {copy.legend}
            <a
              className="underline underline-offset-2"
              href="https://www.naturalearthdata.com/"
            >
              Natural Earth
            </a>
          </figcaption>
        </figure>
      )}
      {hasPublicCounts ? (
        <table className="w-full border-y border-ink/15 text-sm">
          <thead>
            <tr>
              <th className="px-3 py-2 text-start" scope="col">
                {copy.country}
              </th>
              <th className="px-3 py-2 text-end" scope="col">
                {copy.views}
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map(({ countryCode, pageViews }) => (
              <tr className="border-t border-ink/15" key={countryCode}>
                <th className="px-3 py-2 text-start font-normal" scope="row">
                  {regions.of(countryCode)}
                </th>
                <td className="px-3 py-2 text-end tabular-nums">
                  {number.format(pageViews)}
                </td>
              </tr>
            ))}
            {other >= minimum && (
              <tr className="border-t border-ink/15">
                <th className="px-3 py-2 text-start font-normal" scope="row">
                  {copy.other}
                </th>
                <td className="px-3 py-2 text-end tabular-nums">
                  {number.format(other)}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      ) : (
        <p className="border-y border-ink/15 py-4">{copy.empty}</p>
      )}
      <p className="max-w-3xl text-sm leading-relaxed text-ink/75">
        {copy.privacy}
      </p>
    </article>
  );
}
