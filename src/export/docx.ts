import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  LineRuleType,
  PageNumber,
  Packer,
  Paragraph,
  TextRun,
  convertMillimetersToTwip,
} from "docx";
import type {
  ProgrammeExportOptions,
  ProgrammeSource,
  ProgrammeTributeEntry,
} from "../lib/programme";
import { PAPER_DIMENSIONS_MM } from "../lib/programme";
import { toParagraphs } from "../lib/format";
import { loadPortraitJpeg, type PortraitBytes } from "./image";

const SERIF = "Georgia";

function halfPoints(pt: number): number {
  return Math.round(pt * 2);
}

function bodyLineTwips(lineSpacing: number): number {
  return Math.round(lineSpacing * 240);
}

function spacer(size: number): Paragraph {
  return new Paragraph({ children: [new TextRun({ text: "" })], spacing: { after: size * 20 } });
}

function coverSection(
  source: ProgrammeSource,
  options: ProgrammeExportOptions,
  portraitBytes: Uint8Array | null,
  portraitExt: "png" | "jpg",
) {
  const dims = PAPER_DIMENSIONS_MM[options.paperSize];
  const children: Paragraph[] = [];

  children.push(spacer(18));

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: source.coverHeading,
          font: SERIF,
          size: halfPoints(13),
          bold: true,
          characterSpacing: 60,
        }),
      ],
    }),
  );

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 320 },
      border: {
        bottom: {
          style: BorderStyle.SINGLE,
          size: 8,
          color: "8A6A30",
          space: 8,
        },
      },
      children: [
        new TextRun({
          text: source.coverSubject,
          font: SERIF,
          size: halfPoints(30),
          bold: true,
        }),
      ],
    }),
  );

  if (options.includePortrait && portraitBytes) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 200, after: 200 },
        children: [
          new ImageRun({
            type: portraitExt,
            data: portraitBytes,
            transformation: { width: 200, height: 250 },
          }),
        ],
      }),
    );
  }

  children.push(spacer(10));

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: "In Loving Memory",
          font: SERIF,
          size: halfPoints(15),
          italics: true,
        }),
      ],
    }),
  );

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: source.coverSubtitle,
          font: SERIF,
          size: halfPoints(16),
          bold: true,
        }),
      ],
    }),
  );

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 300 },
      children: [
        new TextRun({
          text: `${source.tributes.length} tribute${source.tributes.length === 1 ? "" : "s"} collected by the family`,
          font: SERIF,
          size: halfPoints(10.5),
          color: "5B5049",
        }),
      ],
    }),
  );

  return {
    properties: {
      page: {
        size: {
          width: convertMillimetersToTwip(dims.w),
          height: convertMillimetersToTwip(dims.h),
        },
        margin: {
          top: convertMillimetersToTwip(options.marginTop),
          right: convertMillimetersToTwip(options.marginRight),
          bottom: convertMillimetersToTwip(options.marginBottom),
          left: convertMillimetersToTwip(options.marginLeft),
        },
      },
    },
    children,
  };
}

function attributionLine(entry: ProgrammeTributeEntry, options: ProgrammeExportOptions): string[] {
  const parts: string[] = [];
  if (options.includeRelationship) {
    if (entry.relationship) parts.push(entry.relationship);
    if (entry.organisation) parts.push(entry.organisation);
  }
  return parts;
}

/** Largest contributor photo footprint, in pixels (docx uses px at 96dpi). */
const CONTRIBUTOR_MAX_W = 150;
const CONTRIBUTOR_MAX_H = 190;

