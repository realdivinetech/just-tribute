// Minimal browser API stubs so the image-loading path
// (fetch -> createImageBitmap -> canvas -> blob -> FileReader) can run
// headlessly in Node while verifying the exporters.
//
// Without these, any export that carries a real photoUrl would throw in Node
// and the contributor-photo feature could not be tested end-to-end.

const TINY_JPEG_BASE64 =
  "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRof" +
  "Hh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAAB" +
  "AAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==";

const TINY_JPEG = Buffer.from(TINY_JPEG_BASE64, "base64");

/** A data: URL carrying the tiny JPEG, for use as an entry's photoUrl. */
export const JPEG_DATA_URL = `data:image/jpeg;base64,${TINY_JPEG_BASE64}`;

/**
 * Dimensions reported for any decoded bitmap. Overridable so tests can check
 * that the exporters scale a photo to fit rather than rendering it 1:1.
 */
export const bitmapSize = { width: 400, height: 500 };

function makeBlob(bytes, type) {
  return new Blob([new Uint8Array(bytes)], { type });
}

function makeResponse(bytes, type) {
  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: { "Content-Type": type },
  });
}

export function installBrowserStubs() {
  const g = globalThis;

  // Support data: URLs so a photoUrl needs no network. Anything else falls
  // through to the real fetch, which will reject for unreachable hosts — a
  // convenient way to exercise the "photo failed to load" path.
  const realFetch = g.fetch?.bind(g);
  g.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input?.url;
    if (url && url.startsWith("data:")) {
      const match = url.match(/^data:([^;,]+)?(;base64)?,(.*)$/s);
      if (!match) throw new Error("malformed data: URL");
      const mime = match[1] || "application/octet-stream";
      const payload = match[3];
      const bytes = match[2]
        ? Buffer.from(payload, "base64")
        : Buffer.from(decodeURIComponent(payload), "utf8");
      return makeResponse(bytes, mime);
    }
    return realFetch(input, init);
  };

  g.createImageBitmap = async (blob) => ({
    width: bitmapSize.width,
    height: bitmapSize.height,
    close() {},
  });

  g.document = {
    createElement(tag) {
      if (tag !== "canvas") throw new Error(`unexpected element: ${tag}`);
      return {
        width: 0,
        height: 0,
        getContext() {
          return { drawImage() {} };
        },
        toBlob(callback, type) {
          callback(makeBlob(TINY_JPEG, type || "image/jpeg"));
        },
      };
    },
  };

  // The PDF exporter turns blobs into data URLs with FileReader.
  g.FileReader = class {
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = `data:${blob.type};base64,${Buffer.from(buf).toString("base64")}`;
        if (this.onload) this.onload();
        if (this.onloadend) this.onloadend();
      });
    }
  };
}
