import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  ACCEPTED_IMAGE_TYPES,
  STORAGE_BUCKETS,
  getSupabase,
} from "../../lib/supabase";
import { publicPortraitUrl } from "../../lib/useProgrammeConfig";
import { safeImageFileName } from "../../lib/format";
import type { ProgrammeConfig } from "../../lib/types";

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
        if (!ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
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
      setError(err instanceof Error ? err.message : "Could not remove the portrait.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 text-ink-soft">
        <Loader2 size={18} className="animate-spin text-gold" aria-hidden />
        Loading announcement…
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-danger/25 bg-danger-soft px-5 py-4 text-sm text-danger">
        <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />
        <p className="break-words">{loadError}</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-up max-w-3xl">
      <p className="eyebrow">Family announcement</p>
      <h1 className="mt-2 font-display text-3xl text-burgundy-deep sm:text-4xl">
        Announcement and portrait
      </h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">
        These settings control the text shown on the public homepage and the
        wording printed on the cover of the exported programme document.
      </p>

      {config && (
        <p className="mt-2 text-xs text-ink-faint">
          Last updated {new Date(config.updated_at).toLocaleString("en-GB")}
        </p>
      )}

      <form onSubmit={handleSubmit} className="card mt-7 space-y-6 p-6 sm:p-8">
        <div>
          <label htmlFor="announcement" className="text-sm font-medium text-ink">
            Family announcement
          </label>
          <p className="mt-1 text-xs text-ink-faint">
            Shown on the homepage beneath the dates. Keep it factual and warm.
          </p>
          <textarea
            id="announcement"
            rows={6}
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
            className="field-input mt-2 resize-y"
            placeholder="The family of Mama Aderonke Lydia Abike Ojo invites family, friends, colleagues, church members and well-wishers to honour her memory by submitting a tribute for the burial programme."
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="coverHeading" className="text-sm font-medium text-ink">
              Cover heading
            </label>
            <input
              id="coverHeading"
              type="text"
              value={coverHeading}
              onChange={(e) => setCoverHeading(e.target.value)}
              className="field-input mt-2"
            />
          </div>
          <div>
            <label htmlFor="coverSubject" className="text-sm font-medium text-ink">
              Name on the cover
            </label>
            <input
              id="coverSubject"
              type="text"
              value={coverSubject}
              onChange={(e) => setCoverSubject(e.target.value)}
              className="field-input mt-2"
            />
          </div>
          <div>
            <label htmlFor="coverSubtitle" className="text-sm font-medium text-ink">
              Burial dates line
            </label>
            <input
              id="coverSubtitle"
              type="text"
              value={coverSubtitle}
              onChange={(e) => setCoverSubtitle(e.target.value)}
              className="field-input mt-2"
            />
          </div>
        </div>

        <div>
          <p className="text-sm font-medium text-ink">Family-approved portrait</p>
          <p className="mt-1 text-xs text-ink-faint">
            Optional. Shown on the homepage and on the cover of the exported
            programme. JPG, PNG or WebP, up to 10MB.
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-4">
            {(currentPortraitUrl || file) && (
              <img
                src={file ? URL.createObjectURL(file) : currentPortraitUrl ?? ""}
                alt="Portrait preview"
                className="h-28 w-28 rounded-lg border border-cream-deep object-cover"
              />
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  document.getElementById("portrait-file")?.click()
                }
                className="btn btn-outline"
              >
                <ImagePlus size={15} aria-hidden />
                {currentPortraitUrl ? "Replace portrait" : "Upload portrait"}
              </button>

              {currentPortraitUrl && (
                <button
                  type="button"
                  onClick={() => void removePortrait()}
                  disabled={saving}
                  className="btn btn-ghost"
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
                  className="rounded p-1 hover:bg-cream-deep"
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

        {message && (
          <p className="rounded-lg border border-[#2f5d34]/25 bg-[#e6efe6] px-4 py-3 text-sm text-[#2f5d34]">
            {message}
          </p>
        )}
        {error && (
          <p className="rounded-lg border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="flex items-center gap-3">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? (
              <Loader2 size={15} className="animate-spin" aria-hidden />
            ) : (
              <Save size={15} aria-hidden />
            )}
            Save announcement
          </button>
          <p className="text-xs text-ink-faint">
            Changes take effect immediately on the public homepage.
          </p>
        </div>
      </form>
    </div>
  );
}
