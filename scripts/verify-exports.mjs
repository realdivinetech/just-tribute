// Verifies the PDF and TXT exporters end-to-end using the same content model.
// The real TypeScript source is bundled by esbuild first, so this test
// exercises the shipped code rather than a copy of it.
import { build } from "esbuild";
import { pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";
import { installBrowserStubs, JPEG_DATA_URL } from "./browser-stubs.mjs";

await build({
  entryPoints: ["src/export/txt.ts", "src/export/pdf.ts"],
  bundle: true,
  format: "esm",
  platform: "neutral",
  outdir: "dist/bundle",
  outExtension: { ".js": ".mjs" },
  // jsPDF ships optional image/html helpers we never call. Skipping them keeps
  // this verification script free of extra installs.
  external: ["html2canvas", "canvg", "fast-png", "stackblur-canvas", "raf", "performance-now"],
  logLevel: "silent",
});

// The contributor-photo path fetches + decodes images, which needs a browser.
// Stubs are installed after the bundle is built but before it is imported, so
// the shipped code runs unchanged in Node.
installBrowserStubs();

const { buildProgrammeText } = await import(
  pathToFileURL(path.resolve("dist/bundle/txt.mjs")).href
);
const { buildProgrammePdf } = await import(
  pathToFileURL(path.resolve("dist/bundle/pdf.mjs")).href
);

const source = {
  coverHeading: "TRIBUTES IN LOVING MEMORY OF",
  coverSubject: "MAMA LYDIA ADERONKE ABIKE OJO (NÉE ARIYIBI)",
  coverSubtitle: "17 – 18 December 2026",
  portraitUrl: null,
  tributes: [
    {
      referenceNo: "TRB-261011-ABC12",
      fullName: "Adewale Ojo",
      tributeTitle: "A Mother to Us All",
      relationship: "Eldest son",
      organisation: null,
      tributeText:
        "Mama taught us that patience is a form of love.\n\nEvery evening she would sit with us and ask about our day. She remembered every detail, even when we thought she had forgotten.\n\nWe will miss her more than words can hold.",
    },
    {
      referenceNo: "TRB-261011-DEF34",
      fullName: "Grace Adeyemi",
      tributeTitle: "Thank You, Mama",
      relationship: "Neighbour",
      organisation: "St. Mary's Women's Guild",
      tributeText:
        "For thirty years Mama was the first person at any neighbour's door, whether the news was glad or sad. Her presence was a comfort all of its own.",
    },
  ],
};

const options = {
  paperSize: "A4",
  marginTop: 25,
  marginBottom: 25,
  marginLeft: 22,
  marginRight: 22,
  bodyFontSize: 11.5,
  lineSpacing: 1.5,
  pageBreakBetweenTributes: false,
  includePortrait: true,
  includeRelationship: true,
  includeReferenceNumbers: false,
};

// ---- TXT ------------------------------------------------------------------
const txt = buildProgrammeText(source, options);

const txtChecks = {
  "cover heading present": txt.includes("TRIBUTES IN LOVING MEMORY OF"),
  "subject present": txt.includes("MAMA LYDIA ADERONKE ABIKE OJO (NÉE ARIYIBI)"),
  "burial dates present": txt.includes("17 – 18 December 2026"),
  "first contributor name": txt.includes("Adewale Ojo"),
  "first relationship shown": txt.includes("Eldest son"),
  "second organisation shown": txt.includes("St. Mary's Women's Guild"),
  "both tribute titles": txt.includes("A MOTHER TO US ALL") && txt.includes("THANK YOU, MAMA"),
  "paragraph breaks preserved": txt.includes("\n\n"),
  "no reference numbers by default": !txt.includes("TRB-"),
  "footer line present": txt.includes("Compiled by the family"),
};

// With reference numbers on
const txtWithRefs = buildProgrammeText(source, { ...options, includeReferenceNumbers: true });
txtChecks["reference numbers appear when enabled"] = txtWithRefs.includes("TRB-261011-ABC12");

fs.writeFileSync("dist/smoke-test.txt", txt, "utf8");

// ---- PDF ------------------------------------------------------------------
// portraitUrl is null so the exporter never touches the DOM; this runs clean in Node.
const pdfDoc = await buildProgrammePdf(source, options);
const pages = pdfDoc.getNumberOfPages();
const output = Buffer.from(pdfDoc.output("arraybuffer"));

// jsPDF reports page size in the unit passed to the constructor (mm here).
const pdfChecks = {
  "PDF signature is %PDF": output.slice(0, 5).toString() === "%PDF-",
  "PDF is non-trivial size": output.length > 1000,
  "cover + tributes span pages": pages >= 2,
  "A4 width is 210mm": Math.abs(pdfDoc.internal.pageSize.getWidth() - 210) < 0.5,
  "A4 height is 297mm": Math.abs(pdfDoc.internal.pageSize.getHeight() - 297) < 0.5,
  "page numbers stamped": output.toString("latin1").includes("Page 1 of"),
};

fs.writeFileSync("dist/smoke-test.pdf", output);

// ---- Page-break-per-tribute option ----------------------------------------
const splitDoc = await buildProgrammePdf(source, {
  ...options,
  pageBreakBetweenTributes: true,
});
pdfChecks["page break per tribute adds pages"] =
  splitDoc.getNumberOfPages() > pages;

// ---- Letter paper size ----------------------------------------------------
const letterDoc = await buildProgrammePdf(source, { ...options, paperSize: "Letter" });
const letterW = letterDoc.internal.pageSize.getWidth();
pdfChecks["Letter width is 215.9mm"] = Math.abs(letterW - 215.9) < 0.5;

// ---- Contributor photos (PDF) --------------------------------------------
// A tribute carrying a photoUrl should embed a real image in the PDF.
const photoSource = {
  ...source,
  tributes: source.tributes.map((t, i) => ({
    ...t,
    photoPath: i === 0 ? "pending/test.jpg" : null,
    photoUrl: i === 0 ? JPEG_DATA_URL : null,
  })),
};

const photoDocPdf = await buildProgrammePdf(photoSource, {
  ...options,
  includeContributorPhotos: true,
});
const photoPdfBytes = Buffer.from(photoDocPdf.output("arraybuffer"));
// jsPDF embeds each raster image as a /Subtype /Image XObject.
const imageObjectCount = (photoPdfBytes.toString("latin1").match(/\/Subtype\s*\/Image/g) || [])
  .length;
pdfChecks["contributor photo embedded in PDF"] = imageObjectCount === 1;
pdfChecks["PDF with photo still valid"] = photoPdfBytes.slice(0, 5).toString() === "%PDF-";
// A photo takes vertical space, so the PDF must be at least as tall in content.
pdfChecks["PDF with photo not smaller than without"] = photoPdfBytes.length > output.length;

// Switching the option off omits the image entirely.
const noPhotoPdf = await buildProgrammePdf(photoSource, {
  ...options,
  includeContributorPhotos: false,
});
const noPhotoBytes = Buffer.from(noPhotoPdf.output("arraybuffer"));
const noPhotoImageCount = (noPhotoBytes.toString("latin1").match(/\/Subtype\s*\/Image/g) || [])
  .length;
pdfChecks["contributor photo omitted when option off"] = noPhotoImageCount === 0;

// A photo that fails to load must not break the export.
const brokenPdfSource = {
  ...source,
  tributes: source.tributes.map((t, i) => ({
    ...t,
    photoPath: i === 0 ? "pending/gone.jpg" : null,
    photoUrl: i === 0 ? "http://127.0.0.1:9/unreachable.jpg" : null,
  })),
};
const brokenPdfDoc = await buildProgrammePdf(brokenPdfSource, {
  ...options,
  includeContributorPhotos: true,
});
const brokenPdfBytes = Buffer.from(brokenPdfDoc.output("arraybuffer"));
pdfChecks["broken photo still yields valid PDF"] =
  brokenPdfBytes.slice(0, 5).toString() === "%PDF-" &&
  brokenPdfBytes.toString("latin1").includes("A Mother to Us All");

// ---- Report ---------------------------------------------------------------
let failed = 0;
for (const [label, ok] of Object.entries({ ...txtChecks, ...pdfChecks })) {
  console.log((ok ? "PASS" : "FAIL") + "  " + label);
  if (!ok) failed += 1;
}
const total = Object.keys(txtChecks).length + Object.keys(pdfChecks).length;
console.log("\n" + (total - failed) + "/" + total + " checks passed");
console.log("txt bytes:", Buffer.byteLength(txt), "| pdf pages:", pages, "| letter width pt:", letterW.toFixed(2));
process.exit(failed ? 1 : 0);
