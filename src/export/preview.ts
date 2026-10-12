import type { ProgrammeTributeEntry, ProgrammeExportOptions, ProgrammeSource } from "../lib/programme";
import { toParagraphs } from "../lib/format";

export interface PreviewBlock {
  kind: "cover-heading" | "cover-subject" | "cover-subtitle" | "cover-meta" | "section-label" | "tribute-title" | "tribute-byline" | "tribute-photo" | "tribute-body" | "tribute-ref" | "spacer";
  text?: string;
  /** Number of blank lines to insert before this block. */
  before?: number;
  /** Number of blank lines to insert after this block. */
  after?: number;
}

export function buildPreviewBlocks(
  source: ProgrammeSource,
  options: ProgrammeExportOptions,
): PreviewBlock[] {
  const blocks: PreviewBlock[] = [];

  blocks.push({ kind: "spacer", before: 3 });
  blocks.push({ kind: "cover-heading", text: source.coverHeading, after: 3 });
  blocks.push({ kind: "cover-subject", text: source.coverSubject, after: 2 });

  if (options.includePortrait && source.portraitUrl) {
    blocks.push({ kind: "cover-meta", text: "⟨ family-approved portrait ⟩", after: 3 });
  }

  blocks.push({ kind: "cover-subtitle", text: "In Loving Memory", after: 1 });
  blocks.push({ kind: "cover-subtitle", text: source.coverSubtitle, after: 4 });
  blocks.push({
    kind: "cover-meta",
    text: `${source.tributes.length} tribute${source.tributes.length === 1 ? "" : "s"} collected by the family`,
    after: 2,
  });

  blocks.push({ kind: "spacer", before: 4 });
  blocks.push({ kind: "section-label", text: "TRIBUTES", after: 1 });
  blocks.push({ kind: "section-label", text: source.coverSubject, after: 4 });

  source.tributes.forEach((entry, index) => {
    if (index > 0 && options.pageBreakBetweenTributes) {
      blocks.push({ kind: "spacer", before: 4 });
      blocks.push({ kind: "cover-meta", text: "— page break —", after: 4 });
    }

    blocks.push({
      kind: "tribute-title",
      text: entry.tributeTitle,
      before: index === 0 ? 0 : 6,
      after: 1,
    });

    if (options.includeContributorPhotos && entry.photoPath) {
      blocks.push({ kind: "tribute-photo", text: "⟨ contributor photo ⟩", after: 2 });
    }

    const byline: string[] = [entry.fullName];
    const parts: string[] = [];
    if (options.includeRelationship) {
      if (entry.relationship) parts.push(entry.relationship);
      if (entry.organisation) parts.push(entry.organisation);
    }
    if (parts.length > 0) byline.push(parts.join(" · "));
    blocks.push({ kind: "tribute-byline", text: byline.join(" — "), after: 3 });

    toParagraphs(entry.tributeText).forEach((paragraph, pIndex, all) => {
      blocks.push({
        kind: "tribute-body",
        text: paragraph,
        after: pIndex === all.length - 1 ? 2 : 1,
      });
    });

    if (options.includeReferenceNumbers) {
      blocks.push({ kind: "tribute-ref", text: `Ref: ${entry.referenceNo}`, after: 2 });
    }
  });

  return blocks;
}

export function estimatePageCount(
  entries: ProgrammeTributeEntry[],
  options: ProgrammeExportOptions,
): number {
  // Rough estimate used only as a guide in the preview header.
  const contentHeightMm = (options.paperSize === "A4" ? 297 : 279.4)
    - options.marginTop
    - options.marginBottom;
  const lineHeightMm = options.bodyFontSize * 0.45 * options.lineSpacing * 0.3528;
  const charsPerLine = Math.max(
    30,
    Math.floor(
      ((options.paperSize === "A4" ? 210 : 215.9)
        - options.marginLeft
        - options.marginRight)
        / (options.bodyFontSize * 0.18),
    ),
  );

  let used = contentHeightMm; // cover
  used += contentHeightMm * 0.35; // section opener

  for (const entry of entries) {
    if (options.pageBreakBetweenTributes) {
      used += contentHeightMm;
    }
    used += lineHeightMm * 3; // title + byline
    const text = entry.tributeText.replace(/\s+/g, " ").trim();
    const lines = Math.ceil(text.length / charsPerLine);
    used += lines * lineHeightMm;
    used += lineHeightMm * 2;
  }

  return Math.max(2, Math.ceil(used / contentHeightMm));
}
