import { PageTransition } from "./page-transition";

export function LayoutMain({ children }: { children: React.ReactNode }) {
  return (
    <main id="main-content" tabIndex={-1} className="site-main">
      <PageTransition>{children}</PageTransition>
    </main>
  );
}
