// Verifies the DOCX exporter end-to-end against the same content model the
// other export checks use, so all three formats are covered by real code.
import { build } from "esbuild";
import { pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";
import JSZip from "jszip";
import { installBrowserStubs, JPEG_DATA_URL, bitmapSize } from "./browser-stubs.mjs";

await build({
  entryPoints: ["src/export/docx.ts"],
  bundle: true,
  format: "esm",
  platform: "neutral",
  outdir: "dist/bundle",
  outExtension: { ".js": ".mjs" },
  external: ["html2canvas", "canvg", "fast-png", "stackblur-canvas", "raf", "performance-now"],
  logLevel: "silent",
});

// The contributor-photo path fetches + decodes images, which needs a browser.
// Stubs are installed after the bundle is built but before it is imported, so
// the shipped code runs unchanged in Node.
installBrowserStubs();

const { buildProgrammeDocx } = await import(
  pathToFileURL(path.resolve("dist/bundle/docx.mjs")).href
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

const blob = await buildProgrammeDocx(source, options);
const buffer = Buffer.from(await blob.arrayBuffer());
fs.writeFileSync("dist/tributes-sample.docx", buffer);

const zip = await JSZip.loadAsync(buffer);
const doc = await zip.file("word/document.xml").async("string");
const styles = await zip.file("word/styles.xml").async("string");
const footName = Object.keys(zip.files).find((n) => /word\/footer\d*\.xml$/.test(n));
const foot = footName ? await zip.file(footName).async("string") : "(no footer)";

const checks = {
  "file is a real zip (PK header)": buffer.slice(0, 2).toString() === "PK",
  "has document.xml": Boolean(zip.file("word/document.xml")),
  "has styles.xml": Boolean(zip.file("word/styles.xml")),
  "PAGE field in footer": /PAGE/.test(foot),
  "NUMPAGES field in footer": /NUMPAGES/.test(foot),
  "page numbering restarts at 1": /pgNumType[^>]*start="1"/.test(doc),
  "A4 width 11905 twips": /w:w="11905"/.test(doc),
  "A4 height 16837 twips": /w:h="16837"/.test(doc),
  "cover heading present": doc.includes("TRIBUTES IN LOVING MEMORY OF"),
  "Mama's name on cover": doc.includes("MAMA LYDIA ADERONKE ABIKE OJO (NÉE ARIYIBI)"),
  "burial dates present": doc.includes("17 – 18 December 2026"),
  "both tribute titles present":
    doc.includes("A Mother to Us All") && doc.includes("Thank You, Mama"),
  "both contributor names present":
    doc.includes("Adewale Ojo") && doc.includes("Grace Adeyemi"),
  "relationship shown": doc.includes("Eldest son"),
  // docx escapes the apostrophe as &apos;, so accept either form.
  "organisation shown":
    doc.includes("St. Mary&apos;s Women&apos;s Guild") ||
    doc.includes("St. Mary's Women's Guild"),
  "paragraph breaks preserved as separate paragraphs": (doc.match(/<w:p[ >]/g) || []).length >= 12,
  "1.5 line spacing (360)": /w:line="360"/.test(doc),
  "justified body text": /w:val="both"/.test(doc),
  "Georgia body font in docDefaults": /w:ascii="Georgia"/.test(styles),
  "25mm top margin (1417 twips)": /w:top="1417"/.test(doc),
  "two sections (cover + body)": (doc.match(/<w:sectPr/g) || []).length === 2,
  "no reference numbers by default": !doc.includes("TRB-"),
};

// Reference numbers appear when the option is switched on.
const withRefsBlob = await buildProgrammeDocx(source, {
  ...options,
  includeReferenceNumbers: true,
});
const withRefsZip = await JSZip.loadAsync(Buffer.from(await withRefsBlob.arrayBuffer()));
const withRefsDoc = await withRefsZip.file("word/document.xml").async("string");
checks["reference numbers appear when enabled"] = withRefsDoc.includes("TRB-261011-ABC12");

// A new page per tribute increases the section content substantially.
const splitBlob = await buildProgrammeDocx(source, {
  ...options,
  pageBreakBetweenTributes: true,
});
const splitZip = await JSZip.loadAsync(Buffer.from(await splitBlob.arrayBuffer()));
const splitDoc = await splitZip.file("word/document.xml").async("string");
checks["page break per tribute emits page breaks"] =
  (splitDoc.match(/w:pageBreakBefore/g) || []).length >= 1;

// Letter paper size.
const letterBlob = await buildProgrammeDocx(source, { ...options, paperSize: "Letter" });
const letterZip = await JSZip.loadAsync(Buffer.from(await letterBlob.arrayBuffer()));
const letterDoc = await letterZip.file("word/document.xml").async("string");
checks["Letter width 12240 twips"] = /w:w="12240"/.test(letterDoc);

// ---- Contributor photos ---------------------------------------------------
// A tribute carrying a photoUrl should embed a real image in the package.
const photoSource = {
  ...source,
  tributes: source.tributes.map((t, i) => ({
    ...t,
    photoPath: i === 0 ? "pending/test.jpg" : null,
    photoUrl: i === 0 ? JPEG_DATA_URL : null,
  })),
};

const photoBlob = await buildProgrammeDocx(photoSource, {
  ...options,
  includeContributorPhotos: true,
});
const photoZip = await JSZip.loadAsync(Buffer.from(await photoBlob.arrayBuffer()));
// zip.files also lists directory entries (trailing slash), so filter to files.
const mediaNames = Object.keys(photoZip.files).filter(
  (n) => n.startsWith("word/media/") && !photoZip.files[n].dir,
);
checks["contributor photo embedded as media file"] = mediaNames.length === 1;
checks["embedded media is a real jpeg part"] =
  mediaNames.length === 1 && /jpe?g$/.test(mediaNames[0]);

// The photo is scaled to fit, not rendered at full size.
const photoDocXml = await photoZip.file("word/document.xml").async("string");
const extentMatch = photoDocXml.match(/<wp:extent cx="(\d+)" cy="(\d+)"\s*\/>/);
if (extentMatch) {
  // 96 dpi -> EMU is px * 9525. 400x500 source fit into 150x190 => 150x187.5px.
  const cx = Number(extentMatch[1]);
  const cy = Number(extentMatch[2]);
  const pxW = Math.round(cx / 9525);
  const pxH = Math.round(cy / 9525);
  checks["photo scaled to fit (not full 400px)"] = pxW <= 150 && pxH <= 190;
  checks["photo keeps aspect ratio"] =
    Math.abs(pxW / pxH - bitmapSize.width / bitmapSize.height) < 0.05;
} else {
  checks["photo scaled to fit (not full 400px)"] = false;
  checks["photo keeps aspect ratio"] = false;
}

// Switching the option off omits the image entirely.
const noPhotoBlob = await buildProgrammeDocx(photoSource, {
  ...options,
  includeContributorPhotos: false,
});
const noPhotoZip = await JSZip.loadAsync(Buffer.from(await noPhotoBlob.arrayBuffer()));
const noPhotoMedia = Object.keys(noPhotoZip.files).filter(
  (n) => n.startsWith("word/media/") && !noPhotoZip.files[n].dir,
);
checks["contributor photo omitted when option off"] = noPhotoMedia.length === 0;

// A photo that fails to load must not break the export.
const brokenSource = {
  ...source,
  tributes: source.tributes.map((t, i) => ({
    ...t,
    photoPath: i === 0 ? "pending/gone.jpg" : null,
    photoUrl: i === 0 ? "http://127.0.0.1:9/unreachable.jpg" : null,
  })),
};
const brokenBlob = await buildProgrammeDocx(brokenSource, {
  ...options,
  includeContributorPhotos: true,
});
const brokenBuffer = Buffer.from(await brokenBlob.arrayBuffer());
const brokenZip = await JSZip.loadAsync(brokenBuffer);
const brokenDoc = await brokenZip.file("word/document.xml").async("string");
checks["broken photo still yields valid docx"] =
  brokenBuffer.slice(0, 2).toString() === "PK" &&
  brokenDoc.includes("A Mother to Us All") &&
  Object.keys(brokenZip.files).filter((n) => n.startsWith("word/media/") && !brokenZip.files[n].dir)
    .length === 0;

let failed = 0;
for (const [label, ok] of Object.entries(checks)) {
  console.log((ok ? "PASS" : "FAIL") + "  " + label);
  if (!ok) failed += 1;
}
const total = Object.keys(checks).length;
console.log("\n" + (total - failed) + "/" + total + " checks passed");
console.log("sample written to dist/tributes-sample.docx (" + buffer.length + " bytes)");
process.exit(failed ? 1 : 0);
