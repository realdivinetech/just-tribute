import { useEffect, useState, type FormEvent } from "react";
import { ImagePlus, Trash2, X } from "lucide-react";
import {
  ACCEPTED_IMAGE_TYPES,
  STORAGE_BUCKETS,
  getSupabase,
} from "../../lib/supabase";
import { publicPortraitUrl } from "../../lib/useProgrammeConfig";
import { safeImageFileName } from "../../lib/format";
import type { ProgrammeConfig } from "../../lib/types";
import { AlertBox, LoadingRow, PageHeader } from "./AdminUi";

/** The memorial-assets bucket allows larger files than tribute photos. */
const MAX_PORTRAIT_BYTES = 10 * 1024 * 1024;

export default function AdminSettingsPage() {
  const [config, setConfig] = useState<ProgrammeConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [coverHeading, setCoverHeading] = useState("");
  const [coverSubject, setCoverSubject] = useState("");
  const [coverSubtitle, setCoverSubtitle] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [portraitPath, setPortraitPath] = useState<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const { data, error: qError } = await getSupabase()
          .from("programme_config")
          .select("*")
          .eq("id", 1)
          .maybeSingle();
        if (cancelled) return;
        if (qError) throw new Error(qError.message);
        if (!data) throw new Error("Programme settings row not found.");
        const row = data as ProgrammeConfig;
        setConfig(row);
        setCoverHeading(row.cover_heading);
        setCoverSubject(row.cover_subject);
        setCoverSubtitle(row.cover_subtitle);
        setAnnouncement(row.family_announcement ?? "");
        setPortraitPath(row.portrait_path);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Unable to load settings.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const currentPortraitUrl = publicPortraitUrl(portraitPath);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    setPhotoError(null);

    if (coverHeading.trim().length < 3 || coverSubject.trim().length < 3) {
      setError("The cover heading and name must both be filled in.");
      return;
    }

    setSaving(true);

    try {
      let nextPortraitPath = portraitPath;

      if (file) {
        if (
          !ACCEPTED_IMAGE_TYPES.includes(
            file.type as (typeof ACCEPTED_IMAGE_TYPES)[number],
          )
        ) {
          setPhotoError("Please choose a JPG, PNG or WebP image.");
          setSaving(false);
          return;
        }
        if (file.size > MAX_PORTRAIT_BYTES) {
          setPhotoError("Please choose an image smaller than 10MB.");
          setSaving(false);
          return;
        }

        const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
        const path = safeImageFileName(file.name, ext);
        const { error: uploadError } = await getSupabase()
          .storage.from(STORAGE_BUCKETS.memorialAssets)
          .upload(path, file, { contentType: file.type, upsert: true });

        if (uploadError) {
          setPhotoError(`Could not upload the portrait: ${uploadError.message}`);
          setSaving(false);
          return;
        }

        if (portraitPath) {
          await getSupabase()
            .storage.from(STORAGE_BUCKETS.memorialAssets)
            .remove([portraitPath]);
        }
        nextPortraitPath = path;
        setPortraitPath(path);
        setFile(null);
      }

      const { error: updateError } = await getSupabase()
        .from("programme_config")
        .update({
          cover_heading: coverHeading.trim(),
          cover_subject: coverSubject.trim(),
          cover_subtitle: coverSubtitle.trim(),
          family_announcement: announcement.trim() || null,
          portrait_path: nextPortraitPath,
        })
        .eq("id", 1);

      if (updateError) throw new Error(updateError.message);

      setMessage(
        file
          ? "Announcement and portrait saved. The homepage now shows the new portrait."
          : "Announcement saved.",
      );
      window.setTimeout(() => setMessage(null), 6000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  }

  async function removePortrait() {
    setSaving(true);
    try {
      if (portraitPath) {
        await getSupabase()
          .storage.from(STORAGE_BUCKETS.memorialAssets)
          .remove([portraitPath]);
      }
      const { error: updateError } = await getSupabase()
        .from("programme_config")
        .update({ portrait_path: null })
        .eq("id", 1);
      if (updateError) throw new Error(updateError.message);
      setPortraitPath(null);
      setMessage("Portrait removed.");
      window.setTimeout(() => setMessage(null), 4000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not remove the portrait.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingRow label="Loading announcement…" />;

  if (loadError) {
    return (
      <AlertBox tone="error">
        <p className="break-words">{loadError}</p>
      </AlertBox>
    );
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Family announcement"
        title="Settings"
        description="These settings control the text shown on the public homepage and the wording printed on the cover of the exported programme document."
        actions={
          config ? (
            <p className="text-xs text-ink-faint">
              Last updated{" "}
              {new Date(config.updated_at).toLocaleString("en-GB")}
            </p>
          ) : undefined
        }
      />

      <form onSubmit={handleSubmit} className="panel mt-6">
        <div className="panel-head">
          <h2 className="panel-title">Homepage and cover</h2>
        </div>

        <div className="panel-body space-y-5">
          <div>
            <label htmlFor="announcement" className="admin-label">
              Family announcement
            </label>
            <p className="admin-help">
              Shown on the homepage beneath the dates. Keep it factual and warm.
            </p>
            <textarea
              id="announcement"
              rows={6}
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              className="admin-input"
              placeholder="The family of Mama Lydia Aderonke Abike Ojo (Née Ariyibi) invites family, friends, colleagues, church members and well-wishers to honour her memory by submitting a tribute for the burial programme."
            />
          </div>

          <div>
            <label htmlFor="coverHeading" className="admin-label">
              Cover heading
            </label>
            <input
              id="coverHeading"
              type="text"
              value={coverHeading}
              onChange={(e) => setCoverHeading(e.target.value)}
              className="admin-input"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="coverSubject" className="admin-label">
                Name on the cover
              </label>
              <input
                id="coverSubject"
                type="text"
                value={coverSubject}
                onChange={(e) => setCoverSubject(e.target.value)}
                className="admin-input"
              />
            </div>
            <div>
              <label htmlFor="coverSubtitle" className="admin-label">
                Burial dates line
              </label>
              <input
                id="coverSubtitle"
                type="text"
                value={coverSubtitle}
                onChange={(e) => setCoverSubtitle(e.target.value)}
                className="admin-input"
              />
            </div>
          </div>

          <div className="border-t border-line pt-5">
            <p className="admin-label">Family-approved portrait</p>
            <p className="admin-help">
              Optional. Shown on the homepage and on the cover of the exported
              programme. JPG, PNG or WebP, up to 10MB.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-4">
              {(currentPortraitUrl || file) && (
                <img
                  src={file ? URL.createObjectURL(file) : currentPortraitUrl ?? ""}
                  alt="Portrait preview"
                  className="h-24 w-24 rounded-lg border border-line object-cover"
                />
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    document.getElementById("portrait-file")?.click()
                  }
                  className="admin-btn admin-btn-outline"
                >
                  <ImagePlus size={15} aria-hidden />
                  {currentPortraitUrl ? "Replace portrait" : "Upload portrait"}
                </button>

                {currentPortraitUrl && (
                  <button
                    type="button"
                    onClick={() => void removePortrait()}
                    disabled={saving}
                    className="admin-btn admin-btn-danger"
                  >
                    <Trash2 size={15} aria-hidden /> Remove
                  </button>
                )}
              </div>

              {file && (
                <div className="flex items-center gap-2 text-sm text-ink-soft">
                  <span className="max-w-48 truncate">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    aria-label="Clear chosen portrait"
                    className="rounded p-1 hover:bg-canvas"
                  >
                    <X size={14} aria-hidden />
                  </button>
                </div>
              )}
            </div>

            <input
              id="portrait-file"
              type="file"
              accept={ACCEPTED_IMAGE_TYPES.join(",")}
              className="sr-only"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setPhotoError(null);
              }}
            />

            {photoError && (
              <p className="mt-2 text-sm text-danger">{photoError}</p>
            )}
          </div>

          {message && <AlertBox tone="ok">{message}</AlertBox>}
          {error && (
            <AlertBox tone="error">
              <p>{error}</p>
            </AlertBox>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
            <button
              type="submit"
              className="admin-btn admin-btn-primary"
              disabled={saving}
            >
              Save announcement
            </button>
            <p className="text-xs text-ink-faint">
              Changes take effect immediately on the public homepage.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
