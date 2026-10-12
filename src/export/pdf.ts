import { jsPDF } from "jspdf";
import type {
  ProgrammeExportOptions,
  ProgrammeSource,
  ProgrammeTributeEntry,
} from "../lib/programme";
import { toParagraphs } from "../lib/format";

type PdfFont = "times" | "helvetica" | "courier";

/**
 * Times is used for the printed programme — it is universally available in
 * every PDF reader and suits a memorial booklet.
 */
const BODY_FONT: PdfFont = "times";

interface Writer {
  doc: jsPDF;
  options: ProgrammeExportOptions;
  pageW: number;
  pageH: number;
  contentW: number;
  y: number;
}

function newWriter(doc: jsPDF, options: ProgrammeExportOptions): Writer {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  return {
    doc,
    options,
    pageW,
    pageH,
    contentW: pageW - options.marginLeft - options.marginRight,
    y: options.marginTop,
  };
}

function bottomLimit(w: Writer): number {
  return w.pageH - w.options.marginBottom;
}

function ensureRoom(w: Writer, needed: number): void {
  if (w.y + needed > bottomLimit(w)) {
    w.doc.addPage();
    w.y = w.options.marginTop;
  }
}

function writeCentered(
  w: Writer,
  text: string,
  size: number,
  style: "normal" | "bold" | "italic" = "normal",
  tracking = 0,
): void {
  const { doc } = w;
  doc.setFont(BODY_FONT, style);
  doc.setFontSize(size);
  const lines = doc.splitTextToSize(text, w.contentW) as string[];
  const lineHeight = size * 0.5;
  lines.forEach((line) => {
    ensureRoom(w, lineHeight);
    const rendered =
      tracking > 0 ? line.split("").join(" ".repeat(tracking)) : line;
    doc.text(rendered, w.pageW / 2, w.y, { align: "center" });
    w.y += lineHeight;
  });
}

function writeJustified(w: Writer, text: string): void {
  const { doc, options } = w;
  doc.setFont(BODY_FONT, "normal");
  doc.setFontSize(options.bodyFontSize);
  const lines = doc.splitTextToSize(text, w.contentW) as string[];
  const lineHeight = options.bodyFontSize * 0.45 * options.lineSpacing;
  lines.forEach((line) => {
    ensureRoom(w, lineHeight);
    doc.text(line, options.marginLeft, w.y);
    w.y += lineHeight;
  });
}

function horizontalRule(w: Writer, colour: [number, number, number], inset = 15): void {
  const { doc } = w;
  doc.setDrawColor(colour[0], colour[1], colour[2]);
  doc.setLineWidth(0.3);
  doc.line(
    w.options.marginLeft + inset,
    w.y,
    w.pageW - w.options.marginRight - inset,
    w.y,
  );
}

function writeCover(w: Writer, source: ProgrammeSource): void {
  const { options } = w;
  w.y = options.marginTop + 14;

  writeCentered(w, source.coverHeading, 11, "bold", 1);
  w.y += 6;
  writeCentered(w, source.coverSubject, 24, "bold");
  w.y += 4;
  horizontalRule(w, [0xb0, 0x8d, 0x4f], 18);
  w.y += 16;
}

async function writeCoverPortrait(w: Writer, source: ProgrammeSource): Promise<void> {
  if (!w.options.includePortrait || !source.portraitUrl) return;
  const img = await loadImageData(source.portraitUrl);
  if (!img) return;

  const maxH = 78;
  const maxW = w.contentW * 0.5;
  const scale = Math.min(1, maxH / img.h, maxW / img.w);
  const drawW = img.w * scale;
  const drawH = img.h * scale;

  ensureRoom(w, drawH + 14);
  w.doc.addImage(img.data, img.format, w.pageW / 2 - drawW / 2, w.y, drawW, drawH);
  w.y += drawH + 14;
}

function writeCoverFooter(w: Writer, source: ProgrammeSource): void {
  writeCentered(w, "In Loving Memory", 13, "italic");
  w.y += 2;
  writeCentered(w, source.coverSubtitle, 15, "bold");
  w.y += 18;
  writeCentered(
    w,
    `${source.tributes.length} tribute${source.tributes.length === 1 ? "" : "s"} collected by the family`,
    10,
    "italic",
  );
}

function writeSectionOpening(w: Writer, source: ProgrammeSource): void {
  w.doc.addPage();
  w.y = w.options.marginTop;
  writeCentered(w, "TRIBUTES", 10, "bold", 2);
  w.y += 2;
  writeCentered(w, source.coverSubject, 11, "bold");
  w.y += 3;
  horizontalRule(w, [0xd9, 0xc4, 0x8f], 22);
  w.y += 14;
}

/** Largest contributor photo footprint, in millimetres. */
const CONTRIBUTOR_MAX_W_MM = 38;
const CONTRIBUTOR_MAX_H_MM = 48;

