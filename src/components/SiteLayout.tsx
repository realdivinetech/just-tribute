import { NavLink, Link } from "react-router-dom";
import type { ReactNode } from "react";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur">
        <div className="shell flex flex-wrap items-center justify-between gap-3 py-3.5">
          <Link to="/" className="group flex items-center gap-3">
            <span
              aria-hidden
              className="flex h-9 w-9 items-center justify-center rounded-full border border-sage/40 bg-sage-mist font-display text-base font-semibold text-sage-deep transition group-hover:border-sage"
            >
              A
            </span>
              <span className="leading-tight">
                <span className="block font-display text-[1.05rem] font-semibold tracking-[-0.02em] text-ink">
                  In Loving Memory
                </span>
                <span className="eyebrow block text-[0.58rem] text-sage">
                  Mama Aderonke Lydia Abike Ojo
                </span>
              </span>
          </Link>

          <nav className="flex items-center gap-1 text-sm">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2 font-medium transition ${
                  isActive
                    ? "bg-sage-mist text-sage-deep"
                    : "text-ink-soft hover:bg-sage-mist hover:text-sage-deep"
                }`
              }
            >
              Home
            </NavLink>
            <Link to="/submit" className="btn btn-primary ml-2 py-2">
              Submit a Tribute
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-line bg-paper-soft">
        <div className="shell py-14 text-center">
          <div className="mx-auto max-w-xl">
            <div className="rule mx-auto mb-6 max-w-28" />
            <p className="font-display text-[1.4rem] font-semibold tracking-[-0.02em] text-ink">
              Mama Aderonke Lydia Abike Ojo
            </p>
            <p className="mt-1.5 text-sm text-ink-soft">
              5 October 2026 &nbsp;·&nbsp; Burial ceremony 17–18 December 2026
            </p>
            <p className="mx-auto mt-6 max-w-md text-xs leading-relaxed text-ink-faint">
              This website is a private family tool for collecting tributes for
              the burial programme. Submissions are reviewed by the family
              before use. Please do not share the link outside family,
              friends, church and community members.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