function fitWithin(
  width: number,
  height: number,
  maxW: number,
  maxH: number,
): { width: number; height: number } {
  if (!width || !height) return { width: maxW, height: maxH };
  const scale = Math.min(maxW / width, maxH / height, 1);
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

function tributeParagraphs(
  entry: ProgrammeTributeEntry,
  options: ProgrammeExportOptions,
  isFirst: boolean,
  contributorPhoto?: PortraitBytes | null,
): Paragraph[] {
  const out: Paragraph[] = [];

  if (!isFirst && options.pageBreakBetweenTributes) {
    out.push(
      new Paragraph({
        children: [new TextRun({ text: "" }), new TextRun({ break: 1 })],
        pageBreakBefore: true,
        spacing: { after: 0 },
      }),
    );
  }

  if (contributorPhoto) {
    const fitted = fitWithin(
      contributorPhoto.width,
      contributorPhoto.height,
      CONTRIBUTOR_MAX_W,
      CONTRIBUTOR_MAX_H,
    );
    out.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: isFirst ? 0 : 360, after: 200 },
        keepNext: true,
        children: [
          new ImageRun({
            type: contributorPhoto.ext,
            data: contributorPhoto.data,
            transformation: fitted,
          }),
        ],
      }),
    );
  }

  out.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER,
      // The photo (when present) already carries the inter-tribute gap.
      spacing: {
        before: contributorPhoto || isFirst ? 0 : 360,
        after: 120,
      },
      keepNext: true,
      children: [
        new TextRun({
          text: entry.tributeTitle,
          font: SERIF,
          size: halfPoints(15),
          bold: true,
          color: "4B121B",
        }),
      ],
    }),
  );

  const bylineParts = [entry.fullName];
  const attribution = attributionLine(entry, options);
  if (attribution.length > 0) bylineParts.push(attribution.join(" · "));

  out.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      keepNext: true,
      children: [
        new TextRun({
          text: bylineParts.join(" — "),
          font: SERIF,
          size: halfPoints(11.5),
          italics: true,
          color: "5B5049",
        }),
      ],
    }),
  );

  const paragraphs = toParagraphs(entry.tributeText);
  paragraphs.forEach((block, index) => {
    out.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: {
          line: bodyLineTwips(options.lineSpacing),
          lineRule: LineRuleType.AUTO,
          after: index === paragraphs.length - 1 ? 240 : 120,
        },
        children: [
          new TextRun({
            text: block,
            font: SERIF,
            size: halfPoints(options.bodyFontSize),
          }),
        ],
      }),
    );
  });

  if (options.includeReferenceNumbers) {
    out.push(
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { after: 120 },
        children: [
          new TextRun({
            text: `Ref: ${entry.referenceNo}`,
            font: SERIF,
            size: halfPoints(9),
            color: "8B8079",
          }),
        ],
      }),
    );
  }

  return out;
}

function pageNumberFooter(): Footer {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120 },
        children: [
          new TextRun({
            font: SERIF,
            size: halfPoints(9),
            color: "8B8079",
            children: ["Page ", PageNumber.CURRENT, " of ", PageNumber.TOTAL_PAGES],
          }),
        ],
      }),
    ],
  });
}

export async function buildProgrammeDocx(
  source: ProgrammeSource,
  options: ProgrammeExportOptions,
): Promise<Blob> {
  const dims = PAPER_DIMENSIONS_MM[options.paperSize];

  let portraitBytes: Uint8Array | null = null;
  let portraitExt: "png" | "jpg" = "jpg";
  if (options.includePortrait && source.portraitUrl) {
    const loaded = await loadPortraitJpeg(source.portraitUrl);
    if (loaded) {
      portraitBytes = loaded.data;
      portraitExt = loaded.ext;
    }
  }

  // Contributor photos live in a private bucket; the caller has already
  // resolved each entry.photoUrl to a signed URL. A photo that fails to load
  // is simply omitted — it never blocks the rest of the document.
  const contributorPhotos = new Map<string, PortraitBytes>();
  if (options.includeContributorPhotos) {
    const withPhotos = source.tributes.filter((e) => e.photoUrl);
    const loaded = await Promise.all(
      withPhotos.map(async (e) => ({
        ref: e.referenceNo,
        img: await loadPortraitJpeg(e.photoUrl as string),
      })),
    );
    for (const { ref, img } of loaded) {
      if (img) contributorPhotos.set(ref, img);
    }
  }

  const bodyChildren: Paragraph[] = [];

  bodyChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: "TRIBUTES",
          font: SERIF,
          size: halfPoints(11),
          bold: true,
          characterSpacing: 120,
          color: "8A6A30",
        }),
      ],
    }),
  );

  bodyChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 420 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 6, color: "D9C48F", space: 6 },
      },
      children: [
        new TextRun({
          text: source.coverSubject,
          font: SERIF,
          size: halfPoints(12),
          bold: true,
          color: "4B121B",
        }),
      ],
    }),
  );

  source.tributes.forEach((entry, index) => {
    bodyChildren.push(
      ...tributeParagraphs(
        entry,
        options,
        index === 0,
        contributorPhotos.get(entry.referenceNo) ?? null,
      ),
    );
  });

  const doc = new Document({
    creator: "Family Tribute Collection",
    title: `Tributes — ${source.coverSubject}`,
    description: "Compiled tributes for the burial programme.",
    styles: {
      default: {
        document: {
          run: { font: SERIF, size: halfPoints(options.bodyFontSize) },
        },
      },
    },
    sections: [
      coverSection(source, options, portraitBytes, portraitExt),
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(dims.w),
              height: convertMillimetersToTwip(dims.h),
            },
            margin: {
              top: convertMillimetersToTwip(options.marginTop),
              right: convertMillimetersToTwip(options.marginRight),
              bottom: convertMillimetersToTwip(options.marginBottom),
              left: convertMillimetersToTwip(options.marginLeft),
            },
            pageNumbers: { start: 1 },
          },
        },
        footers: { default: pageNumberFooter() },
        children: bodyChildren,
      },
    ],
  });

  return Packer.toBlob(doc);
}
