"use client";
import type { SharedCopy } from "@sovia/shared/i18n/copy";
import { Check, Heart, TrendingUp, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { PublicPlan } from "./model";

import styles from "./song-plans.module.css";

const VotingContext = createContext<{
  busy: boolean;
  run: (task: () => Promise<void>) => Promise<void>;
} | null>(null);

export function SimilarityVote({
  planId,
  contentId,
  feedback,
  copy,
  preview,
}: {
  planId: string;
  contentId?: string;
  feedback?: PublicPlan["works"][number]["similarity"];
  copy: SharedCopy["songPlans"];
  preview: boolean;
}) {
  const context = useContext(VotingContext);
  const router = useRouter();
  const [error, setError] = useState("");
  const [pendingVote, setPendingVote] = useState<{
    previous: typeof feedback;
    vote: boolean | null;
  }>();
  const vote =
    pendingVote?.previous === feedback
      ? (pendingVote?.vote ?? null)
      : (feedback?.vote ?? null);
  if (!context) throw new Error("VotingProvider is required");
  if (!feedback && !preview) return null;
  async function submit(choice: boolean) {
    if (!contentId || !context || preview) return;
    await context.run(async () => {
      setError("");
      const similar = vote === choice ? null : choice;
      try {
        const send = async () => {
          const response = await fetch(
            `/api/song-plans/${encodeURIComponent(planId)}/vote`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ contentId, similar }),
            },
          );
          return { ok: response.ok, data: await response.json() };
        };
        let result = await send();
        if (result.data.initialize) result = await send();
        if (!result.ok || result.data.similar !== similar) {
          setError(
            result.data.initialize
              ? copy.cookiesRequired
              : result.data.code === "rateLimited"
                ? copy.rateLimited
                : copy.voteError,
          );
          return;
        }
        setPendingVote({ previous: feedback, vote: similar });
        router.refresh();
      } catch {
        setError(copy.voteError);
      }
    });
  }
  const count = (choice: boolean) =>
    (choice ? (feedback?.yes ?? 0) : (feedback?.no ?? 0)) +
    Number(vote === choice) -
    Number(feedback?.vote === choice);
  return (
    <fieldset
      className={styles.similarityVote}
      disabled={context.busy || preview}
    >
      <legend className={styles.similarityQuestion}>
        {copy.similarity.question}
      </legend>
      <div className={styles.similarityChoices}>
        {[true, false].map((choice) => (
          <button
            key={String(choice)}
            type="button"
            aria-pressed={vote === choice}
            className={styles.similarityChoice}
            onClick={() => void submit(choice)}
          >
            {choice ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <X size={14} aria-hidden="true" />
            )}
            <span>{choice ? copy.similarity.yes : copy.similarity.no}</span>
            <span className={styles.similarityCount}>{count(choice)}</span>
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-xs">
          {error}
        </p>
      )}
    </fieldset>
  );
}
export function VotingProvider({ children }: { children: ReactNode }) {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  async function run(task: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await task();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <VotingContext.Provider value={{ busy, run }}>
      {children}
    </VotingContext.Provider>
  );
}
export function VoteButton({
  id,
  title,
  supported,
  supports,
  recent,
  copy,
  preview = false,
}: {
  id: string;
  title: string;
  supported: boolean;
  supports: number;
  recent: number;
  copy: SharedCopy["songPlans"];
  preview?: boolean;
}) {
  const context = useContext(VotingContext);
  const router = useRouter();
  const [vote, setVote] = useState({ supported, supports, recent });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(
    () => setVote({ supported, supports, recent }),
    [supported, supports, recent],
  );
  if (!context) throw new Error("VotingProvider is required");
  const { busy, run } = context;
  async function support() {
    await run(async () => {
      setSaving(true);
      setError("");
      try {
        const send = () =>
          fetch(`/api/song-plans/${encodeURIComponent(id)}/vote`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ supported: !vote.supported }),
          });
        const decode = async (response: Response) => {
          const value: unknown = await response.json();
          if (!value || typeof value !== "object" || Array.isArray(value))
            throw new Error(copy.voteError);
          return value as Record<string, unknown>;
        };
        let response = await send();
        let result = await decode(response);
        if (result.initialize === true) {
          response = await send();
          result = await decode(response);
        }
        if (result.initialize === true) throw new Error(copy.cookiesRequired);
        if (!response.ok)
          throw new Error(
            result.code === "rateLimited" ? copy.rateLimited : copy.voteError,
          );
        if (
          typeof result.supported !== "boolean" ||
          typeof result.supports !== "number" ||
          typeof result.recent !== "number" ||
          !Number.isInteger(result.supports) ||
          !Number.isInteger(result.recent)
        )
          throw new Error(copy.voteError);
        setVote({
          supported: result.supported,
          supports: result.supports,
          recent: result.recent,
        });
        router.refresh();
      } catch (failure) {
        setError(
          failure instanceof Error &&
            [copy.cookiesRequired, copy.rateLimited].includes(failure.message)
            ? failure.message
            : copy.voteError,
        );
      } finally {
        setSaving(false);
      }
    });
  }
  const action = saving
    ? copy.saving
    : vote.supported
      ? copy.supportedAction
      : copy.supportAction;
  return (
    <div className={styles.support}>
      <button
        type="button"
        aria-pressed={vote.supported}
        aria-label={`${action} · ${title}`}
        disabled={busy || preview}
        onClick={support}
        className={styles.voteButton}
      >
        <Heart
          aria-hidden="true"
          className={`size-4 ${vote.supported ? "fill-current" : ""}`}
        />
        <span>{action}</span>
        <span className={styles.supportCount}>{vote.supports}</span>
      </button>
      <p className="sr-only" aria-live="polite">
        {copy.supports} {vote.supports} · {copy.recentSupports} {vote.recent}
      </p>
      {vote.recent > 0 && (
        <span className={styles.recent} aria-hidden="true">
          <TrendingUp size={13} />
          {copy.recentSupports} +{vote.recent}
        </span>
      )}
      {error ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
