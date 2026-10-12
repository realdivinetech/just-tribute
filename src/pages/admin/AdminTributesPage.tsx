import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Image, Search } from "lucide-react";
import { getSupabase } from "../../lib/supabase";
import { formatDateTime, truncate } from "../../lib/format";
import type { Tribute, TributeStatus } from "../../lib/types";
import { AlertBox, LoadingRow, PageHeader, StatusBadge } from "./AdminUi";

type Tab = TributeStatus | "all" | "in-programme";

const STATUS_TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "in-programme", label: "In programme" },
  { value: "rejected", label: "Rejected" },
  { value: "archived", label: "Archived" },
];

export default function AdminTributesPage() {
  const [tributes, setTributes] = useState<Tribute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: qError } = await getSupabase()
        .from("tributes")
        .select("*")
        .order("programme_order", { ascending: true, nullsFirst: false })
        .order("submitted_at", { ascending: false });

      if (qError) throw new Error(qError.message);
      setTributes((data ?? []) as Tribute[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load tributes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tributes.filter((t) => {
      if (tab === "in-programme" && !t.included_in_programme) return false;
      if (tab !== "all" && tab !== "in-programme" && t.status !== tab) {
        return false;
      }
      if (!needle) return true;
      return [
        t.full_name,
        t.tribute_title,
        t.organisation ?? "",
        t.relationship ?? "",
        t.reference_no,
        t.tribute_text,
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [tributes, query, tab]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {
      all: tributes.length,
      pending: 0,
      approved: 0,
      rejected: 0,
      archived: 0,
      "in-programme": 0,
    };
    for (const t of tributes) {
      c[t.status] = (c[t.status] ?? 0) + 1;
      if (t.included_in_programme) c["in-programme"] += 1;
    }
    return c;
  }, [tributes]);

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="All submissions"
        title="Tributes"
        actions={
          <p className="text-sm text-ink-soft">
            <span className="font-semibold text-ink-strong">
              {tributes.length}
            </span>{" "}
            total ·{" "}
            <span className="font-semibold text-warn">
              {counts.pending}
            </span>{" "}
            awaiting review
          </p>
        }
      />

      {!loading && !error && tributes.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="stat-tile">
            <span className="stat-value">{counts.all}</span>
            <span className="stat-label">Total tributes</span>
          </div>
          <div className="stat-tile">
            <span className="stat-value text-warn">{counts.pending}</span>
            <span className="stat-label">Awaiting review</span>
          </div>
          <div className="stat-tile">
            <span className="stat-value text-ok">{counts.approved}</span>
            <span className="stat-label">Approved</span>
          </div>
          <div className="stat-tile">
            <span className="stat-value text-accent">
              {counts["in-programme"]}
            </span>
            <span className="stat-label">In programme</span>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-64 flex-1">
          <Search
            size={15}
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, title, organisation or reference…"
            className="admin-input !mt-0 pl-9"
            aria-label="Search tributes"
          />
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Filter tributes by status"
        className="mt-4 flex flex-wrap gap-1.5"
      >
        {STATUS_TABS.map((t) => (
          <button
            key={t.value}
            role="tab"
            type="button"
            aria-selected={tab === t.value}
            onClick={() => setTab(t.value)}
            className="tab-pill"
          >
            {t.label}
            <span className="tab-count">{counts[t.value] ?? 0}</span>
          </button>
        ))}
      </div>

      {loading && <LoadingRow label="Loading tributes…" />}

      {error && !loading && (
        <AlertBox tone="error" className="mt-8">
          <p className="font-medium">Could not load tributes</p>
          <p className="mt-1 break-words">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="admin-btn admin-btn-outline admin-btn-sm mt-3"
          >
            Try again
          </button>
        </AlertBox>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="mt-8 rounded-xl border border-dashed border-line-strong bg-panel px-6 py-14 text-center">
          <p className="text-lg font-semibold text-ink-strong">
            {query || tab !== "all"
              ? "No tributes match this view"
              : "No tributes submitted yet"}
          </p>
          <p className="mt-2 text-sm text-ink-soft">
            {query || tab !== "all"
              ? "Try a different search term or status filter."
              : "When family and friends submit a tribute, it will appear here for review."}
          </p>
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <ul className="mt-5 space-y-2.5">
          {filtered.map((t) => (
            <li key={t.id}>
              <Link
                to={`/admin/tributes/${t.id}`}
                className="row-card group grid gap-3 sm:grid-cols-[auto_1fr_auto] sm:items-start"
              >
                <div className="flex items-center gap-2 sm:block">
                  {t.photo_path ? (
                    <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent-mist text-accent">
                      <Image size={17} aria-hidden />
                    </span>
                  ) : (
                    <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-canvas text-ink-faint">
                      <span className="text-base font-semibold">
                        {t.full_name.trim().charAt(0).toUpperCase()}
                      </span>
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[0.9375rem] font-semibold text-ink-strong">
                      {t.tribute_title}
                    </h2>
                    <StatusBadge status={t.status} />
                    {t.included_in_programme && (
                      <span className="inline-flex items-center rounded-full bg-accent-mist px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide text-accent">
                        In programme
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-sm text-ink-soft">
                    {t.full_name}
                    {t.relationship && ` · ${t.relationship}`}
                    {t.organisation && ` · ${t.organisation}`}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-[0.8125rem] leading-relaxed text-ink-faint">
                    {truncate(t.tribute_text, 150)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
                  <div className="text-right text-xs text-ink-faint">
                    <p className="font-medium tabular-nums text-ink-soft">
                      {t.reference_no}
                    </p>
                    <p className="mt-0.5">{formatDateTime(t.submitted_at)}</p>
                    {t.programme_order !== null && (
                      <p className="mt-0.5 text-accent">
                        Order #{t.programme_order}
                      </p>
                    )}
                  </div>
                  <ChevronRight
                    size={16}
                    aria-hidden
                    className="shrink-0 text-ink-faint transition group-hover:text-accent sm:hidden"
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
