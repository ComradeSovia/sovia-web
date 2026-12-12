"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";
import styles from "./page-transition.module.css";

export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    bar.removeAttribute("data-pending");
    const start = () => bar.setAttribute("data-pending", "true");
    const finish = () => bar.removeAttribute("data-pending");

    function onClick(event: MouseEvent) {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self")
      )
        return;
      if (
        link.origin === window.location.origin &&
        link.pathname !== window.location.pathname
      )
        start();
    }
    function onHistory() {
      if (window.location.pathname !== pathname) start();
      else finish();
    }
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onHistory);
    window.addEventListener("pageshow", finish);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onHistory);
      window.removeEventListener("pageshow", finish);
    };
  }, [pathname]);

  return (
    <>
      <div ref={barRef} className={styles.progressBar} aria-hidden />
      <div className="min-w-0">{children}</div>
    </>
  );
}
