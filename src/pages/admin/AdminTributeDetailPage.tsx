import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  RotateCcw,
  Save,
  X,
} from "lucide-react";
import { getSupabase } from "../../lib/supabase";
import { useAdminAuth } from "./AdminAuth";
import { formatDateTime } from "../../lib/format";
import { LIMITS } from "../../lib/validation";
import type { Tribute, TributeStatus } from "../../lib/types";

const STATUS_STYLES: Record<TributeStatus, string> = {
  pending: "bg-gold/15 text-gold-deep",
  approved: "bg-[#e6efe6] text-[#2f5d34]",
  rejected: "bg-burgundy/10 text-burgundy",
  archived: "bg-cream-deep text-ink-soft",
};

export default function AdminTributeDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAdminAuth();

  const [tribute, setTribute] = useState<Tribute | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [tributeTitle, setTributeTitle] = useState("");
  const [tributeText, setTributeText] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [included, setIncluded] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { data, error } = await getSupabase()
        .from("tributes")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (error) throw new Error(error.message);
      if (!data) {
        setLoadError("This tribute could not be found.");
        return;
      }

      const row = data as Tribute;
      setTribute(row);
      setFullName(row.full_name);
      setRelationship(row.relationship ?? "");
      setOrganisation(row.organisation ?? "");
      setTributeTitle(row.tribute_title);
      setTributeText(row.tribute_text);
      setInternalNotes(row.internal_notes ?? "");
      setIncluded(row.included_in_programme);

      if (row.photo_path) {
        const { data: signed } = await getSupabase()
          .storage.from("tribute-photos")
          .createSignedUrl(row.photo_path, 60 * 60);
        setPhotoUrl(signed?.signedUrl ?? null);
      } else {
        setPhotoUrl(null);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Unable to load tribute.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function persistFields(fields: Partial<Tribute>): Promise<boolean> {
    setSaving(true);
    setActionError(null);
    try {
      const { error } = await getSupabase()
        .from("tributes")
        .update(fields as Record<string, unknown>)
        .eq("id", id);
      if (error) throw new Error(error.message);
      await load();
      return true;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not save changes.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveEdits() {
    const ok = await persistFields({
      full_name: fullName.trim(),
      relationship: relationship.trim() || null,
      organisation: organisation.trim() || null,
      tribute_title: tributeTitle.trim(),
      tribute_text: tributeText.trim(),
      internal_notes: internalNotes.trim() || null,
      included_in_programme: included,
    });
    if (ok) {
      setSaveMessage("Changes saved. The original submitted text is preserved below.");
      window.setTimeout(() => setSaveMessage(null), 5000);
    }
  }

  async function handleStatus(next: TributeStatus) {
    const ok = await persistFields({ status: next });
    if (ok) {
      setSaveMessage(
        next === "approved"
          ? "Tribute approved."
          : next === "rejected"
            ? "Tribute rejected — it will not appear in the programme."
            : "Tribute archived.",
      );
      window.setTimeout(() => setSaveMessage(null), 4000);
    }
  }

  async function handleRestoreToPending() {
    await persistFields({ status: "pending", included_in_programme: false });
  }

  async function handleToggleIncluded() {
    const next = !included;
    setIncluded(next);
    await persistFields({ included_in_programme: next });
  }

  async function handleReorder(direction: "up" | "down") {
    if (!tribute) return;
    const current = tribute.programme_order;
    if (current === null) return;

    const { data, error } = await getSupabase()
      .from("tributes")
      .select("id, programme_order")
      .eq("status", "approved")
      .order("programme_order", { ascending: true, nullsFirst: false });

    if (error) return;
    const ordered = (data ?? []) as { id: string; programme_order: number | null }[];
    const index = ordered.findIndex((r) => r.id === id);
    const swapWith = direction === "up" ? index - 1 : index + 1;
    if (index < 0 || swapWith < 0 || swapWith >= ordered.length) return;

    const mine = ordered[index];
    const theirs = ordered[swapWith];
    if (mine.programme_order === null || theirs.programme_order === null) return;

    await getSupabase()
      .from("tributes")
      .update({ programme_order: theirs.programme_order })
      .eq("id", mine.id);
    await getSupabase()
      .from("tributes")
      .update({ programme_order: mine.programme_order })
      .eq("id", theirs.id);

    await load();
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 text-ink-soft">
        <Loader2 size={18} className="animate-spin text-gold" aria-hidden />
        Loading tribute…
      </div>
    );
  }

  if (loadError || !tribute) {
    return (
      <div>
        <div className="flex items-start gap-3 rounded-lg border border-burgundy/25 bg-burgundy/5 px-5 py-4 text-sm text-burgundy">
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />
          <p>{loadError ?? "This tribute could not be found."}</p>
        </div>
        <Link to="/admin/tributes" className="btn btn-outline mt-5">
          <ArrowLeft size={15} aria-hidden /> Back to all tributes
        </Link>
      </div>
    );
  }

  const originalChanged = tribute.original_text.trim() !== tribute.tribute_text.trim();

  return (
    <div className="animate-fade-up">
      <Link
        to="/admin/tributes"
        className="inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-burgundy"
      >
        <ArrowLeft size={15} aria-hidden /> All tributes
      </Link>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-3xl text-burgundy-deep sm:text-4xl">
              {tribute.tribute_title || "Untitled tribute"}
            </h1>
            <span className={`badge ${STATUS_STYLES[tribute.status] ?? ""}`}>
              {tribute.status}
            </span>
          </div>
          <p className="mt-2 text-sm text-ink-soft">
            {tribute.full_name}
            {tribute.relationship && ` · ${tribute.relationship}`}
            {tribute.organisation && ` · ${tribute.organisation}`}
          </p>
        </div>

        <div className="text-right text-xs text-ink-faint">
          <p className="font-medium text-ink-soft">{tribute.reference_no}</p>
          <p className="mt-1">Submitted {formatDateTime(tribute.submitted_at)}</p>
          {tribute.reviewed_at && (
            <p className="mt-1">Reviewed {formatDateTime(tribute.reviewed_at)}</p>
          )}
        </div>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Left: editing */}
        <div className="space-y-6">
          <section className="card p-6 sm:p-7">
            <h2 className="font-display text-xl text-burgundy-deep">
              Review and edit
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              Edits here change what is typeset into the programme. The originally
              submitted text is kept unchanged underneath.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <LabelledInput
                id="full_name"
                label="Full name"
                value={fullName}
                onChange={setFullName}
              />
              <LabelledInput
                id="relationship"
                label="Relationship"
                value={relationship}
                onChange={setRelationship}
              />
              <LabelledInput
                id="organisation"
                label="Organisation"
                value={organisation}
                onChange={setOrganisation}
              />
              <LabelledInput
                id="tribute_title"
                label="Tribute title"
                value={tributeTitle}
                onChange={setTributeTitle}
              />
            </div>

            <div className="mt-4">
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="tribute_text" className="text-sm font-medium text-ink">
                  Tribute text
                </label>
                <span className="text-xs text-ink-faint">
                  {tributeText.length.toLocaleString()} /{" "}
                  {LIMITS.tributeText.max.toLocaleString()}
                </span>
              </div>
              <textarea
                id="tribute_text"
                rows={14}
                value={tributeText}
                onChange={(e) => setTributeText(e.target.value)}
                className="field-input mt-2 resize-y"
              />
            </div>

            <div className="mt-4">
              <label htmlFor="internal_notes" className="text-sm font-medium text-ink">
                Internal notes
              </label>
              <p className="mt-0.5 text-xs text-ink-faint">
                Visible to administrators only. Never exported.
              </p>
              <textarea
                id="internal_notes"
                rows={3}
                value={internalNotes}
                maxLength={LIMITS.internalNotes.max}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder="e.g. Confirm spelling of the church name with the contributor."
                className="field-input mt-2 resize-y"
              />
            </div>

            {saveMessage && (
              <p className="mt-4 rounded-lg border border-[#2f5d34]/25 bg-[#e6efe6] px-4 py-3 text-sm text-[#2f5d34]">
                {saveMessage}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void handleSaveEdits()}
                disabled={saving}
                className="btn btn-primary"
              >
                {saving ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden />
                ) : (
                  <Save size={15} aria-hidden />
                )}
                Save changes
              </button>
              {tribute.status !== "pending" && (
                <button
                  type="button"
                  onClick={() => void handleRestoreToPending()}
                  disabled={saving}
                  className="btn btn-ghost"
                >
                  <RotateCcw size={15} aria-hidden /> Return to pending
                </button>
              )}
            </div>
          </section>

          {originalChanged && (
            <section className="card border-gold/40 p-6 sm:p-7">
              <h2 className="font-display text-xl text-burgundy-deep">
                Originally submitted text
              </h2>
              <p className="mt-1 text-sm text-ink-soft">
                Preserved exactly as the contributor sent it on{" "}
                {formatDateTime(tribute.submitted_at)}.
              </p>
              <div className="prose-tribute mt-4 max-h-96 overflow-y-auto rounded-lg border border-cream-deep bg-cream/40 p-5 text-sm text-ink-soft">
                {tribute.original_text.split(/\n\s*\n/).map((block, i) => (
                  <p key={i}>{block}</p>
                ))}
              </div>
            </section>
          )}

          <section className="card p-6 sm:p-7">
            <h2 className="font-display text-xl text-burgundy-deep">
              Photograph submitted
            </h2>
            {photoUrl ? (
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <img
                  src={photoUrl}
                  alt={`Photograph submitted with the tribute by ${tribute.full_name}`}
                  className="h-40 w-40 rounded-lg border border-cream-deep object-cover"
                />
                <a
                  href={photoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline"
                >
                  Open full size
                </a>
              </div>
            ) : (
              <p className="mt-3 text-sm text-ink-soft">
                No photograph was submitted with this tribute.
              </p>
            )}
          </section>
        </div>

        {/* Right: actions */}
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="font-display text-xl text-burgundy-deep">Decision</h2>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => void handleStatus("approved")}
                disabled={saving || tribute.status === "approved"}
                className="btn btn-gold w-full"
              >
                <Check size={15} aria-hidden /> Approve tribute
              </button>
              <button
                type="button"
                onClick={() => void handleStatus("rejected")}
                disabled={saving || tribute.status === "rejected"}
                className="btn btn-outline w-full"
              >
                <X size={15} aria-hidden /> Reject
              </button>
              <button
                type="button"
                onClick={() => void handleStatus("archived")}
                disabled={saving || tribute.status === "archived"}
                className="btn btn-ghost w-full"
              >
                <Archive size={15} aria-hidden /> Archive
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-ink-faint">
              Archiving keeps the record but removes it from active review
              lists. Nothing is deleted.
            </p>
          </section>

          <section className="card p-6">
            <h2 className="font-display text-xl text-burgundy-deep">
              Burial programme
            </h2>

            <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm text-ink-soft">
              <input
                type="checkbox"
                checked={included}
                onChange={() => void handleToggleIncluded()}
                disabled={saving || tribute.status !== "approved"}
                className="mt-0.5 h-4 w-4 accent-[#6d1f2a]"
              />
              <span>
                <span className="font-medium text-ink">Include in programme</span>
                {tribute.status !== "approved" && (
                  <span className="mt-1 block text-xs text-ink-faint">
                    Approve the tribute first.
                  </span>
                )}
              </span>
            </label>

            <div className="mt-5">
              <p className="text-sm font-medium text-ink">Position</p>
              {tribute.programme_order === null ? (
                <p className="mt-1 text-xs text-ink-faint">
                  Not ordered yet. Use{" "}
                  <Link to="/admin/programme" className="text-burgundy underline">
                    Programme export
                  </Link>{" "}
                  to arrange the running order.
                </p>
              ) : (
                <>
                  <p className="mt-1 text-sm text-ink-soft">
                    Currently number {tribute.programme_order} in the programme.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleReorder("up")}
                      disabled={saving}
                      className="btn btn-outline px-3 py-2 text-xs"
                    >
                      <ChevronUp size={14} aria-hidden /> Move up
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleReorder("down")}
                      disabled={saving}
                      className="btn btn-outline px-3 py-2 text-xs"
                    >
                      <ChevronDown size={14} aria-hidden /> Move down
                    </button>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate("/admin/programme")}
              className="btn btn-outline mt-5 w-full"
            >
              Open programme export
            </button>
          </section>

          {actionError && (
            <div className="flex items-start gap-3 rounded-lg border border-burgundy/25 bg-burgundy/5 px-4 py-3 text-sm text-burgundy">
              <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden />
              <p className="break-words">{actionError}</p>
            </div>
          )}

          {user && (
            <p className="text-xs text-ink-faint">
              Signed in as {user.email}. All changes are recorded against your
              account.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function LabelledInput(props: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="text-sm font-medium text-ink">
        {props.label}
      </label>
      <input
        id={props.id}
        type="text"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className="field-input mt-2"
      />
    </div>
  );
}
