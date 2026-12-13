/**
 * Shared contracts for deterministic 3D particle formations, sculptural fracture shards,
 * and neural filament paths.
 */
export interface ParticleFormation {
  readonly id: string;
  readonly count: number;
  readonly aspect: number;
  readonly worldWidth: number;
  readonly worldHeight: number;
  /** Interleaved XYZ coordinates in world space (length = count * 3). */
  readonly positions: Float32Array;
  /**
   * Per-particle metadata (length = count * 4):
   * - Void:        [voidLum, voidSize, depthFactor, seed]
   * - Portrait:    [luminance, sizeScale, escapeWeight, hierarchy]
   * - Mind:        [luminance, sizeScale, coreWeight, arcU]
   * - Exploration: [luminance, sizeScale, clusterId, layerDepth]
   * - Connection:  [luminance, sizeScale, revealOrder, flowU]
   * - Creation:    [luminance, sizeScale, moduleRole, buildOrder]
   */
  readonly meta: Float32Array;
  /**
   * Optional sculptural Voronoi shard data (Portrait only, length = count * 3 & count * 4):
   * - shardPivots: [pivotX, pivotY, pivotZ] per particle
   * - shardMeta:   [shardSeed, crackProximity, shardDelay, 0]
   */
  readonly shardPivots?: Float32Array;
  readonly shardMeta?: Float32Array;
}

export interface NeuralFilamentData {
  readonly segmentCount: number;
  /** Paired line-segment XYZ vertices (length = segmentCount * 2 * 3). */
  readonly positions: Float32Array;
  /**
   * Per-vertex filament metadata (length = segmentCount * 2 * 4):
   * [0] luminance (0..1 silver-white intensity)
   * [1] coreWeight (0..1; higher resolves earlier in Mind formation)
   * [2] arcU (0..1 normalized position along parent spline)
   * [3] curveSeed (0..1 deterministic curve identifier)
   */
  readonly meta: Float32Array;
}

export interface SceneFormationsBundle {
  readonly portrait: ParticleFormation;
  readonly mind: ParticleFormation;
  readonly exploration: ParticleFormation;
  readonly connection: ParticleFormation;
  readonly creation: ParticleFormation;
  readonly filaments: NeuralFilamentData;
  readonly connectionFilaments: NeuralFilamentData;
  readonly creationFilaments: NeuralFilamentData;
}

export type TimelinePhaseId =
  | "VOID_PARTICLES"
  | "INTRO_DIALOGUE"
  | "PARTICLE_DISAPPEARANCE"
  | "BLACKOUT"
  | "IDENTITY_REVEAL"
  | "IDENTITY_FADE_OUT"
  | "EDGE_PARTICLE_ENTRY"
  | "PORTRAIT_FORMATION"
  | "PORTRAIT_HOLD"
  | "PORTRAIT_FRACTURE"
  | "FRAGMENT_UNRAVEL"
  | "MIND_FORMATION"
  | "MIND_HOLD"
  | "EXPLORATION_MIND_HOLD"
  | "NEURAL_EXPANSION"
  | "INFINITE_EXPLORATION"
  | "EXPLORATION_DISCOVERY"
  | "EXPLORATION_CURIOSITY"
  | "CONNECTION_REALIZATION"
  | "CONNECTION_IDEAS"
  | "CONNECTION_PURPOSE"
  | "CREATION_EXPERIMENTS"
  | "CREATION_PROJECTS"
  | "CREATION_LEARN_ITERATE"
  | "SPARK_LEARNING"
  | "SPARK_CURIOSITY"
  | "SPARK_TOMORROW"
  | "SPARK_JOURNEY"
  | "SPARK_IDENTITY"
  | "SPARK_FINAL_HOLD"
  | "PAGE_FORMATION";

export type PlaybackMode =
  | "AUTO_PLAYING"
  | "PAUSED_MANUAL"
  | "COMPLETED"
  | "SKIPPED";

export type TextPlacementMode =
  | "centeredIntro"
  | "centeredIdentity"
  | "portraitSideMinimal"
  | "mindSideMinimal"
  | "explorationSideMinimal"
  | "connectionSideMinimal"
  | "creationSideMinimal"
  | "sparkSideMinimal"
  | "centeredClosing";

export interface DialogueCue {
  readonly id: string;
  readonly phase: TimelinePhaseId;
  readonly text: string;
  readonly startSec: number;
  readonly endSec: number;
  readonly origAudioStartSec: number;
  readonly origAudioEndSec: number;
  readonly typingEndSec: number;
  readonly holdEndSec: number;
  readonly placementMode: TextPlacementMode;
  readonly provisional: boolean;
}

export interface SilentIntervalSpec {
  readonly id: string;
  readonly startSec: number;
  readonly endSec: number;
  readonly durationSec: number;
  readonly origAnchorSec: number;
  readonly purpose: string;
}

export type QualityTierName = "mobile" | "desktop-standard" | "desktop-high";

export interface QualityTier {
  readonly name: QualityTierName;
  readonly particleCount: number;
  readonly filamentBudgetScale: number;
  readonly maxDpr: number;
  readonly isMobile: boolean;
}
