"use client";

import type { SiteLocale } from "@sovia/shared/i18n/site-locale";
import { Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  memo,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { SoundCopy } from "../i18n/copy";
import { filterMusic } from "../lib/filter-music";
import type { MusicWork } from "../model/music";
import { SoundCard } from "./sound-card";

const PAGE_SIZE = 50;
const DEBOUNCE_DELAY = 300; // ms
const ResultCard = memo(SoundCard);

function parsePage(value: string | null) {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

export function SoundClient({
  copy,
  locale,
  musicWorks,
}: {
  copy: SoundCopy;
  locale: SiteLocale;
  musicWorks: MusicWork[];
}) {
  const searchParams = useSearchParams();

  const urlQuery = searchParams.get("q") ?? "";
  const urlPage = parsePage(searchParams.get("page"));

  const [inputValue, setInputValue] = useState(urlQuery);
  const [isComposing, setIsComposing] = useState(false);
  const [requestedPage, setPage] = useState(urlPage);
  const query = useDeferredValue(inputValue);
  const searchChangedByUser = useRef(false);

  // Keep local search state in sync with browser back/forward navigation.
  useEffect(() => {
    searchChangedByUser.current = false;
    setInputValue(urlQuery);
    setPage(urlPage);
  }, [urlPage, urlQuery]);

  useEffect(() => {
    function syncFromBrowserHistory() {
      const params = new URLSearchParams(window.location.search);
      searchChangedByUser.current = false;
      setInputValue(params.get("q") ?? "");
      setPage(parsePage(params.get("page")));
    }

    window.addEventListener("popstate", syncFromBrowserHistory);
    return () => window.removeEventListener("popstate", syncFromBrowserHistory);
  }, []);

  const filtered = useMemo(() => {
    const matchedWorks = filterMusic(musicWorks, query);
    return query.trim() ? matchedWorks : [...matchedWorks].reverse();
  }, [query, musicWorks]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Update the address bar without a Next.js navigation, so IME composition
  // and the controlled input stay mounted while search results update locally.
  useEffect(() => {
    if (!searchChangedByUser.current || isComposing) {
      return;
    }

    const timer = setTimeout(() => {
      searchChangedByUser.current = false;
      const params = new URLSearchParams(window.location.search);

      if (inputValue) {
        params.set("q", inputValue);
        params.set("page", "1");
      } else {
        params.delete("q");
        params.set("page", "1");
      }

      const nextSearch = params.toString();

      if (nextSearch !== window.location.search.slice(1)) {
        const nextUrl = `${window.location.pathname}${
          nextSearch ? `?${nextSearch}` : ""
        }${window.location.hash}`;
        window.history.pushState(null, "", nextUrl);
      }
    }, DEBOUNCE_DELAY);

    return () => clearTimeout(timer);
  }, [inputValue, isComposing]);

  function getPageHref(nextPage: number) {
    const params = new URLSearchParams(searchParams.toString());
    const safePage = Math.min(Math.max(1, nextPage), totalPages);

    if (inputValue) {
      params.set("q", inputValue);
    } else {
      params.delete("q");
    }

    if (safePage <= 1) {
      params.delete("page");
    } else {
      params.set("page", String(safePage));
    }

    const nextSearch = params.toString();
    return nextSearch ? `?${nextSearch}` : "?";
  }

  return (
    <section className="space-y-6 sm:space-y-8">
      <header className="grid items-center gap-5 py-2 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,44%)]">
        <h1 className="text-[clamp(2rem,3.6vw,3.25rem)] leading-[1.1] tracking-[-0.035em] [overflow-wrap:anywhere]">
          {copy.page.title}
        </h1>

        <label className="flex items-center gap-3 border-b border-[var(--design-rule)] py-3 focus-within:border-[var(--design-accent)]">
          <Search aria-hidden="true" size={20} className="shrink-0" />
          <input
            type="search"
            aria-label={copy.search.placeholder}
            className="min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-[var(--design-muted)] focus:outline-none"
            placeholder={copy.search.placeholder}
            value={inputValue}
            onCompositionEnd={() => setIsComposing(false)}
            onCompositionStart={() => setIsComposing(true)}
            onChange={(e) => {
              searchChangedByUser.current = true;
              setInputValue(e.target.value);
              setPage(1);
            }}
          />
        </label>
      </header>

      <div
        aria-busy={query !== inputValue}
        className="grid gap-5 md:grid-cols-2 lg:gap-6"
      >
        {pageItems.map((work, index) => (
          <ResultCard
            copy={copy}
            eager={index === 0}
            key={work.path}
            locale={locale}
            work={work}
          />
        ))}
        {!pageItems.length && (
          <output className="col-span-full py-10 text-center text-[var(--design-muted)]">
            {copy.search.empty}
          </output>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-4">
          {page <= 1 ? (
            <span aria-disabled="true" className="btn-outline opacity-50">
              {copy.pagination.previous}
            </span>
          ) : (
            <Link className="btn-outline" href={getPageHref(page - 1)}>
              {copy.pagination.previous}
            </Link>
          )}

          <div className="meta">
            {page} / {totalPages}
          </div>

          {page >= totalPages ? (
            <span aria-disabled="true" className="btn-outline opacity-50">
              {copy.pagination.next}
            </span>
          ) : (
            <Link className="btn-outline" href={getPageHref(page + 1)}>
              {copy.pagination.next}
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
