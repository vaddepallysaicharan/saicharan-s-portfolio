import type { ParticleFormation } from "./formationTypes";
import { samplePortraitPixels } from "./portraitSampler";

export interface PortraitWorkerRequest {
  readonly width: number;
  readonly height: number;
  readonly buffer: ArrayBuffer;
  readonly targetCount: number;
  readonly seed: number;
}

export interface PortraitWorkerResponse {
  readonly ok: boolean;
  readonly error?: string;
  readonly id?: string;
  readonly count?: number;
  readonly aspect?: number;
  readonly worldWidth?: number;
  readonly worldHeight?: number;
  readonly positionsBuffer?: ArrayBuffer;
  readonly metaBuffer?: ArrayBuffer;
}

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<PortraitWorkerRequest>) => void) | null;
  postMessage: (message: PortraitWorkerResponse, transfer?: Transferable[]) => void;
};

workerScope.onmessage = (event: MessageEvent<PortraitWorkerRequest>) => {
  try {
    const { width, height, buffer, targetCount, seed } = event.data;
    const data = new Uint8ClampedArray(buffer);
    const formation: ParticleFormation = samplePortraitPixels(
      { width, height, data },
      targetCount,
      seed
    );
    const positionsBuffer = formation.positions.buffer as ArrayBuffer;
    const metaBuffer = formation.meta.buffer as ArrayBuffer;
    workerScope.postMessage(
      {
        ok: true,
        id: formation.id,
        count: formation.count,
        aspect: formation.aspect,
        worldWidth: formation.worldWidth,
        worldHeight: formation.worldHeight,
        positionsBuffer,
        metaBuffer,
      },
      [positionsBuffer, metaBuffer]
    );
  } catch (err) {
    workerScope.postMessage({
      ok: false,
      error: err instanceof Error ? err.message : "Portrait sampling failed",
    });
  }
};
