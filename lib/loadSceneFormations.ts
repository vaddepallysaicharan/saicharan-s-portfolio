import { buildConnectionFormation } from "./connectionBuilder";
import { buildCreationFormation } from "./creationBuilder";
import { buildExplorationFormation } from "./explorationBuilder";
import type { SceneFormationsBundle } from "./formationTypes";
import { buildMindFormation, type ReferenceDensityField } from "./mindBuilder";
import { samplePortraitPixels } from "./portraitSampler";
import type { SceneWorkerResponse } from "./portraitWorker";

const MAX_SAMPLE_DIMENSION = 1280;
const REF_GRID_SIZE = 96;

async function decodeImage(src: string, signal?: AbortSignal): Promise<HTMLImageElement> {
  const image = new Image();
  image.decoding = "async";
  image.src = src;
  await image.decode();
  if (signal?.aborted) {
    throw new DOMException("Image load aborted", "AbortError");
  }
  return image;
}

async function extractReferenceDensityField(
  src: string,
  signal?: AbortSignal
): Promise<ReferenceDensityField | undefined> {
  try {
    const img = await decodeImage(src, signal);
    const canvas = document.createElement("canvas");
    canvas.width = REF_GRID_SIZE;
    canvas.height = REF_GRID_SIZE;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return undefined;
    ctx.drawImage(img, 0, 0, REF_GRID_SIZE, REF_GRID_SIZE);
    const { data } = ctx.getImageData(0, 0, REF_GRID_SIZE, REF_GRID_SIZE);
    const raw = new Float32Array(REF_GRID_SIZE * REF_GRID_SIZE);
    let maxVal = 0.001;

    for (let i = 0; i < raw.length; i++) {
      const idx = i * 4;
      const lum = (0.2126 * data[idx] + 0.7152 * data[idx + 1] + 0.0722 * data[idx + 2]) / 255;
      raw[i] = lum;
      if (lum > maxVal) maxVal = lum;
    }

    // 3x3 smoothing pass for clean density guidance (never used as raw texture)
    const blurred = new Float32Array(raw.length);
    for (let y = 0; y < REF_GRID_SIZE; y++) {
      for (let x = 0; x < REF_GRID_SIZE; x++) {
        let sum = 0;
        let count = 0;
        for (let dy = -2; dy <= 2; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= REF_GRID_SIZE) continue;
          for (let dx = -2; dx <= 2; dx++) {
            const xx = x + dx;
            if (xx < 0 || xx >= REF_GRID_SIZE) continue;
            sum += raw[yy * REF_GRID_SIZE + xx];
            count++;
          }
        }
        blurred[y * REF_GRID_SIZE + x] = Math.min(1, (sum / count) / maxVal * 1.45);
      }
    }

    return { size: REF_GRID_SIZE, data: blurred };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    return undefined;
  }
}

