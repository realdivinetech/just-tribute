export function formatDateLong(value: string | Date | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Split tribute text into non-empty paragraphs, preserving blank-line breaks. */
export function toParagraphs(text: string): string[] {
  return text
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .join(" "),
    )
    .filter(Boolean);
}

export function truncate(value: string, max = 110): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

export function normaliseName(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((part) => {
      const lower = part.toLowerCase();
      if (lower.includes("-")) {
        return lower
          .split("-")
          .map((bit) => bit.charAt(0).toUpperCase() + bit.slice(1))
          .join("-");
      }
      if (part === part.toUpperCase() && part.length > 1) {
        return lower.charAt(0).toUpperCase() + lower.slice(1);
      }
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(" ");
}

export function byProgrammeOrder<T extends { programme_order: number | null }>(
  a: T,
  b: T,
): number {
  const ao = a.programme_order ?? Number.MAX_SAFE_INTEGER;
  const bo = b.programme_order ?? Number.MAX_SAFE_INTEGER;
  if (ao === bo) return 0;
  return ao - bo;
}

/**
 * Build a safe, readable storage filename from an uploaded image's original
 * name, e.g. "Mama with her child (2026).JPG" -> "mama-with-her-child-2026-3f8a2b1c.jpg".
 *
 * Keeps the descriptive part of the name, strips anything unsafe (path
 * separators, punctuation, accents, control characters), and appends a short
 * unique suffix so two people who both upload "photo.jpg" never collide.
 */
export function safeImageFileName(
  originalName: string,
  extension: string,
): string {
  const ext = extension.replace(/^\./, "").toLowerCase() || "jpg";

  const base = originalName
    .replace(/\.[^.]+$/, "") // drop any existing extension
    .normalize("NFKD") // decompose accents so they strip cleanly
    .replace(/[\u0300-\u036f]/g, "") // remove combining marks
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // non-alphanumerics -> single hyphen
    .replace(/^-+|-+$/g, "") // trim leading/trailing hyphens
    .slice(0, 60)
    .replace(/-+$/g, ""); // no trailing hyphen after slicing

  const suffix = (crypto.randomUUID?.() ?? `${Date.now()}`).slice(0, 8);
  return `${base || "image"}-${suffix}.${ext}`;
}
