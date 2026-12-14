export interface LuminousParticleSpotOptions {
  /** Sharp central core brightness multiplier (default 1.0). */
  readonly coreBrightness?: number;
  /** Exponential falloff controlling central core tightness (higher = crisper pinpoint, default 18.5). */
  readonly coreFalloff?: number;
  /** Mid-disc exponential falloff (default 5.2). */
  readonly discFalloff?: number;
  /** Mid-disc intensity weight (default 0.36). */
  readonly discIntensity?: number;
  /** Outer silver halo exponential falloff (default 2.05). */
  readonly haloFalloff?: number;
  /** Outer silver halo intensity weight (default 0.17). */
  readonly haloIntensity?: number;
  /** Outer anti-aliased edge fade start radius in 0..1 normalized space (default 0.76). */
  readonly edgeSoftness?: number;
}

/**
 * Generates parameterized GLSL functions for a sharp luminous white core,
 * crisp silver disc, controlled outer halo, and smooth anti-aliased circular falloff.
 * Eliminates square sprite artifacts and gray background wash across all WebGL particle renderers.
 */
export function buildLuminousParticleSpotGLSL(
  options: LuminousParticleSpotOptions = {}
): string {
  const coreB = (options.coreBrightness ?? 1.24).toFixed(3);
  const coreF = (options.coreFalloff ?? 19.0).toFixed(3);
  const discF = (options.discFalloff ?? 4.9).toFixed(3);
  const discI = (options.discIntensity ?? 0.42).toFixed(3);
  const haloF = (options.haloFalloff ?? 2.05).toFixed(3);
  const haloI = (options.haloIntensity ?? 0.24).toFixed(3);
  const edgeS = (options.edgeSoftness ?? 0.80).toFixed(3);

  return /* glsl */ `
float luminousSpot(vec2 pointCoord, out float outCore) {
  vec2 centered = pointCoord - vec2(0.5);
  float r2 = dot(centered, centered) * 4.0;
  if (r2 >= 1.0) {
    outCore = 0.0;
    return 0.0;
  }
  float r = sqrt(r2);
  float core = exp(-r2 * ${coreF}) * ${coreB};
  float disc = exp(-r2 * ${discF}) * ${discI};
  float halo = exp(-r2 * ${haloF}) * ${haloI};
  float edge = 1.0 - smoothstep(${edgeS}, 1.0, r);
  outCore = core;
  return min(1.0, (core + disc + halo) * edge);
}
`;
}

export const LUMINOUS_SPOT_GLSL = buildLuminousParticleSpotGLSL();
