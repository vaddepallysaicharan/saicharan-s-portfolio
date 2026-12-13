import type { ParticleFormation } from "./formationTypes";
import { samplePortraitPixels } from "./portraitSampler";
import type { PortraitWorkerResponse } from "./portraitWorker";

const MAX_SAMPLE_DIMENSION = 1280;

export async function loadPortraitFormation(
  src: string,
  targetCount: number,
  signal?: AbortSignal
): Promise<ParticleFormation> {
  const image = new Image();
  image.decoding = "async";
  image.src = src;
  await image.decode();

  if (signal?.aborted) {
    throw new DOMException("Portrait loading aborted", "AbortError");
  }

  const maxDim = Math.max(image.naturalWidth, image.naturalHeight);
  const scale = maxDim > MAX_SAMPLE_DIMENSION ? MAX_SAMPLE_DIMENSION / maxDim : 1;
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("2D canvas context unavailable for portrait extraction");
  }

  ctx.drawImage(image, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);

  if (typeof Worker !== "undefined") {
    return new Promise<ParticleFormation>((resolve, reject) => {
      let settled = false;
      const worker = new Worker(new URL("./portraitWorker.ts", import.meta.url), {
        type: "module",
      });

      const cleanup = () => {
        signal?.removeEventListener("abort", onAbort);
        worker.terminate();
      };

      const onAbort = () => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new DOMException("Portrait sampling aborted", "AbortError"));
      };

      signal?.addEventListener("abort", onAbort, { once: true });

      worker.onmessage = (event: MessageEvent<PortraitWorkerResponse>) => {
        if (settled) return;
        settled = true;
        cleanup();
        const msg = event.data;
        if (!msg.ok || !msg.positionsBuffer || !msg.metaBuffer || !msg.count) {
          reject(new Error(msg.error ?? "Portrait worker returned invalid data"));
          return;
        }
        resolve({
          id: msg.id ?? "portrait-emergence",
          count: msg.count,
          aspect: msg.aspect ?? width / height,
          worldWidth: msg.worldWidth ?? 3.2,
          worldHeight: msg.worldHeight ?? 3.2 / (width / height),
          positions: new Float32Array(msg.positionsBuffer),
          meta: new Float32Array(msg.metaBuffer),
        });
      };

      worker.onerror = () => {
        if (settled) return;
        settled = true;
        cleanup();
        // Fallback to direct sampling if worker fails to load
        try {
          resolve(samplePortraitPixels({ width, height, data: imageData.data }, targetCount));
        } catch (err) {
          reject(err);
        }
      };

      const rawBuffer = imageData.data.buffer as ArrayBuffer;
      worker.postMessage(
        {
          width,
          height,
          buffer: rawBuffer,
          targetCount,
          seed: 1703,
        },
        [rawBuffer]
      );
    });
  }

  return samplePortraitPixels({ width, height, data: imageData.data }, targetCount);
}
