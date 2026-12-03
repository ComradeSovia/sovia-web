CREATE TABLE "site_traffic_daily" (
    "day" DATE NOT NULL,
    "country_code" VARCHAR(2) NOT NULL,
    "page_views" BIGINT NOT NULL DEFAULT 0,

    CONSTRAINT "site_traffic_daily_pkey" PRIMARY KEY ("day", "country_code")
);
