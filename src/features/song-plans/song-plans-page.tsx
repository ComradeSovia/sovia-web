import { SONG_PLANS_PATH } from "@sovia/shared/constants/routes";
import type { SharedCopy } from "@sovia/shared/i18n/copy";
import type { SiteLocale } from "@sovia/shared/i18n/site-locale";
import { getSiteLocalizedPath } from "@sovia/shared/i18n/site-routing";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  CheckCheck,
  ChevronDown,
  CircleHelp,
  Disc3,
  ListMusic,
  Mail,
  Plus,
  Search,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import songPlansArt from "../../../public/assets/home-cards/song-plans.webp";
import type { listPublicPlans } from "./data";
import {
  PLAN_SORTS,
  PLAN_TABS,
  type PlanSort,
  type PlanTab,
  type PublicPlan,
} from "./model";
import { SongPlanCard } from "./song-plan-card";
import styles from "./song-plans.module.css";
import { VotingProvider } from "./vote-button";

type Copy = SharedCopy["songPlans"];
const tabIcons = { pool: ListMusic, production: Disc3, completed: CheckCheck };

function VoteGuide({ copy }: { copy: Copy }) {
  return (
    <details className={styles.guide}>
      <summary>
        <CircleHelp size={15} aria-hidden="true" />
        {copy.voteGuide}
        <ChevronDown size={14} aria-hidden="true" />
      </summary>
      <p>
        {copy.disclaimer} {copy.voteNote}
      </p>
    </details>
  );
}

export function SongPlansHero({
  copy,
  locale,
}: {
  copy: Copy;
  locale: SiteLocale;
}) {
  const suggest = getSiteLocalizedPath("/contact?kind=song", locale);
  return (
    <header className={styles.hero}>
      <div className={styles.studioArtwork}>
        <Image
          src={songPlansArt}
          placeholder="blur"
          alt=""
          fill
          sizes="(max-width: 700px) 100vw, (max-width: 1300px) 60vw, 780px"
          preload
        />
      </div>
      <div className={styles.heroCopy}>
        <p className={styles.eyebrow}>
          <AudioLines size={20} aria-hidden="true" />
          SOVIA / MUSIC STUDIO
        </p>
        <h1 className={styles.pageTitle}>{copy.title}</h1>
        <p className={styles.heroIntro}>{copy.intro}</p>
        <div className={styles.heroActions}>
          <Link className={styles.suggestButton} href={suggest}>
            <Plus size={18} aria-hidden="true" />
            {copy.suggest}
          </Link>
          <Link
            className={styles.letter}
            href={getSiteLocalizedPath("/contact", locale)}
          >
            <Mail size={16} aria-hidden="true" />
            {copy.letter}
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SongPlansPage({
  data,
  locale,
  copy,
  tab,
  sort,
  q,
  page,
}: {
  data: Awaited<ReturnType<typeof listPublicPlans>>;
  locale: SiteLocale;
  copy: Copy;
  tab: PlanTab;
  sort: PlanSort;
  q: string;
  page: number;
}) {
  const base = getSiteLocalizedPath(SONG_PLANS_PATH, locale);
  const number = new Intl.NumberFormat(locale);
  const href = (next: { tab?: PlanTab; q?: string; page?: number }) =>
    `${base}?${new URLSearchParams({ tab: next.tab ?? tab, sort, q: next.q ?? q, page: String(next.page ?? 1) })}`;
  return (
    <div className={styles.page}>
      <SongPlansHero copy={copy} locale={locale} />
      <div className={styles.listHeader}>
        <nav aria-label={copy.title} className={styles.tabs}>
          {PLAN_TABS.map((value) => {
            const Icon = tabIcons[value];
            return (
              <Link
                key={value}
                href={href({ tab: value })}
                aria-current={tab === value ? "page" : undefined}
                className={styles.tab}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{copy[value]}</span>
                <span className={styles.tabCount}>
                  {number.format(data.counts[value])}
                </span>
              </Link>
            );
          })}
        </nav>
        <VoteGuide copy={copy} />
      </div>
      <form
        method="get"
        action={base}
        className={styles.filters}
        key={JSON.stringify([q, sort])}
      >
        <input type="hidden" name="tab" value={tab} />
        <label className={styles.searchField}>
          <Search size={18} aria-hidden="true" />
          <input
            aria-label={copy.search}
            name="q"
            type="search"
            defaultValue={q}
            maxLength={150}
            placeholder={copy.searchPlaceholder}
          />
        </label>
        <label className={styles.sortField}>
          <select aria-label={copy.sort} name="sort" defaultValue={sort}>
            {PLAN_SORTS.map((value) => (
              <option key={value} value={value}>
                {copy[value]}
              </option>
            ))}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </label>
        <button type="submit">{copy.filter}</button>
      </form>
      <h2 className={q ? styles.searchResults : "sr-only"}>
        {copy[tab]} · {number.format(data.total)}
        {q && (
          <Link href={href({ q: "" })}>
            <X size={14} aria-hidden="true" />
            {copy.clearSearch}
          </Link>
        )}
      </h2>
      <VotingProvider>
        <div className={styles.trackList}>
          {data.items.map((plan, index) => (
            <SongPlanCard
              key={plan.id}
              plan={plan}
              locale={locale}
              copy={copy}
              position={data.offset + index + 1}
            />
          ))}
        </div>
      </VotingProvider>
      {!data.items.length && (
        <div className={styles.emptyState}>
          <ListMusic size={36} strokeWidth={1.5} aria-hidden="true" />
          <p>{copy.empty}</p>
          <Link
            className={styles.textLink}
            href={getSiteLocalizedPath("/contact?kind=song", locale)}
          >
            {copy.suggest}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      )}
      {(page > 1 || data.pageCount > 1) && (
        <nav aria-label={copy.pages} className={styles.pagination}>
          {page > 1 ? (
            <Link className={styles.textLink} href={href({ page: page - 1 })}>
              <ArrowLeft size={16} aria-hidden="true" />
              {copy.previous}
            </Link>
          ) : (
            <span />
          )}
          <span>
            {page} / {data.pageCount}
          </span>
          {page < data.pageCount ? (
            <Link className={styles.textLink} href={href({ page: page + 1 })}>
              {copy.next}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}

export function SongPlanDetail({
  plan,
  locale,
  copy,
}: {
  plan: PublicPlan;
  locale: SiteLocale;
  copy: Copy;
}) {
  const tab =
    plan.status === "COMPLETED"
      ? "completed"
      : plan.status === "IN_PRODUCTION" || plan.status === "PAUSED"
        ? "production"
        : "pool";
  return (
    <div className={`${styles.page} ${styles.detailPage}`}>
      <Link
        className={styles.textLink}
        href={getSiteLocalizedPath(`${SONG_PLANS_PATH}?tab=${tab}`, locale)}
      >
        <ArrowLeft aria-hidden="true" size={16} />
        {copy.back}
      </Link>
      <VotingProvider>
        <SongPlanCard plan={plan} locale={locale} copy={copy} detail />
      </VotingProvider>
      <VoteGuide copy={copy} />
    </div>
  );
}
