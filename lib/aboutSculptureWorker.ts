import { buildAboutSculpture } from "./aboutSculptureBuilder";

self.onmessage = async ({ data }: MessageEvent<{ mobile: boolean; source: string }>) => {
  let reference: ImageData | undefined;
  try {
    const response = await fetch(data.source);
    const bitmap = await createImageBitmap(await response.blob());
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
    ctx?.drawImage(bitmap, 0, 0);
    reference = ctx?.getImageData(0, 0, bitmap.width, bitmap.height);
    bitmap.close();
  } catch {
    // The procedural bust remains available if image decoding is unavailable.
  }
  const result = buildAboutSculpture(data.mobile ? 9500 : 18500, data.mobile, 1901, reference);
  self.postMessage(result, { transfer: [result.positions.buffer, result.meta.buffer,
    result.filamentPositions.buffer, result.filamentMeta.buffer] });
};
