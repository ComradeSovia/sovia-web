import type { SharedCopy } from "@sovia/shared/i18n/copy";
import type { SiteLocale } from "@sovia/shared/i18n/site-locale";
import { getSiteLocalizedPath } from "@sovia/shared/i18n/site-routing";
import { Box, ClipboardList, Snowflake, Wrench } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export function ToolsPage({
  copy,
  locale,
}: {
  copy: SharedCopy;
  locale: SiteLocale;
}) {
  return (
    <section className="space-y-10">
      <div className="space-y-4">
        <div className="meta flex items-center gap-2">
          <Wrench className="h-4 w-4" aria-hidden="true" />
          {copy.routes.tools}
        </div>
        <h1 className="max-w-4xl text-balance">{copy.pages.tools.title}</h1>
        <p className="max-w-2xl text-lg">{copy.pages.tools.intro}</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <article className="relative isolate flex min-h-72 items-end overflow-hidden border-[3px] border-ink bg-black sm:col-span-2">
          <Image
            src="/assets/winter-hearth/station.webp"
            alt=""
            fill
            sizes="(min-width: 1200px) 1100px, 100vw"
            className="-z-20 object-cover object-[64%_52%]"
          />
          <div className="absolute inset-0 -z-10 bg-linear-to-r from-black/90 via-black/55 to-transparent" />
          <div className="space-y-3 p-6 text-[#fff2da] sm:p-9">
            <span className="text-sm tracking-widest">
              {copy.pages.winterHearth.season}
            </span>
            <h2 className="text-inherit!">{copy.pages.winterHearth.title}</h2>
            <Link
              href={getSiteLocalizedPath("/lab/winter-hearth", locale)}
              className="inline-flex min-h-11 items-center border-b border-amber-200 text-base font-semibold text-inherit"
            >
              {copy.pages.winterHearth.enter}
            </Link>
          </div>
        </article>

        <article className="card flex min-h-64 flex-col justify-between gap-8">
          <div className="space-y-4">
            <div className="flex h-12 w-12 items-center justify-center border-[3px] border-ink bg-yellow text-block shadow-[5px_5px_0_rgb(var(--shadow))]">
              <ClipboardList className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="space-y-3">
              <h2>{copy.routes.test}</h2>
              <p>{copy.pages.tools.testDescription}</p>
            </div>
          </div>
          <Link
            href={getSiteLocalizedPath("/lab/sovia-test", locale)}
            className="btn-primary w-fit"
          >
            {copy.routes.test}
          </Link>
        </article>

        <article className="card flex min-h-64 flex-col justify-between gap-8">
          <div className="space-y-4">
            <div className="flex h-12 w-12 items-center justify-center border-[3px] border-ink bg-yellow text-block shadow-[5px_5px_0_rgb(var(--shadow))]">
              <Snowflake className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="space-y-3">
              <h2>{copy.pages.tools.airConTitle}</h2>
              <p>{copy.pages.tools.airConDescription}</p>
            </div>
          </div>

          <Link
            href={getSiteLocalizedPath("/lab/air-con", locale)}
            className="btn-primary w-fit"
          >
            {copy.routes.airCon}
          </Link>
        </article>

        <article className="card relative flex min-h-64 flex-col justify-between gap-8 overflow-hidden">
          <Image
            src="/assets/characters/sovia_hero.png"
            alt=""
            fill
            sizes="(min-width: 640px) 50vw, 100vw"
            className="pointer-events-none object-contain object-right opacity-20"
          />
          <div className="relative space-y-4">
            <div className="flex h-12 w-12 items-center justify-center border-[3px] border-ink bg-yellow text-block shadow-[5px_5px_0_rgb(var(--shadow))]">
              <Box className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="max-w-sm space-y-3">
              <h2>{copy.pages.modelViewer.title}</h2>
              <p>{copy.pages.modelViewer.description}</p>
            </div>
          </div>

          <Link
            href={getSiteLocalizedPath("/lab/model-viewer", locale)}
            className="btn-primary relative w-fit"
          >
            {copy.pages.modelViewer.open}
          </Link>
        </article>
      </div>
    </section>
  );
}
