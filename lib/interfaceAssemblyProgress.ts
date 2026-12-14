export interface InterfaceRevealWeights {
  readonly nav: number;
  readonly name: number;
  readonly body: number;
  readonly actions: number;
  readonly socials: number;
  readonly portrait: number;
  readonly backdrop: number;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Computes normalized 0..1 UI group visibility locked to the WebGL particle assembly phase
 * (`112.0s -> 119.5s`), plus instant 1.0 visibility when COMPLETED/SKIPPED/Reduced-Motion.
 */
export function computeInterfaceRevealWeights(
  timelineSec: number,
  assemblyActive: boolean,
  reducedMotion: boolean
): InterfaceRevealWeights {
  if (!assemblyActive || reducedMotion) {
    return {
      nav: 1,
      name: 1,
      body: 1,
      actions: 1,
      socials: 1,
      portrait: 1,
      backdrop: 1,
    };
  }

  return {
    nav: smoothstep(114.8, 115.65, timelineSec),
    name: smoothstep(114.95, 115.75, timelineSec),
    body: smoothstep(116.45, 117.45, timelineSec),
    actions: smoothstep(116.75, 117.65, timelineSec),
    socials: smoothstep(117.0, 117.85, timelineSec),
    portrait: smoothstep(117.2, 118.6, timelineSec),
    backdrop: smoothstep(118.1, 119.25, timelineSec),
  };
}
