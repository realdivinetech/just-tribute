import type {
  ProgrammeExportOptions,
  ProgrammeSource,
  ProgrammeTributeEntry,
} from "../lib/programme";
import { toParagraphs } from "../lib/format";

const RULE = "─".repeat(64);
const THIN_RULE = "·".repeat(64);

function attribution(entry: ProgrammeTributeEntry, options: ProgrammeExportOptions): string {
  const parts: string[] = [];
  if (options.includeRelationship) {
    if (entry.relationship) parts.push(entry.relationship);
    if (entry.organisation) parts.push(entry.organisation);
  }
  return parts.join(" · ");
}

/**
 * Plain-text export — the safe backup format. Always generated as UTF-8 and
 * kept intentionally free of private contact details.
 */
export function buildProgrammeText(
  source: ProgrammeSource,
  options: ProgrammeExportOptions,
): string {
  const out: string[] = [];

  out.push(source.coverHeading);
  out.push(source.coverSubject);
  out.push(source.coverSubtitle);
  out.push("");
  out.push("IN LOVING MEMORY");
  out.push(RULE);
  out.push("");

  source.tributes.forEach((entry, index) => {
    out.push(`${index + 1}. ${entry.tributeTitle.toUpperCase()}`);
    out.push(THIN_RULE);

    const byline = [entry.fullName, attribution(entry, options)].filter(Boolean);
    out.push(byline.join(" — "));
    out.push("");

    toParagraphs(entry.tributeText).forEach((block) => {
      out.push(wrapText(block, 78));
      out.push("");
    });

    if (options.includeReferenceNumbers) {
      out.push(`Ref: ${entry.referenceNo}`);
      out.push("");
    }

    out.push(RULE);
    out.push("");
  });

  out.push(
    `Compiled by the family — ${source.tributes.length} tribute${source.tributes.length === 1 ? "" : "s"}.`,
  );

  return out.join("\n");
}

function wrapText(text: string, width: number): string {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if (current.length === 0) {
      current = word;
    } else if (`${current} ${word}`.length <= width) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.join("\n");
}
