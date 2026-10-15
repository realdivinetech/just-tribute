import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Archive,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  RotateCcw,
  Save,
  X,
} from "lucide-react";
import { getSupabase } from "../../lib/supabase";
import { useAdminAuth } from "./AdminAuth";
import { formatDateTime } from "../../lib/format";
import { LIMITS } from "../../lib/validation";
import type { Tribute, TributeStatus } from "../../lib/types";
import { AlertBox, Field, LoadingRow, StatusBadge, TextInput } from "./AdminUi";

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
    });
    if (ok) {
      setSaveMessage("Changes saved. The original submitted text is preserved below.");
      window.setTimeout(() => setSaveMessage(null), 5000);
    }
  }

  async function handleStatus(next: TributeStatus) {
    const ok = await persistFields({
      status: next,
      included_in_programme: next === "approved",
    });
    if (ok) {
      setSaveMessage(
        next === "approved"
          ? "Tribute approved and added to the programme."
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

  if (loading) return <LoadingRow label="Loading tribute…" />;

  if (loadError || !tribute) {
    return (
      <div>
        <AlertBox tone="error">
          <p>{loadError ?? "This tribute could not be found."}</p>
        </AlertBox>
        <Link to="/admin/tributes" className="admin-btn admin-btn-outline mt-5">
          <ArrowLeft size={15} aria-hidden /> Back to all tributes
        </Link>
      </div>
    );
  }

  const originalChanged =
    tribute.original_text.trim() !== tribute.tribute_text.trim();

  return (
    <div className="animate-fade-up">
      <Link
        to="/admin/tributes"
        className="inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-ink-strong"
      >
        <ArrowLeft size={15} aria-hidden /> All tributes
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-ink-strong">
              {tribute.tribute_title || "Untitled tribute"}
            </h1>
            <StatusBadge status={tribute.status} />
          </div>
          <p className="mt-1.5 text-sm text-ink-soft">
            {tribute.full_name}
            {tribute.relationship && ` · ${tribute.relationship}`}
            {tribute.organisation && ` · ${tribute.organisation}`}
          </p>
        </div>

        <div className="text-right text-xs text-ink-faint">
          <p className="font-medium tabular-nums text-ink-soft">
            {tribute.reference_no}
          </p>
          <p className="mt-1">Submitted {formatDateTime(tribute.submitted_at)}</p>
          {tribute.reviewed_at && (
            <p className="mt-1">Reviewed {formatDateTime(tribute.reviewed_at)}</p>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Review and edit</h2>
            </div>
            <div className="panel-body space-y-4">
              <p className="text-sm leading-relaxed text-ink-soft">
                Edits here change what is typeset into the programme. The
                originally submitted text is kept unchanged underneath.
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput id="full_name" label="Full name" value={fullName} onChange={setFullName} />
                <TextInput id="relationship" label="Relationship" value={relationship} onChange={setRelationship} />
                <TextInput id="organisation" label="Organisation" value={organisation} onChange={setOrganisation} />
                <TextInput id="tribute_title" label="Tribute title" value={tributeTitle} onChange={setTributeTitle} />
              </div>

              <Field
                id="tribute_text"
                label="Tribute text"
                hint={`${tributeText.length.toLocaleString()} / ${LIMITS.tributeText.max.toLocaleString()} characters`}
              >
                <textarea
                  id="tribute_text"
                  rows={14}
                  value={tributeText}
                  onChange={(e) => setTributeText(e.target.value)}
                  className="admin-input"
                />
              </Field>

              <Field
                id="internal_notes"
                label="Internal notes"
                hint="Visible to administrators only. Never exported."
              >
                <textarea
                  id="internal_notes"
                  rows={3}
                  value={internalNotes}
                  maxLength={LIMITS.internalNotes.max}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder="e.g. Confirm spelling of the church name with the contributor."
                  className="admin-input"
                />
              </Field>

              {saveMessage && <AlertBox tone="ok">{saveMessage}</AlertBox>}

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => void handleSaveEdits()}
                  disabled={saving}
                  className="admin-btn admin-btn-primary"
                >
                  <Save size={15} aria-hidden /> Save changes
                </button>
                {tribute.status !== "pending" && (
                  <button
                    type="button"
                    onClick={() => void handleRestoreToPending()}
                    disabled={saving}
                    className="admin-btn admin-btn-ghost"
                  >
                    <RotateCcw size={15} aria-hidden /> Return to pending
                  </button>
                )}
              </div>
            </div>
          </section>

          {originalChanged && (
            <section className="panel">
              <div className="panel-head">
                <h2 className="panel-title">Originally submitted text</h2>
              </div>
              <div className="panel-body">
                <p className="text-sm leading-relaxed text-ink-soft">
                  Preserved exactly as the contributor sent it on{" "}
                  {formatDateTime(tribute.submitted_at)}.
                </p>
                <div className="prose-tribute mt-4 max-h-96 overflow-y-auto rounded-lg border border-line bg-canvas p-5 text-sm text-ink-soft">
                  {tribute.original_text.split(/\n\s*\n/).map((block, i) => (
                    <p key={i}>{block}</p>
                  ))}
                </div>
              </div>
            </section>
          )}

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Photograph submitted</h2>
            </div>
            <div className="panel-body">
              {photoUrl ? (
                <div className="flex flex-wrap items-center gap-4">
                  <img
                    src={photoUrl}
                    alt={`Photograph submitted with the tribute by ${tribute.full_name}`}
                    className="h-40 w-40 rounded-lg border border-line object-cover"
                  />
                  <a
                    href={photoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="admin-btn admin-btn-outline"
                  >
                    <ExternalLink size={15} aria-hidden /> Open full size
                  </a>
                </div>
              ) : (
                <p className="text-sm text-ink-soft">
                  No photograph was submitted with this tribute.
                </p>
              )}
            </div>
          </section>
        </div>

        <div className="space-y-5">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Decision</h2>
            </div>
            <div className="panel-body space-y-2">
              <button
                type="button"
                onClick={() => void handleStatus("approved")}
                disabled={saving || tribute.status === "approved"}
                className="admin-btn admin-btn-primary w-full"
              >
                <Check size={15} aria-hidden /> Approve tribute
              </button>
              <button
                type="button"
                onClick={() => void handleStatus("rejected")}
                disabled={saving || tribute.status === "rejected"}
                className="admin-btn admin-btn-danger w-full"
              >
                <X size={15} aria-hidden /> Reject
              </button>
              <button
                type="button"
                onClick={() => void handleStatus("archived")}
                disabled={saving || tribute.status === "archived"}
                className="admin-btn admin-btn-ghost w-full"
              >
                <Archive size={15} aria-hidden /> Archive
              </button>
              <p className="pt-1 text-xs leading-relaxed text-ink-faint">
                Archiving keeps the record but removes it from active review
                lists. Nothing is deleted.
              </p>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Burial programme</h2>
            </div>
            <div className="panel-body">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide ${
                    tribute.included_in_programme
                      ? "bg-accent-mist text-accent"
                      : "bg-canvas text-ink-faint"
                  }`}
                >
                  {tribute.included_in_programme
                    ? "In programme"
                    : "Not in programme"}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-faint">
                {tribute.status === "approved"
                  ? "Approving added this tribute to the programme. Tick or untick it per export on the Programme export page."
                  : "Approving will add this tribute to the programme."}
              </p>

              <div className="mt-5">
                <p className="admin-label">Position</p>
                {tribute.programme_order === null ? (
                  <p className="admin-help">
                    Not ordered yet. Use{" "}
                    <Link to="/admin/programme" className="text-accent underline">
                      Programme export
                    </Link>{" "}
                    to arrange the running order.
                  </p>
                ) : (
                  <>
                    <p className="mt-1 text-sm text-ink-soft">
                      Currently number{" "}
                      <span className="font-semibold tabular-nums text-ink-strong">
                        {tribute.programme_order}
                      </span>{" "}
                      in the programme.
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleReorder("up")}
                        disabled={saving}
                        className="admin-btn admin-btn-outline admin-btn-sm"
                      >
                        <ChevronUp size={14} aria-hidden /> Move up
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleReorder("down")}
                        disabled={saving}
                        className="admin-btn admin-btn-outline admin-btn-sm"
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
                className="admin-btn admin-btn-outline mt-5 w-full"
              >
                Open programme export
              </button>
            </div>
          </section>

          {actionError && (
            <AlertBox tone="error">
              <p className="break-words">{actionError}</p>
            </AlertBox>
          )}

          {user && (
            <p className="text-xs leading-relaxed text-ink-faint">
              Signed in as {user.email}. All changes are recorded against your
              account.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
