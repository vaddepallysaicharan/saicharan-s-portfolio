/**
 * Shared contract for deterministic 3D particle formations.
 * Designed so Scene 1 (Emergence) and future scenes share one GPU renderer.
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
   * [0] luminance (0..1 silver-white intensity)
   * [1] sizeScale (relative point size multiplier)
   * [2] edgeEscape (0 = core portrait, >0 = escaping silhouette particle)
   * [3] seed (deterministic 0..1 phase/delay value for shaders)
   */
  readonly meta: Float32Array;
}

export type QualityTierName = "mobile" | "desktop-standard" | "desktop-high";

export interface QualityTier {
  readonly name: QualityTierName;
  readonly particleCount: number;
  readonly maxDpr: number;
  readonly isMobile: boolean;
}
