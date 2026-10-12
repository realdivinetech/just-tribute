import { getSupabase, STORAGE_BUCKETS } from "../lib/supabase";
import { downloadBlob, downloadText } from "../lib/download";
import type { Tribute } from "../lib/types";
import {
  exportRecordDetail,
  programmeFileName,
  type ProgrammeExportOptions,
  type ProgrammeSource,
  type ProgrammeTributeEntry,
} from "../lib/programme";
import { byProgrammeOrder } from "../lib/format";
import { buildProgrammeDocx } from "./docx";
import { buildProgrammePdf } from "./pdf";
import { buildProgrammeText } from "./txt";

/** How long a signed photo URL stays valid while a document is generated. */
const SIGNED_URL_SECONDS = 60 * 10;

export function toProgrammeEntries(tributes: Tribute[]): ProgrammeTributeEntry[] {
  return [...tributes].sort(byProgrammeOrder).map((t) => ({
    referenceNo: t.reference_no,
    fullName: t.full_name,
    tributeTitle: t.tribute_title,
    relationship: t.relationship,
    organisation: t.organisation,
    tributeText: t.tribute_text,
    photoPath: t.photo_path,
    photoUrl: null,
  }));
}

/**
 * Contributor photos live in a private bucket, so each one needs a short-lived
 * signed URL before the exporters can fetch it. A photo that fails to resolve
 * is left null and simply omitted from the document — it never blocks export.
 */
async function resolvePhotoUrls(
  entries: ProgrammeTributeEntry[],
): Promise<ProgrammeTributeEntry[]> {
  const supabase = getSupabase();
  return Promise.all(
    entries.map(async (entry) => {
      if (!entry.photoPath) return entry;
      const { data } = await supabase.storage
        .from(STORAGE_BUCKETS.tributePhotos)
        .createSignedUrl(entry.photoPath, SIGNED_URL_SECONDS);
      return { ...entry, photoUrl: data?.signedUrl ?? null };
    }),
  );
}

async function resolveSourcePhotos(
  source: ProgrammeSource,
): Promise<ProgrammeSource> {
  return { ...source, tributes: await resolvePhotoUrls(source.tributes) };
}

export async function logExport(
  format: "docx" | "pdf" | "txt",
  tributeCount: number,
  options: ProgrammeExportOptions,
  userId: string | null,
): Promise<void> {
  try {
    const supabase = getSupabase();
    await supabase.from("export_logs").insert({
      format,
      tribute_count: tributeCount,
      exported_by: userId,
      detail: exportRecordDetail(options),
    });
  } catch {
    // Export history is a convenience; never block the download on it.
  }
}

export async function downloadDocx(
  source: ProgrammeSource,
  options: ProgrammeExportOptions,
): Promise<void> {
  const resolved = options.includeContributorPhotos
    ? await resolveSourcePhotos(source)
    : source;
  const blob = await buildProgrammeDocx(resolved, options);
  downloadBlob(blob, programmeFileName("docx"));
}

export async function downloadPdf(
  source: ProgrammeSource,
  options: ProgrammeExportOptions,
): Promise<void> {
  const resolved = options.includeContributorPhotos
    ? await resolveSourcePhotos(source)
    : source;
  const doc = await buildProgrammePdf(resolved, options);
  doc.save(programmeFileName("pdf"));
}

export function downloadTxt(
  source: ProgrammeSource,
  options: ProgrammeExportOptions,
): void {
  downloadText(buildProgrammeText(source, options), programmeFileName("txt"));
}
