import { SONG_PLANS_PATH } from "@sovia/shared/constants/routes";
import type { SharedCopy } from "@sovia/shared/i18n/copy";
import type { SiteLocale } from "@sovia/shared/i18n/site-locale";
import { getSiteLocalizedPath } from "@sovia/shared/i18n/site-routing";
import { U2BThumbnail } from "@sovia/sound/ui/u2b-thumbnail";
import {
  ArrowUpRight,
  ChevronRight,
  Headphones,
  Play,
  SquarePlay,
} from "lucide-react";
import Link from "next/link";
import type { PublicPlan } from "./model";
import styles from "./song-plans.module.css";
import { SimilarityVote, VoteButton } from "./vote-button";

type Copy = SharedCopy["songPlans"];
type Work = PublicPlan["works"][number];

function RecordSleeve({ title }: { title: string }) {
  // Keep the sleeve tied to the song when the list is sorted or filtered.
  let seed = 0;
  for (const char of title) seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
  return (
    <span className={styles.sleeve} data-color={seed % 5} aria-hidden="true">
      <span className={styles.record} />
    </span>
  );
}

function WorkArt({ work }: { work: Work }) {
  return (
    <div className={styles.workArt} aria-hidden="true">
      <Headphones size={18} />
      {work.youtubeId && <U2BThumbnail u2bId={work.youtubeId} alt="" />}
    </div>
  );
}

function RequestSource({
  source,
  copy,
  preview,
}: {
  source: PublicPlan["requestSource"];
  copy: Copy["requestSource"];
  preview: boolean;
}) {
  const { youtube, website, imported, youtubeCommentUrl } = source;
  if (!youtube && !website && !imported) return null;
  return (
    <div className={styles.sources}>
      <span className="sr-only">{copy.label}</span>
      {website && <span>{copy.website}</span>}
      {imported && <span>{copy.imported}</span>}
      {youtube &&
        (youtubeCommentUrl && !preview ? (
          <a href={youtubeCommentUrl} target="_blank" rel="noreferrer">
            <SquarePlay size={15} aria-hidden="true" />
            {copy.youtubeComment}
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        ) : (
          <span>
            <SquarePlay size={15} aria-hidden="true" />
            {youtubeCommentUrl ? copy.youtubeComment : copy.youtube}
          </span>
        ))}
    </div>
  );
}

export function SongPlanCard({
  plan,
  locale,
  copy,
  detail = false,
  preview = false,
  position,
}: {
  plan: PublicPlan;
  locale: SiteLocale;
  copy: Copy;
  detail?: boolean;
  preview?: boolean;
  position?: number;
}) {
  const Heading = detail ? "h1" : "h3";
  const href = getSiteLocalizedPath(
    `${SONG_PLANS_PATH}/${encodeURIComponent(plan.id)}`,
    locale,
  );
  const workHref = (work: Work) =>
    getSiteLocalizedPath(`/sound/${encodeURIComponent(work.path)}`, locale);
  const full =
    !detail && plan.status === "COMPLETED"
      ? plan.works.find((work) => work.match === "FULL")
      : undefined;
  const versions = plan.works.filter((work) => work !== full);
  const date = plan.completedAt
    ? new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(new Date(plan.completedAt))
    : null;
  return (
    <article
      className={`${styles.songCard} ${detail ? styles.detailCard : ""}`}
      data-status={plan.status}
      data-preview={preview || undefined}
    >
      <div className={styles.track}>
        <div className={styles.trackArt} aria-hidden="true">
          {position && (
            <span className={styles.trackNumber}>
              {String(position).padStart(2, "0")}
            </span>
          )}
          {full?.youtubeId ? (
            <WorkArt work={full} />
          ) : (
            <RecordSleeve title={plan.title} />
          )}
        </div>
        <div className={styles.songInfo}>
          <div className={styles.meta}>
            <span className={styles.status}>{copy.status[plan.status]}</span>
            <RequestSource
              source={plan.requestSource}
              copy={copy.requestSource}
              preview={preview}
            />
            {plan.requestCount > 0 && (
              <span>
                {copy.requests} {plan.requestCount}
              </span>
            )}
            {date && (
              <span>
                {copy.completedOn} {date}
              </span>
            )}
          </div>
          <Heading className={detail ? styles.detailTitle : styles.cardTitle}>
            {detail || preview ? (
              plan.title
            ) : (
              <Link href={href}>{plan.title}</Link>
            )}
          </Heading>
          {(plan.artist || plan.origin) && (
            <p className={styles.credits}>
              {plan.artist && (
                <span>
                  {copy.artist} · {plan.artist}
                </span>
              )}
              {plan.origin && (
                <span>
                  {copy.origin} · {plan.origin}
                </span>
              )}
            </p>
          )}
        </div>
        <div className={styles.actions}>
          {full && (
            <Link
              aria-disabled={preview || undefined}
              tabIndex={preview ? -1 : undefined}
              className={styles.listenButton}
              href={workHref(full)}
              title={full.title}
            >
              <Play size={14} fill="currentColor" aria-hidden="true" />
              {copy.works}
            </Link>
          )}
          <VoteButton
            id={plan.id}
            title={plan.title}
            supported={plan.supported}
            supports={plan.supports}
            recent={plan.recent}
            copy={copy}
            preview={preview}
          />
        </div>
        {!detail && (
          <Link
            aria-disabled={preview || undefined}
            tabIndex={preview ? -1 : undefined}
            className={styles.detailsLink}
            href={href}
            aria-label={`${copy.details} · ${plan.title}`}
            title={copy.details}
          >
            <span>{copy.details}</span>
            <ChevronRight aria-hidden="true" size={18} />
          </Link>
        )}
      </div>
      {(detail || (!full && plan.summary)) && (
        <p className={styles.summary}>{plan.summary || copy.summaryMissing}</p>
      )}
      {detail && plan.reference && (
        <a
          className={styles.textLink}
          href={plan.reference}
          target="_blank"
          rel="noreferrer"
        >
          {copy.reference}
          <ArrowUpRight aria-hidden="true" size={15} />
        </a>
      )}
      {versions.length > 0 && (
        <div className={styles.workLinks}>
          {versions.map((work) => (
            <div className={styles.workLinkEntry} key={work.path}>
              <Link
                aria-disabled={preview || undefined}
                tabIndex={preview ? -1 : undefined}
                className={styles.workLink}
                href={workHref(work)}
              >
                <WorkArt work={work} />
                <span>
                  <span className={styles.workLinkMatch}>
                    {copy.match[work.match]} · {copy.works}
                  </span>
                  <span className={styles.workLinkTitle}>
                    {work.title} <ArrowUpRight size={14} aria-hidden="true" />
                  </span>
                </span>
              </Link>
              {work.match !== "FULL" && (
                <SimilarityVote
                  planId={plan.id}
                  contentId={work.contentId}
                  feedback={work.similarity}
                  copy={copy}
                  preview={preview}
                />
              )}
            </div>
          ))}
        </div>
      )}
      {plan.status === "COMPLETED" &&
        !plan.works.some((work) => work.match === "FULL") && (
          <p className={styles.summary}>{copy.workUnavailable}</p>
        )}
    </article>
  );
}
