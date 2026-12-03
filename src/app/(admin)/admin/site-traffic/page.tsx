import { requireAdminSession } from "@sovia/admin/data/auth";
import type { Metadata } from "next";
import {
  getSiteTrafficCounts,
  getSiteTrafficRange,
  isSiteTrafficEnabled,
  UNKNOWN_COUNTRY,
} from "@/features/site-traffic/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Site Traffic | Admin",
  robots: { index: false, follow: false },
};

const regions = new Intl.DisplayNames("en-US", { type: "region" });
const number = new Intl.NumberFormat("en-US");

export default async function AdminSiteTrafficRoute() {
  await requireAdminSession();
  const { start, end } = getSiteTrafficRange(false);
  const counts = await getSiteTrafficCounts(start, end);
  const total = counts?.reduce((sum, row) => sum + row.pageViews, BigInt(0));
  const knownCountries = counts?.filter(
    (row) => row.countryCode !== UNKNOWN_COUNTRY,
  );

  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Site traffic</h1>
        <p className="text-sm text-muted-foreground">
          Public page requests received by the site over the last seven UTC
          days, including today. Repeated requests from the same visitor are
          counted separately.
        </p>
      </header>
      {!isSiteTrafficEnabled() && (
        <p className="rounded-lg border p-4 text-sm">
          Collection is disabled. Set <code>SOVIA_TRAFFIC_ENABLED=true</code> in
          the deployment environment to start counting.
        </p>
      )}
      {!counts ? (
        <p className="rounded-lg border p-4 text-sm">
          Traffic data is unavailable. Check the database connection and site
          traffic migration.
        </p>
      ) : (
        <>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border p-4">
              <dt className="text-sm text-muted-foreground">Page requests</dt>
              <dd className="text-2xl font-semibold">
                {number.format(total ?? BigInt(0))}
              </dd>
            </div>
            <div className="rounded-lg border p-4">
              <dt className="text-sm text-muted-foreground">
                Known countries or regions
              </dt>
              <dd className="text-2xl font-semibold">
                {knownCountries?.length}
              </dd>
            </div>
          </dl>
          {counts.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-left">
                      Country or region
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Page requests
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {counts.map(({ countryCode, pageViews }) => (
                    <tr className="border-t" key={countryCode}>
                      <th
                        scope="row"
                        className="px-4 py-2 text-left font-normal"
                      >
                        {countryCode === UNKNOWN_COUNTRY
                          ? "Unknown"
                          : regions.of(countryCode)}
                      </th>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {number.format(pageViews)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No page requests have been recorded in this period.
            </p>
          )}
        </>
      )}
    </section>
  );
}
