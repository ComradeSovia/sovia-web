import { SONG_PLANS_PATH } from "@sovia/shared/constants/routes";
import type { SharedCopy } from "@sovia/shared/i18n/copy";
import type { SiteLocale } from "@sovia/shared/i18n/site-locale";
import { getSiteLocalizedPath } from "@sovia/shared/i18n/site-routing";
import {
  ArrowUpRight,
  Check,
  Circle,
  Disc3,
  Headphones,
  Pause,
} from "lucide-react";
import Link from "next/link";
import type { PublicPlan } from "./model";
import styles from "./song-plans.module.css";
import { SimilarityVote, VoteButton } from "./vote-button";

type Copy = SharedCopy["songPlans"];
const linkClass =
  "inline-flex min-h-11 items-center gap-2 font-bold underline underline-offset-4 hover:text-relief";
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
  const { youtube, website, imported, youtubeCommentUrl } = plan.requestSource;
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
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <span className={styles.status}>
          {plan.status === "COMPLETED" ? (
            <Check size={14} aria-hidden="true" />
          ) : plan.status === "IN_PRODUCTION" ? (
            <Disc3 size={14} aria-hidden="true" />
          ) : plan.status === "PAUSED" ? (
            <Pause size={14} aria-hidden="true" />
          ) : (
            <Circle size={12} aria-hidden="true" />
          )}
          {copy.status[plan.status]}
        </span>
        {plan.requestCount ? (
          <span className="text-relief">
            {plan.requestCount} {copy.requests}
          </span>
        ) : null}
      </div>
      <div className={styles.songHeading}>
        <span className={styles.musicMark} aria-hidden="true">
          <span className={styles.miniRecord} />
          {position ? (
            <span className={styles.trackNumber}>
              {String(position).padStart(2, "0")}
            </span>
          ) : null}
        </span>
        <div className="min-w-0">
          <Heading
            className={`${detail ? styles.detailTitle : styles.cardTitle} break-words font-black`}
          >
            {detail || preview ? (
              plan.title
            ) : (
              <Link
                className="hover:underline"
                href={getSiteLocalizedPath(
                  `${SONG_PLANS_PATH}/${encodeURIComponent(plan.id)}`,
                  locale,
                )}
              >
                {plan.title}
              </Link>
            )}
          </Heading>
          <p className={styles.artist}>
            {copy.artist}: {plan.artist || copy.unknown}
          </p>
          {plan.origin ? (
            <p className={styles.origin}>
              {copy.origin}: {plan.origin}
            </p>
          ) : null}
        </div>
      </div>
      {youtube || website || imported ? (
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-relief">
          <span>{copy.requestSource.label}</span>
          {website ? <span>{copy.requestSource.website}</span> : null}
          {website && imported ? <span aria-hidden="true">·</span> : null}
          {imported ? <span>{copy.requestSource.imported}</span> : null}
          {(website || imported) && youtube ? (
            <span aria-hidden="true">·</span>
          ) : null}
          {youtube &&
            (youtubeCommentUrl && !preview ? (
              <a
                className="inline-flex min-h-11 items-center gap-1 font-bold underline underline-offset-4"
                href={youtubeCommentUrl}
                target="_blank"
                rel="noreferrer"
              >
                {copy.requestSource.youtubeComment}
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            ) : (
              <span>
                {youtubeCommentUrl
                  ? copy.requestSource.youtubeComment
                  : copy.requestSource.youtube}
              </span>
            ))}
        </p>
      ) : null}
      <p
        className={`${detail ? "" : styles.summary} whitespace-pre-wrap break-words text-sm leading-7 text-relief`}
      >
        {plan.summary || copy.summaryMissing}
      </p>
      {date ? (
        <p className="text-xs font-bold">
          {copy.completedOn}: {date}
        </p>
      ) : null}
      {detail && plan.reference ? (
        <a
          className={linkClass}
          href={plan.reference}
          target="_blank"
          rel="noreferrer"
        >
          {copy.reference}
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </a>
      ) : null}
      {plan.works.length ? (
        <div className={styles.workLinks}>
          <p className={styles.workLinksLabel}>{copy.works}</p>
          {plan.works.map((work) => (
            <div className={styles.workLinkEntry} key={work.path}>
              <div className={styles.workLinkHeader}>
                <span className={styles.workLinkMark} aria-hidden="true">
                  <Headphones size={17} />
                </span>
                <div className="min-w-0">
                  <Link
                    aria-disabled={preview || undefined}
                    tabIndex={preview ? -1 : undefined}
                    className={`${styles.workLinkTitle} ${preview ? "pointer-events-none" : ""}`}
                    href={getSiteLocalizedPath(
                      `/sound/${encodeURIComponent(work.path)}`,
                      locale,
                    )}
                  >
                    {work.title} <ArrowUpRight size={13} aria-hidden="true" />
                  </Link>
                  <p className={styles.workLinkMatch}>
                    {copy.match[work.match]}
                  </p>
                </div>
              </div>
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
      ) : plan.status === "COMPLETED" ? (
        <p className="text-sm text-relief">{copy.workUnavailable}</p>
      ) : null}
      <div className={styles.cardSupport}>
        <VoteButton
          id={plan.id}
          supported={plan.supported}
          supports={plan.supports}
          recent={plan.recent}
          copy={copy}
          preview={preview}
        />
      </div>
      {!detail ? (
        <Link
          aria-disabled={preview || undefined}
          tabIndex={preview ? -1 : undefined}
          className={`${styles.detailsLink} ${preview ? "pointer-events-none" : ""} text-xs`}
          href={getSiteLocalizedPath(
            `${SONG_PLANS_PATH}/${encodeURIComponent(plan.id)}`,
            locale,
          )}
        >
          {copy.details}
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      ) : null}
    </article>
  );
}
