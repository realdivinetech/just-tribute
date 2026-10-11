import { NavLink, Link } from "react-router-dom";
import type { ReactNode } from "react";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <header className="border-b border-cream-deep bg-cream/70 backdrop-blur">
        <div className="shell flex flex-wrap items-center justify-between gap-3 py-4">
          <Link to="/" className="group flex items-center gap-3">
            <span
              aria-hidden
              className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/50 bg-ivory font-display text-lg font-semibold text-burgundy transition group-hover:border-gold"
            >
              A
            </span>
            <span className="leading-tight">
              <span className="block font-display text-lg font-semibold text-burgundy-deep">
                In Loving Memory
              </span>
              <span className="eyebrow block text-[0.6rem]">
                Mama Aderonke Lydia Abike Ojo
              </span>
            </span>
          </Link>

          <nav className="flex items-center gap-1 text-sm">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `rounded-md px-3 py-2 font-medium transition ${
                  isActive
                    ? "bg-ivory text-burgundy"
                    : "text-ink-soft hover:bg-ivory hover:text-burgundy"
                }`
              }
            >
              Home
            </NavLink>
            <Link to="/submit" className="btn btn-primary ml-2">
              Submit a Tribute
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-16 border-t border-cream-deep bg-cream/50">
        <div className="shell py-10 text-center">
          <div className="mx-auto max-w-xl">
            <div className="rule-gold mx-auto mb-5 max-w-32" />
            <p className="font-display text-xl text-burgundy-deep">
              Mama Aderonke Lydia Abike Ojo
            </p>
            <p className="mt-1 text-sm text-ink-soft">
              5 October 2026 &nbsp;·&nbsp; Burial ceremony 17–18 December 2026
            </p>
            <p className="mt-4 text-xs leading-relaxed text-ink-faint">
              This website is a private family tool for collecting tributes for
              the burial programme. Submissions are reviewed by the family before
              use. Please do not share the link outside family, friends, church
              and community members.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