function writeTribute(
  w: Writer,
  entry: ProgrammeTributeEntry,
  options: ProgrammeExportOptions,
  contributorPhoto: { data: string; format: "JPEG" | "PNG"; w: number; h: number } | null,
): void {
  const { doc } = w;

  if (options.pageBreakBetweenTributes) {
    doc.addPage();
    w.y = options.marginTop + 4;
  }

  if (contributorPhoto) {
    const scale = Math.min(
      1,
      CONTRIBUTOR_MAX_W_MM / contributorPhoto.w,
      CONTRIBUTOR_MAX_H_MM / contributorPhoto.h,
    );
    const drawW = contributorPhoto.w * scale;
    const drawH = contributorPhoto.h * scale;
    ensureRoom(w, drawH + 6);
    doc.addImage(
      contributorPhoto.data,
      contributorPhoto.format,
      w.pageW / 2 - drawW / 2,
      w.y,
      drawW,
      drawH,
    );
    w.y += drawH + 6;
  }

  writeCentered(w, entry.tributeTitle, 14, "bold");
  w.y += 1;

  const byline: string[] = [entry.fullName];
  const attribution: string[] = [];
  if (options.includeRelationship) {
    if (entry.relationship) attribution.push(entry.relationship);
    if (entry.organisation) attribution.push(entry.organisation);
  }
  if (attribution.length > 0) byline.push(attribution.join(" · "));
  writeCentered(w, byline.join(" — "), 10.5, "italic");
  w.y += 4;

  const paragraphs = toParagraphs(entry.tributeText);
  paragraphs.forEach((block, index) => {
    writeJustified(w, block);
    if (index < paragraphs.length - 1) {
      w.y += options.bodyFontSize * 0.3;
    }
  });

  if (options.includeReferenceNumbers) {
    w.y += 3;
    doc.setFont(BODY_FONT, "normal");
    doc.setFontSize(8);
    doc.setTextColor(0x8b, 0x80, 0x79);
    doc.text(`Ref: ${entry.referenceNo}`, w.pageW - options.marginRight, w.y, {
      align: "right",
    });
    doc.setTextColor(0x2b, 0x24, 0x20);
    w.y += 4;
  }

  w.y += 10;
}

function stampPageNumbers(w: Writer): void {
  const { doc, options } = w;
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i += 1) {
    doc.setPage(i);
    doc.setFont(BODY_FONT, "normal");
    doc.setFontSize(9);
    doc.setTextColor(0x8b, 0x80, 0x79);
    doc.text(`Page ${i} of ${total}`, w.pageW / 2, w.pageH - options.marginBottom / 2, {
      align: "center",
    });
  }
  doc.setTextColor(0x2b, 0x24, 0x20);
}

export async function buildProgrammePdf(
  source: ProgrammeSource,
  options: ProgrammeExportOptions,
): Promise<jsPDF> {
  const format = options.paperSize === "Letter" ? "letter" : "a4";
  const doc = new jsPDF({ unit: "mm", format, orientation: "portrait" });
  const w = newWriter(doc, options);

  writeCover(w, source);
  await writeCoverPortrait(w, source);
  w.y += 2;
  writeCoverFooter(w, source);

  // Contributor photos: the caller has already resolved entry.photoUrl to a
  // signed URL. Any that fail to load are skipped, never blocking the export.
  const contributorPhotos = new Map<
    string,
    { data: string; format: "JPEG" | "PNG"; w: number; h: number }
  >();
  if (options.includeContributorPhotos) {
    const withPhotos = source.tributes.filter((e) => e.photoUrl);
    const loaded = await Promise.all(
      withPhotos.map(async (e) => ({
        ref: e.referenceNo,
        img: await loadImageData(e.photoUrl as string),
      })),
    );
    for (const { ref, img } of loaded) {
      if (img) contributorPhotos.set(ref, img);
    }
  }

  if (source.tributes.length > 0) {
    writeSectionOpening(w, source);
    source.tributes.forEach((entry) =>
      writeTribute(w, entry, options, contributorPhotos.get(entry.referenceNo) ?? null),
    );
  }

  stampPageNumbers(w);
  return doc;
}

async function loadImageData(
  url: string,
): Promise<{ data: string; format: "JPEG" | "PNG"; w: number; h: number } | null> {
  try {
    const response = await fetch(url, { mode: "cors" });
    if (!response.ok) return null;
    const blob = await response.blob();

    if (blob.type === "image/png") {
      const bitmap = await createImageBitmap(blob);
      const dims = { w: bitmap.width, h: bitmap.height };
      bitmap.close();
      const data = await blobToDataUrl(blob);
      return { data, format: "PNG", ...dims };
    }

    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0);
    const dims = { w: bitmap.width, h: bitmap.height };
    bitmap.close();

    const jpegBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.9),
    );
    if (!jpegBlob) return null;
    const data = await blobToDataUrl(jpegBlob);
    return { data, format: "JPEG", ...dims };
  } catch {
    return null;
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
