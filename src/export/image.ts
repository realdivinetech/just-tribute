export interface PortraitBytes {
  data: Uint8Array;
  ext: "png" | "jpg";
  width: number;
  height: number;
}

/**
 * Docx supports png/jpg/bmp only — not webp. Load the image through a canvas
 * so any format (including webp from Supabase conversion) comes out as jpeg,
 * while genuinely-lossless pngs stay png. Dimensions are returned so callers
 * can size the image without distorting it.
 */
export async function loadPortraitJpeg(url: string): Promise<PortraitBytes | null> {
  try {
    const response = await fetch(url, { mode: "cors" });
    if (!response.ok) return null;
    const blob = await response.blob();

    if (blob.type === "image/png") {
      const bitmap = await createImageBitmap(blob);
      const width = bitmap.width;
      const height = bitmap.height;
      bitmap.close();
      return { data: new Uint8Array(await blob.arrayBuffer()), ext: "png", width, height };
    }

    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0);
    const width = bitmap.width;
    const height = bitmap.height;
    bitmap.close();

    const jpegBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.9),
    );
    if (!jpegBlob) return null;
    return {
      data: new Uint8Array(await jpegBlob.arrayBuffer()),
      ext: "jpg",
      width,
      height,
    };
  } catch {
    return null;
  }
}
