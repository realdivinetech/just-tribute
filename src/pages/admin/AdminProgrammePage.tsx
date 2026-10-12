import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  FileType2,
  Loader2,
  ScrollText,
} from "lucide-react";
import { getSupabase } from "../../lib/supabase";
import { useAdminAuth } from "./AdminAuth";
import { byProgrammeOrder } from "../../lib/format";
import {
  DEFAULT_EXPORT_OPTIONS,
  type ProgrammeExportOptions,
  type ProgrammeSource,
} from "../../lib/programme";
import { downloadDocx, downloadPdf, downloadTxt, logExport, toProgrammeEntries } from "../../export/run";
import { buildPreviewBlocks, estimatePageCount } from "../../export/preview";
import { publicPortraitUrl } from "../../lib/useProgrammeConfig";
import type { Tribute } from "../../lib/types";

type ExportFormat = "docx" | "pdf" | "txt";

export default function AdminProgrammePage() {
  const { user } = useAdminAuth();

  const [approved, setApproved] = useState<Tribute[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [portraitPath, setPortraitPath] = useState<string | null>(null);
  const [coverHeading, setCoverHeading] = useState("");
  const [coverSubject, setCoverSubject] = useState("");
  const [coverSubtitle, setCoverSubtitle] = useState("");

  const [options, setOptions] = useState<ProgrammeExportOptions>(DEFAULT_EXPORT_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [tributesResult, configResult] = await Promise.all([
        getSupabase()
          .from("tributes")
          .select("*")
          .eq("status", "approved")
          .order("programme_order", { ascending: true, nullsFirst: false })
          .order("submitted_at", { ascending: true }),
        getSupabase().from("programme_config").select("*").eq("id", 1).maybeSingle(),
      ]);

      if (tributesResult.error) throw new Error(tributesResult.error.message);
      if (configResult.error) throw new Error(configResult.error.message);

      const rows = (tributesResult.data ?? []) as Tribute[];
      setApproved(rows);
      setSelectedIds(
        new Set(rows.filter((r) => r.included_in_programme).map((r) => r.id)),
      );

      const config = configResult.data as
        | {
            cover_heading: string;
            cover_subject: string;
            cover_subtitle: string;
            portrait_path: string | null;
          }
        | null;

      if (config) {
        setCoverHeading(config.cover_heading);
        setCoverSubject(config.cover_subject);
        setCoverSubtitle(config.cover_subtitle);
        setPortraitPath(config.portrait_path);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Unable to load data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const orderedSelected = useMemo(() => {
    return approved
      .filter((t) => selectedIds.has(t.id))
      .sort(byProgrammeOrder);
  }, [approved, selectedIds]);

  const source: ProgrammeSource = useMemo(
    () => ({
      coverHeading,
      coverSubject,
      coverSubtitle,
      portraitUrl: publicPortraitUrl(portraitPath),
      tributes: toProgrammeEntries(orderedSelected),
    }),
    [coverHeading, coverSubject, coverSubtitle, portraitPath, orderedSelected],
  );

  const previewBlocks = useMemo(
    () => buildPreviewBlocks(source, options),
    [source, options],
  );

  const estimatedPages = useMemo(
    () => estimatePageCount(source.tributes, options),
    [source, options],
  );

  function patchOptions(patch: Partial<ProgrammeExportOptions>) {
    setOptions((prev) => ({ ...prev, ...patch }));
  }

  function toggleSelected(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    setSelectedIds(new Set(approved.map((t) => t.id)));
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  async function move(id: string, direction: "up" | "down") {
    const list = orderedSelected;
    const index = list.findIndex((t) => t.id === id);
    const swapIndex = direction === "up" ? index - 1 : index + 1;
    if (index < 0 || swapIndex < 0 || swapIndex >= list.length) return;

    const a = list[index];
    const b = list[swapIndex];
    const orderA = a.programme_order ?? index + 1;
    const orderB = b.programme_order ?? swapIndex + 1;

    await getSupabase()
      .from("tributes")
      .update({ programme_order: orderB })
      .eq("id", a.id);
    await getSupabase()
      .from("tributes")
      .update({ programme_order: orderA })
      .eq("id", b.id);

    await load();
  }

  async function runExport(format: ExportFormat) {
    if (source.tributes.length === 0) return;
    setExporting(format);
    setExportError(null);
    try {
      if (format === "docx") await downloadDocx(source, options);
      else if (format === "pdf") await downloadPdf(source, options);
      else downloadTxt(source, options);

      await logExport(format, source.tributes.length, options, user?.id ?? null);
      setLastExport(
        `${format.toUpperCase()} with ${source.tributes.length} tribute${source.tributes.length === 1 ? "" : "s"}`,
      );
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : "The document could not be generated. Please try again.",
      );
    } finally {
      setExporting(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 text-ink-soft">
        <Loader2 size={18} className="animate-spin text-gold" aria-hidden />
        Preparing the programme…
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
    <div className="animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Prepare burial programme tributes</p>
          <h1 className="mt-2 font-display text-3xl text-burgundy-deep sm:text-4xl">
            Programme export
          </h1>
        </div>
        <p className="text-sm text-ink-soft">
          {approved.length} approved · {orderedSelected.length} selected
        </p>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_1.1fr]">
        {/* Left column: selection + settings */}
        <div className="space-y-6">
          <section className="card p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl text-burgundy-deep">
                1. Choose tributes
              </h2>
              <div className="flex gap-2">
                <button type="button" onClick={selectAll} className="btn btn-ghost px-2 py-1 text-xs">
                  Select all
                </button>
                <button type="button" onClick={clearSelection} className="btn btn-ghost px-2 py-1 text-xs">
                  Clear
                </button>
              </div>
            </div>

            {approved.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-cream-deep bg-cream/40 px-5 py-8 text-center">
                <p className="font-display text-lg text-burgundy-deep">
                  No approved tributes yet
                </p>
                <p className="mt-2 text-sm text-ink-soft">
                  Approve tributes from the Tributes screen and they will appear
                  here ready to compile.
                </p>
              </div>
            ) : (
              <ol className="mt-4 space-y-2">
                {approved.map((t) => {
                  const isSelected = selectedIds.has(t.id);
                  const position = orderedSelected.findIndex((x) => x.id === t.id);
                  return (
                    <li
                      key={t.id}
                      className={`rounded-lg border px-4 py-3 transition ${
                        isSelected
                          ? "border-gold/50 bg-cream/60"
                          : "border-cream-deep bg-transparent opacity-70"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelected(t.id)}
                          aria-label={`Include ${t.tribute_title}`}
                          className="mt-1 h-4 w-4 shrink-0 accent-[#748a6d]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-ink">{t.tribute_title}</p>
                          <p className="mt-0.5 text-xs text-ink-soft">
                            {t.full_name}
                            {t.relationship && ` · ${t.relationship}`}
                          </p>
                        </div>
                        {isSelected && (
                          <div className="flex shrink-0 items-center gap-1">
                            <span className="mr-1 text-xs text-gold-deep">
                              {position + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => void move(t.id, "up")}
                              disabled={position === 0}
                              aria-label="Move earlier"
                              className="rounded p-1 text-ink-soft transition hover:bg-cream-deep hover:text-burgundy disabled:opacity-30"
                            >
                              <ChevronUp size={14} aria-hidden />
                            </button>
                            <button
                              type="button"
                              onClick={() => void move(t.id, "down")}
                              disabled={position === orderedSelected.length - 1}
                              aria-label="Move later"
                              className="rounded p-1 text-ink-soft transition hover:bg-cream-deep hover:text-burgundy disabled:opacity-30"
                            >
                              <ChevronDown size={14} aria-hidden />
                            </button>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="card p-6 sm:p-7">
            <h2 className="font-display text-xl text-burgundy-deep">
              2. Document settings
            </h2>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <SelectField
                id="paperSize"
                label="Paper size"
                value={options.paperSize}
                onChange={(v) => patchOptions({ paperSize: v as "A4" | "Letter" })}
                options={[
                  { value: "A4", label: "A4 (210 × 297 mm)" },
                  { value: "Letter", label: "US Letter (8.5 × 11 in)" },
                ]}
              />
              <NumberField
                id="bodyFontSize"
                label="Font size (pt)"
                value={options.bodyFontSize}
                min={8}
                max={18}
                step={0.5}
                onChange={(v) => patchOptions({ bodyFontSize: v })}
              />
              <SelectField
                id="lineSpacing"
                label="Line spacing"
                value={String(options.lineSpacing)}
                onChange={(v) => patchOptions({ lineSpacing: Number(v) })}
                options={[
                  { value: "1", label: "Single (1.0)" },
                  { value: "1.15", label: "Comfortable (1.15)" },
                  { value: "1.5", label: "Wide (1.5)" },
                  { value: "2", label: "Double (2.0)" },
                ]}
              />
              <SelectField
                id="pageBreak"
                label="Page breaks"
                value={options.pageBreakBetweenTributes ? "yes" : "no"}
                onChange={(v) =>
                  patchOptions({ pageBreakBetweenTributes: v === "yes" })
                }
                options={[
                  { value: "no", label: "Flow continuously" },
                  { value: "yes", label: "New page per tribute" },
                ]}
              />
            </div>

            <p className="mt-5 text-sm font-medium text-ink">Margins (mm)</p>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <NumberField
                id="marginTop"
                label="Top"
                value={options.marginTop}
                min={5}
                max={60}
                onChange={(v) => patchOptions({ marginTop: v })}
              />
              <NumberField
                id="marginBottom"
                label="Bottom"
                value={options.marginBottom}
                min={5}
                max={60}
                onChange={(v) => patchOptions({ marginBottom: v })}
              />
              <NumberField
                id="marginLeft"
                label="Left"
                value={options.marginLeft}
                min={5}
                max={60}
                onChange={(v) => patchOptions({ marginLeft: v })}
              />
              <NumberField
                id="marginRight"
                label="Right"
                value={options.marginRight}
                min={5}
                max={60}
                onChange={(v) => patchOptions({ marginRight: v })}
              />
            </div>

            <div className="mt-5 space-y-2">
              <ToggleField
                id="includePortrait"
                label="Include the family-approved portrait on the cover"
                checked={options.includePortrait}
                onChange={(v) => patchOptions({ includePortrait: v })}
              />
              <ToggleField
                id="includeContributorPhotos"
                label="Include each contributor's photo with their tribute"
                checked={options.includeContributorPhotos}
                onChange={(v) => patchOptions({ includeContributorPhotos: v })}
              />
              <ToggleField
                id="includeRelationship"
                label="Show relationship and organisation under each name"
                checked={options.includeRelationship}
                onChange={(v) => patchOptions({ includeRelationship: v })}
              />
              <ToggleField
                id="includeReferenceNumbers"
                label="Show internal reference numbers (usually leave off)"
                checked={options.includeReferenceNumbers}
                onChange={(v) => patchOptions({ includeReferenceNumbers: v })}
              />
            </div>

            <div className="mt-5">
              <label htmlFor="coverSubject" className="text-sm font-medium text-ink">
                Name on cover and section headings
              </label>
              <input
                id="coverSubject"
                type="text"
                value={coverSubject}
                onChange={(e) => setCoverSubject(e.target.value)}
                className="field-input mt-2"
              />
            </div>

            <button
              type="button"
              onClick={() => setOptions(DEFAULT_EXPORT_OPTIONS)}
              className="btn btn-ghost mt-4 px-2 py-1 text-xs"
            >
              Reset settings to default
            </button>
          </section>
        </div>

        {/* Right column: preview + download */}
        <div className="space-y-6">
          <section className="card p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl text-burgundy-deep">
                3. Preview
              </h2>
              <span className="text-xs text-ink-faint">
                Approx. {estimatedPages} page{estimatedPages === 1 ? "" : "s"} ·{" "}
                {options.paperSize}
              </span>
            </div>

            <div className="mt-4 overflow-hidden rounded-lg border border-cream-deep bg-[#fffdf8] shadow-inner">
              <div
                className="mx-auto bg-white"
                style={{
                  maxWidth: `${options.paperSize === "A4" ? 210 : 215.9}mm`,
                  padding: `${options.marginTop}mm ${options.marginRight}mm ${options.marginBottom}mm ${options.marginLeft}mm`,
                  fontFamily: "'Times New Roman', Times, serif",
                  fontSize: `${options.bodyFontSize}pt`,
                  lineHeight: options.lineSpacing,
                  color: "#2b2420",
                }}
              >
                {previewBlocks.map((block, index) => {
                  if (block.kind === "spacer") {
                    return (
                      <div
                        key={index}
                        style={{ height: `${(block.before ?? 1) * 0.8}em` }}
                      />
                    );
                  }
                  const style: React.CSSProperties = {
                    marginTop: `${(block.before ?? 0) * 0.5}em`,
                    marginBottom: `${(block.after ?? 0) * 0.5}em`,
                  };
                  switch (block.kind) {
                    case "cover-heading":
                      return (
                        <p
                          key={index}
                          style={{
                            ...style,
                            textAlign: "center",
                            fontWeight: 700,
                            letterSpacing: "0.12em",
                          }}
                        >
                          {block.text}
                        </p>
                      );
                    case "cover-subject":
                      return (
                        <h3
                          key={index}
                          style={{
                            ...style,
                            textAlign: "center",
                            fontWeight: 700,
                            fontSize: "1.9em",
                            borderBottom: "1px solid #d9c48f",
                            paddingBottom: "0.3em",
                          }}
                        >
                          {block.text}
                        </h3>
                      );
                    case "cover-subtitle":
                      return (
                        <p
                          key={index}
                          style={{ ...style, textAlign: "center" }}
                        >
                          {block.text}
                        </p>
                      );
                    case "cover-meta":
                      return (
                        <p
                          key={index}
                          style={{
                            ...style,
                            textAlign: "center",
                            fontSize: "0.85em",
                            color: "#8b8079",
                            fontStyle: "italic",
                          }}
                        >
                          {block.text}
                        </p>
                      );
                    case "section-label":
                      return (
                        <p
                          key={index}
                          style={{
                            ...style,
                            textAlign: "center",
                            fontWeight: 700,
                            letterSpacing: "0.18em",
                            fontSize: "0.8em",
                            color: block.text === "TRIBUTES" ? "#8a6a30" : "#4b121b",
                          }}
                        >
                          {block.text}
                        </p>
                      );
                    case "tribute-title":
                      return (
                        <h4
                          key={index}
                          style={{
                            ...style,
                            textAlign: "center",
                            fontWeight: 700,
                            fontSize: "1.25em",
                          }}
                        >
                          {block.text}
                        </h4>
                      );
                    case "tribute-photo":
                      return (
                        <p
                          key={index}
                          style={{
                            ...style,
                            textAlign: "center",
                            fontSize: "0.8em",
                            color: "#8b8079",
                            fontStyle: "italic",
                          }}
                        >
                          {block.text}
                        </p>
                      );
                    case "tribute-byline":
                      return (
                        <p
                          key={index}
                          style={{
                            ...style,
                            textAlign: "center",
                            fontStyle: "italic",
                            fontSize: "0.95em",
                            color: "#5b5049",
                          }}
                        >
                          {block.text}
                        </p>
                      );
                    case "tribute-body":
                      return (
                        <p
                          key={index}
                          style={{ ...style, textAlign: "justify" }}
                        >
                          {block.text}
                        </p>
                      );
                    case "tribute-ref":
                      return (
                        <p
                          key={index}
                          style={{
                            ...style,
                            textAlign: "right",
                            fontSize: "0.7em",
                            color: "#8b8079",
                          }}
                        >
                          {block.text}
                        </p>
                      );
                    default:
                      return null;
                  }
                })}
              </div>
            </div>
            <p className="mt-3 text-xs text-ink-faint">
              This is an approximate on-screen preview. The Word and PDF files
              carry the exact typography, page numbers and portrait.
            </p>
          </section>

          <section className="card p-6 sm:p-7">
            <h2 className="font-display text-xl text-burgundy-deep">
              4. Download
            </h2>

            <p className="mt-2 text-sm text-ink-soft">
              {orderedSelected.length === 0
                ? "Select at least one tribute to generate the document."
                : `${orderedSelected.length} tribute${orderedSelected.length === 1 ? "" : "s"} will be compiled, in the order shown in the preview.`}
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => void runExport("docx")}
                disabled={exporting !== null || orderedSelected.length === 0}
                className="btn btn-primary flex-col gap-1 py-4"
              >
                {exporting === "docx" ? (
                  <Loader2 size={18} className="animate-spin" aria-hidden />
                ) : (
                  <FileType2 size={18} aria-hidden />
                )}
                Word (.docx)
              </button>
              <button
                type="button"
                onClick={() => void runExport("pdf")}
                disabled={exporting !== null || orderedSelected.length === 0}
                className="btn btn-gold flex-col gap-1 py-4"
              >
                {exporting === "pdf" ? (
                  <Loader2 size={18} className="animate-spin" aria-hidden />
                ) : (
                  <FileText size={18} aria-hidden />
                )}
                PDF
              </button>
              <button
                type="button"
                onClick={() => void runExport("txt")}
                disabled={exporting !== null || orderedSelected.length === 0}
                className="btn btn-outline flex-col gap-1 py-4"
              >
                {exporting === "txt" ? (
                  <Loader2 size={18} className="animate-spin" aria-hidden />
                ) : (
                  <ScrollText size={18} aria-hidden />
                )}
                Plain text
              </button>
            </div>

            {exportError && (
              <div className="mt-4 flex items-start gap-3 rounded-lg border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger">
                <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden />
                <p className="break-words">{exportError}</p>
              </div>
            )}

            {lastExport && !exportError && (
              <p className="mt-4 flex items-center gap-2 rounded-lg border border-[#2f5d34]/25 bg-[#e6efe6] px-4 py-3 text-sm text-[#2f5d34]">
                <Download size={15} aria-hidden />
                Downloaded {lastExport} just now. This has been recorded in the
                export history.
              </p>
            )}

            <p className="mt-4 text-xs leading-relaxed text-ink-faint">
              Private telephone numbers and email addresses are never included
              in the exported document. The Word file opens fully editable so
              the programme publisher can make final adjustments.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

function SelectField(props: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <label htmlFor={props.id} className="text-sm font-medium text-ink">
        {props.label}
      </label>
      <select
        id={props.id}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className="field-input mt-2"
      >
        {props.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function NumberField(props: {
  id: string;
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="text-sm font-medium text-ink">
        {props.label}
      </label>
      <input
        id={props.id}
        type="number"
        value={props.value}
        min={props.min}
        max={props.max}
        step={props.step}
        onChange={(e) => {
          const parsed = Number(e.target.value);
          if (!Number.isNaN(parsed)) props.onChange(parsed);
        }}
        className="field-input mt-2"
      />
    </div>
  );
}

function ToggleField(props: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label
      htmlFor={props.id}
      className="flex cursor-pointer items-start gap-3 text-sm text-ink-soft"
    >
      <input
        id={props.id}
        type="checkbox"
        checked={props.checked}
        onChange={(e) => props.onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[#748a6d]"
      />
      <span>{props.label}</span>
    </label>
  );
}
