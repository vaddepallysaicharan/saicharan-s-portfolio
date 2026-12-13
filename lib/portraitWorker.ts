import { buildConnectionFormation } from "./connectionBuilder";
import { buildCreationFormation } from "./creationBuilder";
import { buildExplorationFormation } from "./explorationBuilder";
import { buildMindFormation, type ReferenceDensityField } from "./mindBuilder";
import { samplePortraitPixels } from "./portraitSampler";

export interface SceneWorkerRequest {
  readonly width: number;
  readonly height: number;
  readonly buffer: ArrayBuffer;
  readonly targetCount: number;
  readonly filamentBudgetScale: number;
  readonly seed: number;
  readonly refGridSize?: number;
  readonly refGridBuffer?: ArrayBuffer;
}

export interface SceneWorkerResponse {
  readonly ok: boolean;
  readonly error?: string;
  readonly count?: number;
  readonly portraitAspect?: number;
  readonly portraitWorldWidth?: number;
  readonly portraitWorldHeight?: number;
  readonly portraitPositions?: ArrayBuffer;
  readonly portraitMeta?: ArrayBuffer;
  readonly portraitShardPivots?: ArrayBuffer;
  readonly portraitShardMeta?: ArrayBuffer;
  readonly mindAspect?: number;
  readonly mindWorldWidth?: number;
  readonly mindWorldHeight?: number;
  readonly mindPositions?: ArrayBuffer;
  readonly mindMeta?: ArrayBuffer;
  readonly explorationPositions?: ArrayBuffer;
  readonly explorationMeta?: ArrayBuffer;
  readonly explorationWorldWidth?: number;
  readonly explorationWorldHeight?: number;
  readonly connectionPositions?: ArrayBuffer;
  readonly connectionMeta?: ArrayBuffer;
  readonly connectionFilamentSegments?: number;
  readonly connectionFilamentPositions?: ArrayBuffer;
  readonly connectionFilamentMeta?: ArrayBuffer;
  readonly creationPositions?: ArrayBuffer;
  readonly creationMeta?: ArrayBuffer;
  readonly creationFilamentSegments?: number;
  readonly creationFilamentPositions?: ArrayBuffer;
  readonly creationFilamentMeta?: ArrayBuffer;
  readonly filamentSegments?: number;
  readonly filamentPositions?: ArrayBuffer;
  readonly filamentMeta?: ArrayBuffer;
}

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<SceneWorkerRequest>) => void) | null;
  postMessage: (message: SceneWorkerResponse, transfer?: Transferable[]) => void;
};

workerScope.onmessage = (event: MessageEvent<SceneWorkerRequest>) => {
  try {
    const {
      width,
      height,
      buffer,
      targetCount,
      filamentBudgetScale,
      seed,
      refGridSize,
      refGridBuffer,
    } = event.data;

    const portrait = samplePortraitPixels(
      { width, height, data: new Uint8ClampedArray(buffer) },
      targetCount,
      seed
    );

    const referenceField: ReferenceDensityField | undefined =
      refGridSize && refGridBuffer
        ? { size: refGridSize, data: new Float32Array(refGridBuffer) }
        : undefined;

    const { mind, filaments } = buildMindFormation(
      targetCount,
      filamentBudgetScale,
      referenceField,
      seed + 2506
    );

    const exploration = buildExplorationFormation(targetCount, seed + 5606);
    const { connection, connectionFilaments } = buildConnectionFormation(
      targetCount,
      filamentBudgetScale,
      exploration,
      seed + 7106
    );
    const { creation, creationFilaments } = buildCreationFormation(
      targetCount,
      filamentBudgetScale,
      connection,
      seed + 9503
    );

    const portraitPositions = portrait.positions.buffer as ArrayBuffer;
    const portraitMeta = portrait.meta.buffer as ArrayBuffer;
    const portraitShardPivots = portrait.shardPivots!.buffer as ArrayBuffer;
    const portraitShardMeta = portrait.shardMeta!.buffer as ArrayBuffer;
    const mindPositions = mind.positions.buffer as ArrayBuffer;
    const mindMeta = mind.meta.buffer as ArrayBuffer;
    const explorationPositions = exploration.positions.buffer as ArrayBuffer;
    const explorationMeta = exploration.meta.buffer as ArrayBuffer;
    const connectionPositions = connection.positions.buffer as ArrayBuffer;
    const connectionMeta = connection.meta.buffer as ArrayBuffer;
    const connectionFilamentPositions = connectionFilaments.positions.buffer as ArrayBuffer;
    const connectionFilamentMeta = connectionFilaments.meta.buffer as ArrayBuffer;
    const creationPositions = creation.positions.buffer as ArrayBuffer;
    const creationMeta = creation.meta.buffer as ArrayBuffer;
    const creationFilamentPositions = creationFilaments.positions.buffer as ArrayBuffer;
    const creationFilamentMeta = creationFilaments.meta.buffer as ArrayBuffer;
    const filamentPositions = filaments.positions.buffer as ArrayBuffer;
    const filamentMeta = filaments.meta.buffer as ArrayBuffer;

    workerScope.postMessage(
      {
        ok: true,
        count: portrait.count,
        portraitAspect: portrait.aspect,
        portraitWorldWidth: portrait.worldWidth,
        portraitWorldHeight: portrait.worldHeight,
        portraitPositions,
        portraitMeta,
        portraitShardPivots,
        portraitShardMeta,
        mindAspect: mind.aspect,
        mindWorldWidth: mind.worldWidth,
        mindWorldHeight: mind.worldHeight,
        mindPositions,
        mindMeta,
        explorationPositions,
        explorationMeta,
        explorationWorldWidth: exploration.worldWidth,
        explorationWorldHeight: exploration.worldHeight,
        connectionPositions,
        connectionMeta,
        connectionFilamentSegments: connectionFilaments.segmentCount,
        connectionFilamentPositions,
        connectionFilamentMeta,
        creationPositions,
        creationMeta,
        creationFilamentSegments: creationFilaments.segmentCount,
        creationFilamentPositions,
        creationFilamentMeta,
        filamentSegments: filaments.segmentCount,
        filamentPositions,
        filamentMeta,
      },
      [
        portraitPositions,
        portraitMeta,
        portraitShardPivots,
        portraitShardMeta,
        mindPositions,
        mindMeta,
        explorationPositions,
        explorationMeta,
        connectionPositions,
        connectionMeta,
        connectionFilamentPositions,
        connectionFilamentMeta,
        creationPositions,
        creationMeta,
        creationFilamentPositions,
        creationFilamentMeta,
        filamentPositions,
        filamentMeta,
      ]
    );
  } catch (err) {
    workerScope.postMessage({
      ok: false,
      error: err instanceof Error ? err.message : "Formation generation failed",
    });
  }
};
