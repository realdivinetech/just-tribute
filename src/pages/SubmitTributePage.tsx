import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, ImagePlus, Loader2, X } from "lucide-react";
import SiteLayout from "../components/SiteLayout";
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_PHOTO_BYTES,
  STORAGE_BUCKETS,
  getSupabase,
  isSupabaseConfigured,
} from "../lib/supabase";
import { LIMITS, friendlySubmitError, validateSubmission } from "../lib/validation";
import { normaliseName, safeImageFileName } from "../lib/format";
import type { FieldError } from "../lib/types";

const MIN_FILL_SECONDS = 3;

function errorMessageFor(errors: FieldError[], field: string): string | undefined {
  return errors.find((e) => e.field === field)?.message;
}

export default function SubmitTributePage() {
  const navigate = useNavigate();
  const mountedAt = useRef<number>(Date.now());

  const [fullName, setFullName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [tributeTitle, setTributeTitle] = useState("");
  const [tributeText, setTributeText] = useState("");
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [errors, setErrors] = useState<FieldError[]>([]);
  const [status, setStatus] = useState<"idle" | "submitting">("idle");
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setFilePreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setFilePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function uploadPhoto(): Promise<string | null> {
    if (!file) return null;
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const path = `pending/${safeImageFileName(file.name, ext)}`;
    const { error } = await getSupabase()
      .storage.from(STORAGE_BUCKETS.tributePhotos)
      .upload(path, file, { contentType: file.type, upsert: false });
    if (error) {
      throw new Error("photo-upload");
    }
    return path;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);

    const fieldErrors = validateSubmission({
      fullName,
      relationship,
      organisation,
      tributeTitle,
      tributeText,
      photoPath: null,
    });

    if (!consent) {
      fieldErrors.push({
        field: "consent",
        message: "Please confirm the consent statement before submitting.",
      });
    }

    if (file) {
      if (!ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
        fieldErrors.push({
          field: "photo",
          message: "Please choose a JPG, PNG or WebP image.",
        });
      } else if (file.size > MAX_PHOTO_BYTES) {
        fieldErrors.push({
          field: "photo",
          message: "Please choose an image smaller than 5MB.",
        });
      }
    }

    setErrors(fieldErrors);
    if (fieldErrors.length > 0) {
      const first = document.querySelector<HTMLElement>("[aria-invalid='true']");
      first?.focus();
      return;
    }

    if (!isSupabaseConfigured) {
      setFailure(
        "Submissions are not switched on yet. The family administrator needs to connect the database first.",
      );
      return;
    }

    const elapsedSeconds = (Date.now() - mountedAt.current) / 1000;
    if (elapsedSeconds < MIN_FILL_SECONDS && honeypot === "") {
      setFailure("Please take a little more time to complete your tribute.");
      return;
    }

    setStatus("submitting");

    try {
      const photoPath = await uploadPhoto();

      const { data, error } = await getSupabase().rpc("submit_tribute", {
        p_full_name: normaliseName(fullName),
        p_relationship: relationship.trim() || null,
        p_organisation: organisation.trim() || null,
        p_tribute_title: tributeTitle.trim(),
        p_tribute_text: tributeText.trim(),
        p_photo_path: photoPath,
        p_consent: true,
        p_website: honeypot,
      });

      if (error) {
        const code = extractCode(error.message);
        setFailure(friendlySubmitError(code));
        setStatus("idle");
        return;
      }

      const referenceNo =
        (data as { reference_no?: string } | null)?.reference_no ?? "TRB-PENDING";

      navigate("/confirmation", {
        state: { referenceNo, fullName: normaliseName(fullName) },
        replace: true,
      });
    } catch {
      setFailure(
        "Something went wrong while sending your tribute. Please try again.",
      );
      setStatus("idle");
    }
  }

  function onFileChange(next: File | null) {
    setFile(next);
    setErrors((prev) => prev.filter((e) => e.field !== "photo"));
  }

  const submitting = status === "submitting";

  return (
    <SiteLayout>
      <div className="shell max-w-3xl py-14 md:py-20">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-sage-deep"
        >
          <ArrowLeft size={15} aria-hidden /> Back to the memorial page
        </Link>

        <p className="eyebrow mt-10">Submit a tribute</p>
        <h1 className="mt-4 font-display text-[2.1rem] leading-[1.1] tracking-[-0.03em] text-ink sm:text-[2.8rem]">
          Leave a few words for Mama
        </h1>
        <p className="mt-6 max-w-2xl text-[1.05rem] leading-[1.75] text-ink-soft">
          Your tribute will be read by a member of the family and, once
          approved, typeset into the burial programme booklet. Nothing is
          published publicly on this website.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-10 space-y-8">
          <fieldset className="card p-7 sm:p-8" disabled={submitting}>
            <legend className="px-2 font-display text-[1.05rem] font-semibold tracking-[-0.02em] text-ink-strong">
              About you
            </legend>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <Field
                id="fullName"
                label="Full name"
                required
                value={fullName}
                onChange={setFullName}
                placeholder="e.g. Adewale Ojo"
                error={errorMessageFor(errors, "fullName")}
                autoComplete="name"
              />
              <Field
                id="relationship"
                label="Relationship to Mama"
                value={relationship}
                onChange={setRelationship}
                placeholder="e.g. Eldest son, neighbour, church member"
                error={errorMessageFor(errors, "relationship")}
              />
              <Field
                id="organisation"
                label="Organisation or group"
                hint="Optional"
                value={organisation}
                onChange={setOrganisation}
                placeholder="e.g. St. Mary's Women's Guild"
                error={errorMessageFor(errors, "organisation")}
              />
            </div>
          </fieldset>

          <fieldset className="card p-7 sm:p-8" disabled={submitting}>
            <legend className="px-2 font-display text-[1.05rem] font-semibold tracking-[-0.02em] text-ink-strong">
              Your tribute
            </legend>
            <div className="mt-4 space-y-5">
              <Field
                id="tributeTitle"
                label="Tribute title"
                required
                value={tributeTitle}
                onChange={setTributeTitle}
                placeholder="e.g. A Mother to Us All"
                error={errorMessageFor(errors, "tributeTitle")}
              />

              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <label
                    htmlFor="tributeText"
                    className="text-sm font-medium text-ink"
                  >
                    Tribute <span className="text-burgundy">*</span>
                  </label>
                  <span
                    className={`text-xs ${
                      tributeText.length > LIMITS.tributeText.max
                        ? "text-danger"
                        : "text-ink-faint"
                    }`}
                  >
                    {tributeText.length.toLocaleString()} /{" "}
                    {LIMITS.tributeText.max.toLocaleString()} characters
                  </span>
                </div>
                <textarea
                  id="tributeText"
                  rows={10}
                  value={tributeText}
                  maxLength={LIMITS.tributeText.max + 500}
                  onChange={(e) => {
                    setTributeText(e.target.value);
                    setErrors((prev) =>
                      prev.filter((x) => x.field !== "tributeText"),
                    );
                  }}
                  aria-invalid={errorMessageFor(errors, "tributeText") ? "true" : undefined}
                  aria-describedby="tributeText-help"
                  placeholder="Write as much or as little as you wish. Leave a blank line between paragraphs."
                  className="field-input mt-2 resize-y"
                />
                <p id="tributeText-help" className="mt-2 text-xs text-ink-faint">
                  At least {LIMITS.tributeText.min} characters. Blank lines start a
                  new paragraph in the printed programme.
                </p>
                {errorMessageFor(errors, "tributeText") && (
                  <p className="mt-1.5 text-xs text-danger">
                    {errorMessageFor(errors, "tributeText")}
                  </p>
                )}
              </div>

              <div>
                <p className="text-sm font-medium text-ink">
                  Photograph <span className="text-ink-faint">(optional)</span>
                </p>
                <p className="mt-1 text-xs text-ink-faint">
                  A clear photo of you with Mama, or of Mama herself. JPG, PNG or
                  WebP, up to 5MB.
                </p>

                {filePreview ? (
                  <div className="mt-3 flex items-center gap-4 rounded-lg border border-cream-deep bg-cream/50 p-3">
                    <img
                      src={filePreview}
                      alt="Selected photograph preview"
                      className="h-20 w-20 rounded-md object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-ink">{file?.name}</p>
                      <p className="text-xs text-ink-faint">
                        {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onFileChange(null)}
                      className="btn btn-ghost px-2 py-2"
                      aria-label="Remove selected photograph"
                    >
                      <X size={16} aria-hidden />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-3 inline-flex items-center gap-2 rounded-lg border border-dashed border-sage/50 bg-sage-mist/40 px-4 py-3 text-sm text-ink-soft transition hover:border-sage hover:bg-sage-mist"
                  >
                    <ImagePlus size={16} aria-hidden /> Choose a photograph
                  </button>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_IMAGE_TYPES.join(",")}
                  className="sr-only"
                  onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
                />
                {errorMessageFor(errors, "photo") && (
                  <p className="mt-1.5 text-xs text-danger">
                    {errorMessageFor(errors, "photo")}
                  </p>
                )}
              </div>
            </div>
          </fieldset>

          <fieldset className="card p-7 sm:p-8" disabled={submitting}>
            <legend className="px-2 font-display text-[1.05rem] font-semibold tracking-[-0.02em] text-ink-strong">
              Consent
            </legend>
            <label className="mt-4 flex cursor-pointer gap-3 text-sm leading-relaxed text-ink-soft">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  setErrors((prev) =>
                    prev.filter((x) => x.field !== "consent"),
                  );
                }}
                aria-invalid={errorMessageFor(errors, "consent") ? "true" : undefined}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#748a6d]"
              />
              <span>
                I give the family permission to review this tribute, edit it for
                length or clarity if needed, and include it in the printed burial
                programme for Mama Lydia Aderonke Abike Ojo (Née Ariyibi). I confirm these words
                are my own or that I have permission to share them.
              </span>
            </label>
            {errorMessageFor(errors, "consent") && (
              <p className="mt-2 text-xs text-danger">
                {errorMessageFor(errors, "consent")}
              </p>
            )}
          </fieldset>

          {/* Honeypot — hidden from real visitors, catches naive bots. */}
          <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="website">Website</label>
            <input
              id="website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          {failure && (
            <div
              role="alert"
              className="rounded-lg border border-danger/25 bg-danger-soft px-5 py-4 text-sm text-danger"
            >
              {failure}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" className="btn btn-primary px-8 py-3" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" aria-hidden />
                  Sending your tribute…
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} aria-hidden />
                  Submit tribute
                </>
              )}
            </button>
            <p className="text-xs text-ink-faint">
              Your details are kept private and are only used for the programme.
            </p>
          </div>
        </form>
      </div>
    </SiteLayout>
  );
}

function Field(props: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  required?: boolean;
  error?: string;
  autoComplete?: string;
}) {
  const { id, label, value, onChange, placeholder, hint, required, error, autoComplete } =
    props;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label} {required && <span className="text-burgundy">*</span>}
        </label>
        {hint && <span className="text-xs text-ink-faint">{hint}</span>}
      </div>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? "true" : undefined}
        className="field-input mt-2"
      />
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}

function extractCode(message: string): string {
  const match = message.match(
    /CONSENT_REQUIRED|INVALID_NAME|INVALID_TITLE|INVALID_TEXT|INVALID_RELATIONSHIP|INVALID_ORGANISATION|INVALID_PHOTO|DUPLICATE_SUBMISSION|REFERENCE_GENERATION_FAILED/,
  );
  return match ? match[0] : "";
}
