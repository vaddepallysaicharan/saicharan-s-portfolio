/**
 * Shared contracts for deterministic 3D particle formations and neural filament paths.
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
   * - Void:     [voidLum, voidSize, depthFactor, seed]
   * - Portrait: [luminance, sizeScale, escapeWeight, hierarchy]
   * - Mind:     [luminance, sizeScale, coreWeight, arcU]
   */
  readonly meta: Float32Array;
}

export interface NeuralFilamentData {
  readonly segmentCount: number;
  /** Paired line-segment XYZ vertices (length = segmentCount * 2 * 3). */
  readonly positions: Float32Array;
  /**
   * Per-vertex filament metadata (length = segmentCount * 2 * 4):
   * [0] luminance (0..1 silver-white intensity)
   * [1] coreWeight (0..1; higher resolves earlier in Phase D)
   * [2] arcU (0..1 normalized position along parent spline)
   * [3] curveSeed (0..1 deterministic curve identifier)
   */
  readonly meta: Float32Array;
}

export interface SceneFormationsBundle {
  readonly portrait: ParticleFormation;
  readonly mind: ParticleFormation;
  readonly filaments: NeuralFilamentData;
}

export type IntroPhase =
  | "void"
  | "introduction"
  | "convergence"
  | "formation"
  | "revealed";

export type Scene2Phase =
  | "portrait-hold"
  | "dissolution"
  | "signal-flow"
  | "mind-formation"
  | "mind-revealed";

export type QualityTierName = "mobile" | "desktop-standard" | "desktop-high";

export interface QualityTier {
  readonly name: QualityTierName;
  readonly particleCount: number;
  readonly filamentBudgetScale: number;
  readonly maxDpr: number;
  readonly isMobile: boolean;
}
