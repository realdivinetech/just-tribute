export interface PortraitBytes {
  data: Uint8Array;
  ext: "png" | "jpg";
}

/**
 * Docx supports png/jpg/bmp only — not webp. Load the image through a canvas
 * so any format (including webp from Supabase conversion) comes out as jpeg,
 * while genuinely-lossless pngs stay png.
 */
export async function loadPortraitJpeg(url: string): Promise<PortraitBytes | null> {
  try {
    const response = await fetch(url, { mode: "cors" });
    if (!response.ok) return null;
    const blob = await response.blob();

    if (blob.type === "image/png") {
      return { data: new Uint8Array(await blob.arrayBuffer()), ext: "png" };
    }

    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();

    const jpegBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.9),
    );
    if (!jpegBlob) return null;
    return { data: new Uint8Array(await jpegBlob.arrayBuffer()), ext: "jpg" };
  } catch {
    return null;
  }
}