export async function loadSceneFormations(
  portraitSrc: string,
  mindRefSrc: string,
  targetCount: number,
  filamentBudgetScale: number,
  signal?: AbortSignal
): Promise<SceneFormationsBundle> {
  const [portraitImg, refField] = await Promise.all([
    decodeImage(portraitSrc, signal),
    extractReferenceDensityField(mindRefSrc, signal),
  ]);

  if (signal?.aborted) {
    throw new DOMException("Formation loading aborted", "AbortError");
  }

  const maxDim = Math.max(portraitImg.naturalWidth, portraitImg.naturalHeight);
  const scale = maxDim > MAX_SAMPLE_DIMENSION ? MAX_SAMPLE_DIMENSION / maxDim : 1;
  const width = Math.max(1, Math.round(portraitImg.naturalWidth * scale));
  const height = Math.max(1, Math.round(portraitImg.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("2D canvas context unavailable");
  }

  ctx.drawImage(portraitImg, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);

  if (typeof Worker !== "undefined") {
    return new Promise<SceneFormationsBundle>((resolve, reject) => {
      let settled = false;
      const worker = new Worker(new URL("./portraitWorker.ts", import.meta.url), {
        type: "module",
      });

      const timeoutId = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error("Scene formation worker timed out"));
      }, 12000);

      const cleanup = () => {
        window.clearTimeout(timeoutId);
        signal?.removeEventListener("abort", onAbort);
        worker.terminate();
      };

      const onAbort = () => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new DOMException("Formation worker aborted", "AbortError"));
      };

      signal?.addEventListener("abort", onAbort, { once: true });

      worker.onmessage = (event: MessageEvent<SceneWorkerResponse>) => {
        if (settled) return;
        settled = true;
        cleanup();
        const msg = event.data;
        if (
          !msg.ok ||
          !msg.count ||
          !msg.portraitPositions ||
          !msg.portraitMeta ||
          !msg.portraitShardPivots ||
          !msg.portraitShardMeta ||
          !msg.mindPositions ||
          !msg.mindMeta ||
          !msg.explorationPositions ||
          !msg.explorationMeta ||
          !msg.connectionPositions ||
          !msg.connectionMeta ||
          !msg.connectionFilamentPositions ||
          !msg.connectionFilamentMeta ||
          !msg.connectionFilamentSegments ||
          !msg.creationPositions ||
          !msg.creationMeta ||
          !msg.creationFilamentPositions ||
          !msg.creationFilamentMeta ||
          !msg.creationFilamentSegments ||
          !msg.filamentPositions ||
          !msg.filamentMeta ||
          !msg.filamentSegments
        ) {
          reject(new Error(msg.error ?? "Scene formation worker returned invalid data"));
          return;
        }

        const expW = msg.explorationWorldWidth ?? 5.4;
        const expH = msg.explorationWorldHeight ?? 3.2;

        resolve({
          portrait: {
            id: "portrait-emergence",
            count: msg.count,
            aspect: msg.portraitAspect ?? width / height,
            worldWidth: msg.portraitWorldWidth ?? 3.2,
            worldHeight: msg.portraitWorldHeight ?? 3.2 / (width / height),
            positions: new Float32Array(msg.portraitPositions),
            meta: new Float32Array(msg.portraitMeta),
            shardPivots: new Float32Array(msg.portraitShardPivots),
            shardMeta: new Float32Array(msg.portraitShardMeta),
          },
          mind: {
            id: "the-mind",
            count: msg.count,
            aspect: msg.mindAspect ?? 0.85,
            worldWidth: msg.mindWorldWidth ?? 1.72,
            worldHeight: msg.mindWorldHeight ?? 2.04,
            positions: new Float32Array(msg.mindPositions),
            meta: new Float32Array(msg.mindMeta),
          },
          exploration: {
            id: "exploration",
            count: msg.count,
            aspect: expW / expH,
            worldWidth: expW,
            worldHeight: expH,
            positions: new Float32Array(msg.explorationPositions),
            meta: new Float32Array(msg.explorationMeta),
          },
          connection: {
            id: "connection",
            count: msg.count,
            aspect: 3.6 / 2.2,
            worldWidth: 3.6,
            worldHeight: 2.2,
            positions: new Float32Array(msg.connectionPositions),
            meta: new Float32Array(msg.connectionMeta),
          },
          creation: {
            id: "creation",
            count: msg.count,
            aspect: 3.4 / 2.2,
            worldWidth: 3.4,
            worldHeight: 2.2,
            positions: new Float32Array(msg.creationPositions),
            meta: new Float32Array(msg.creationMeta),
          },
          filaments: {
            segmentCount: msg.filamentSegments,
            positions: new Float32Array(msg.filamentPositions),
            meta: new Float32Array(msg.filamentMeta),
          },
          connectionFilaments: {
            segmentCount: msg.connectionFilamentSegments,
            positions: new Float32Array(msg.connectionFilamentPositions),
            meta: new Float32Array(msg.connectionFilamentMeta),
          },
          creationFilaments: {
            segmentCount: msg.creationFilamentSegments,
            positions: new Float32Array(msg.creationFilamentPositions),
            meta: new Float32Array(msg.creationFilamentMeta),
          },
        });
      };

      worker.onerror = () => {
        if (settled) return;
        settled = true;
        cleanup();
        try {
          const portrait = samplePortraitPixels(
            { width, height, data: imageData.data },
            targetCount,
            1703
          );
          const { mind, filaments } = buildMindFormation(
            targetCount,
            filamentBudgetScale,
            refField,
            1703 + 2506
          );
          const exploration = buildExplorationFormation(targetCount, 1703 + 5606);
          const { connection, connectionFilaments } = buildConnectionFormation(
            targetCount,
            filamentBudgetScale,
            exploration,
            1703 + 7106
          );
          const { creation, creationFilaments } = buildCreationFormation(
            targetCount,
            filamentBudgetScale,
            connection,
            1703 + 9503
          );
          resolve({
            portrait,
            mind,
            exploration,
            connection,
            creation,
            filaments,
            connectionFilaments,
            creationFilaments,
          });
        } catch (err) {
          reject(err);
        }
      };

      const rawBuffer = imageData.data.buffer as ArrayBuffer;
      const transfer: Transferable[] = [rawBuffer];
      const refGridBuffer = refField ? (refField.data.buffer as ArrayBuffer) : undefined;
      if (refGridBuffer) transfer.push(refGridBuffer);

      worker.postMessage(
        {
          width,
          height,
          buffer: rawBuffer,
          targetCount,
          filamentBudgetScale,
          seed: 1703,
          refGridSize: refField?.size,
          refGridBuffer,
        },
        transfer
      );
    });
  }

  const portrait = samplePortraitPixels(
    { width, height, data: imageData.data },
    targetCount,
    1703
  );
  const { mind, filaments } = buildMindFormation(
    targetCount,
    filamentBudgetScale,
    refField,
    1703 + 2506
  );
  const exploration = buildExplorationFormation(targetCount, 1703 + 5606);
  const { connection, connectionFilaments } = buildConnectionFormation(
    targetCount,
    filamentBudgetScale,
    exploration,
    1703 + 7106
  );
  const { creation, creationFilaments } = buildCreationFormation(
    targetCount,
    filamentBudgetScale,
    connection,
    1703 + 9503
  );
  return {
    portrait,
    mind,
    exploration,
    connection,
    creation,
    filaments,
    connectionFilaments,
    creationFilaments,
  };
}
