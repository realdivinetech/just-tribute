export type PaperSize = "A4" | "Letter";

export interface ProgrammeExportOptions {
  paperSize: PaperSize;
  /** All values in millimetres. */
  marginTop: number;
  marginBottom: number;
  marginLeft: number;
  marginRight: number;
  bodyFontSize: number;
  /** 1 = single, 1.15, 1.5, 2 = double. */
  lineSpacing: number;
  pageBreakBetweenTributes: boolean;
  includePortrait: boolean;
  /** Embed the contributor's own uploaded photo beside their tribute. */
  includeContributorPhotos: boolean;
  includeRelationship: boolean;
  includeReferenceNumbers: boolean;
}

export interface ProgrammeTributeEntry {
  referenceNo: string;
  fullName: string;
  tributeTitle: string;
  relationship: string | null;
  organisation: string | null;
  tributeText: string;
  /** Storage path in the private tribute-photos bucket (pending/…). */
  photoPath?: string | null;
  /** Resolved signed URL, filled in just before export. */
  photoUrl?: string | null;
  portraitUrl?: string | null;
}

export interface ProgrammeSource {
  coverHeading: string;
  coverSubject: string;
  coverSubtitle: string;
  portraitUrl: string | null;
  tributes: ProgrammeTributeEntry[];
}

export const DEFAULT_EXPORT_OPTIONS: ProgrammeExportOptions = {
  paperSize: "A4",
  marginTop: 25,
  marginBottom: 25,
  marginLeft: 22,
  marginRight: 22,
  bodyFontSize: 11.5,
  lineSpacing: 1.5,
  pageBreakBetweenTributes: false,
  includePortrait: true,
  includeContributorPhotos: true,
  includeRelationship: true,
  includeReferenceNumbers: false,
};

export const PAPER_DIMENSIONS_MM: Record<PaperSize, { w: number; h: number }> = {
  A4: { w: 210, h: 297 },
  Letter: { w: 215.9, h: 279.4 },
};

export function programmeFileName(
  kind: "docx" | "pdf" | "txt",
  date = new Date(),
): string {
  const stamp = date.toISOString().slice(0, 10);
  return `tributes-mama-aderonke-${stamp}.${kind}`;
}

export function exportRecordDetail(options: ProgrammeExportOptions) {
  return {
    paperSize: options.paperSize,
    marginsMm: {
      top: options.marginTop,
      right: options.marginRight,
      bottom: options.marginBottom,
      left: options.marginLeft,
    },
    bodyFontSize: options.bodyFontSize,
    lineSpacing: options.lineSpacing,
    pageBreakBetweenTributes: options.pageBreakBetweenTributes,
  };
}
