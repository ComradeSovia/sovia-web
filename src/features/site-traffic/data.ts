import { getPrismaClient } from "@sovia/sound/data/prisma";
import type { NextRequest } from "next/server";

export const SITE_TRAFFIC_PATH = "/visitor-map";
export const UNKNOWN_COUNTRY = "XX";
export const MIN_PUBLIC_COUNTRY_VIEWS = 10;

const DAY_MS = 24 * 60 * 60 * 1000;
const countryNames = new Intl.DisplayNames("en", {
  type: "region",
  fallback: "none",
});
let lastWriteWarning = 0;

export function isSiteTrafficEnabled() {
  return process.env.SOVIA_TRAFFIC_ENABLED === "true";
}

function getCountryCode(request: NextRequest) {
  const header = process.env.SOVIA_TRAFFIC_COUNTRY_HEADER?.trim();
  const code = header ? request.headers.get(header)?.trim().toUpperCase() : "";
  if (!code || !/^[A-Z]{2}$/.test(code) || !countryNames.of(code)) {
    return UNKNOWN_COUNTRY;
  }
  return code;
}

function getUtcDay(now: Date) {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

export function getSiteTrafficRange(completeWeek: boolean, now = new Date()) {
  const today = getUtcDay(now);
  const daysSinceMonday = (today.getUTCDay() + 6) % 7;
  const end = completeWeek
    ? new Date(today.getTime() - daysSinceMonday * DAY_MS)
    : new Date(today.getTime() + DAY_MS);
  const start = new Date(end.getTime() - 7 * DAY_MS);
  return { start, end };
}

export function isSitePageRequest(request: NextRequest) {
  const headers = request.headers;
  const purpose = `${headers.get("sec-purpose") ?? ""} ${headers.get("purpose") ?? ""}`;

  return (
    request.method === "GET" &&
    !/prefetch|prerender/i.test(purpose) &&
    !headers.has("next-router-prefetch") &&
    !headers.has("next-router-segment-prefetch") &&
    (headers.get("sec-fetch-dest") === "document" ||
      headers.get("rsc") === "1" ||
      (headers.get("accept") ?? "").includes("text/html"))
  );
}

export async function recordSitePageRequest(request: NextRequest) {
  try {
    const prisma = getPrismaClient();
    if (!prisma) return;

    const day = getUtcDay(new Date()).toISOString().slice(0, 10);
    const countryCode = getCountryCode(request);
    await prisma.$executeRaw`
      INSERT INTO "site_traffic_daily" ("day", "country_code", "page_views")
      VALUES (${day}::date, ${countryCode}, 1)
      ON CONFLICT ("day", "country_code") DO UPDATE
      SET "page_views" = "site_traffic_daily"."page_views" + 1
    `;
  } catch {
    const now = Date.now();
    if (now - lastWriteWarning >= 60_000) {
      lastWriteWarning = now;
      console.warn(
        "Could not record site traffic. Check the traffic database migration and connection.",
      );
    }
  }
}

export type SiteTrafficRow = { countryCode: string; pageViews: bigint };

export async function getSiteTrafficCounts(start: Date, end: Date) {
  try {
    const prisma = getPrismaClient();
    if (!prisma) return null;

    return await prisma.$queryRaw<SiteTrafficRow[]>`
      SELECT "country_code" AS "countryCode", SUM("page_views")::bigint AS "pageViews"
      FROM "site_traffic_daily"
      WHERE "day" >= ${start.toISOString().slice(0, 10)}::date
        AND "day" < ${end.toISOString().slice(0, 10)}::date
      GROUP BY "country_code"
      ORDER BY "pageViews" DESC, "countryCode"
    `;
  } catch {
    return null;
  }
}
