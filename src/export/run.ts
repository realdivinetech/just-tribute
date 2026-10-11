import { getSupabase } from "../lib/supabase";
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

export function toProgrammeEntries(tributes: Tribute[]): ProgrammeTributeEntry[] {
  return [...tributes].sort(byProgrammeOrder).map((t) => ({
    referenceNo: t.reference_no,
    fullName: t.full_name,
    tributeTitle: t.tribute_title,
    relationship: t.relationship,
    organisation: t.organisation,
    tributeText: t.tribute_text,
  }));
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
  const blob = await buildProgrammeDocx(source, options);
  downloadBlob(blob, programmeFileName("docx"));
}

export async function downloadPdf(
  source: ProgrammeSource,
  options: ProgrammeExportOptions,
): Promise<void> {
  const doc = await buildProgrammePdf(source, options);
  doc.save(programmeFileName("pdf"));
}

export function downloadTxt(
  source: ProgrammeSource,
  options: ProgrammeExportOptions,
): void {
  downloadText(buildProgrammeText(source, options), programmeFileName("txt"));
}
