import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Loader2, Search } from "lucide-react";
import { getSupabase } from "../../lib/supabase";
import { formatDateTime, truncate } from "../../lib/format";
import type { Tribute, TributeStatus } from "../../lib/types";

const STATUS_TABS: { value: TributeStatus | "all" | "in-programme"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "in-programme", label: "In programme" },
  { value: "rejected", label: "Rejected" },
  { value: "archived", label: "Archived" },
];

const STATUS_STYLES: Record<TributeStatus, string> = {
  pending: "bg-gold/15 text-gold-deep",
  approved: "bg-[#e6efe6] text-[#2f5d34]",
  rejected: "bg-burgundy/10 text-burgundy",
  archived: "bg-cream-deep text-ink-soft",
};

export default function AdminTributesPage() {
  const [tributes, setTributes] = useState<Tribute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<TributeStatus | "all" | "in-programme">("all");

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
      if (
        tab !== "all" &&
        tab !== "in-programme" &&
        t.status !== tab
      ) {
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">All submissions</p>
          <h1 className="mt-2 font-display text-3xl text-burgundy-deep sm:text-4xl">
            Tributes
          </h1>
        </div>
        <p className="text-sm text-ink-soft">
          {tributes.length} total · {counts.pending} awaiting review
        </p>
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <div className="relative min-w-64 flex-1">
          <Search
            size={16}
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, title, organisation or reference…"
            className="field-input pl-9"
            aria-label="Search tributes"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1 border-b border-cream-deep">
        {STATUS_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTab(t.value)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition ${
              tab === t.value
                ? "border-burgundy text-burgundy"
                : "border-transparent text-ink-soft hover:text-burgundy"
            }`}
          >
            {t.label}
            <span className="ml-1.5 text-xs text-ink-faint">
              {counts[t.value] ?? 0}
            </span>
          </button>
        ))}
      </div>

      {loading && (
        <div className="mt-10 flex items-center gap-3 text-ink-soft">
          <Loader2 size={18} className="animate-spin text-gold" aria-hidden />
          Loading tributes…
        </div>
      )}

      {error && !loading && (
        <div className="mt-8 flex items-start gap-3 rounded-lg border border-burgundy/25 bg-burgundy/5 px-5 py-4 text-sm text-burgundy">
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />
          <div>
            <p className="font-medium">Could not load tributes</p>
            <p className="mt-1 break-words">{error}</p>
            <button type="button" onClick={() => void load()} className="btn btn-outline mt-3 px-3 py-1.5 text-xs">
              Try again
            </button>
          </div>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="mt-10 rounded-lg border border-dashed border-cream-deep bg-cream/40 px-6 py-12 text-center">
          <p className="font-display text-xl text-burgundy-deep">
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
        <ul className="mt-6 space-y-3">
          {filtered.map((t) => (
            <li key={t.id}>
              <Link
                to={`/admin/tributes/${t.id}`}
                className="card block p-5 transition hover:border-gold/50 hover:shadow-[0_10px_30px_-20px_rgba(75,18,27,0.4)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl text-burgundy-deep">
                        {t.tribute_title}
                      </h2>
                      <span
                        className={`badge ${STATUS_STYLES[t.status] ?? ""}`}
                      >
                        {t.status}
                      </span>
                      {t.included_in_programme && (
                        <span className="badge bg-cream-deep text-burgundy">
                          In programme
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-ink-soft">
                      {t.full_name}
                      {t.relationship && ` · ${t.relationship}`}
                      {t.organisation && ` · ${t.organisation}`}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-ink-faint">
                      {truncate(t.tribute_text, 150)}
                    </p>
                  </div>

                  <div className="shrink-0 text-right text-xs text-ink-faint">
                    <p className="font-medium text-ink-soft">{t.reference_no}</p>
                    <p className="mt-1">{formatDateTime(t.submitted_at)}</p>
                    {t.programme_order !== null && (
                      <p className="mt-1 text-gold-deep">
                        Order #{t.programme_order}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
