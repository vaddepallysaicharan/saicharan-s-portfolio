import type { PlaybackMode } from "./formationTypes";

export type HandoffStateId =
  | "INTRO_PLAYING"
  | "FINAL_DIALOGUE_HOLD"
  | "PARTICLE_CLOSURE"
  | "INTERFACE_TARGETS_READY"
  | "PARTICLE_REDISTRIBUTION"
  | "INTERFACE_CONSTRUCTION"
  | "HTML_HANDOFF"
  | "PORTFOLIO_ACTIVE";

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
 * Authoritative state machine governing the final dialogue hold, particle closure,
 * DOM target readiness, particle redistribution, interface construction, HTML handoff,
 * and final active portfolio state.
 */
export function resolveHandoffState(
  mode: PlaybackMode,
  timelineSec: number,
  targetsReady: boolean
): HandoffStateId {
  if (mode === "COMPLETED" || mode === "SKIPPED") {
    return "PORTFOLIO_ACTIVE";
  }
  if (timelineSec < 109.68) {
    return "INTRO_PLAYING";
  }
  if (timelineSec < 112.0) {
    return "FINAL_DIALOGUE_HOLD";
  }
  if (timelineSec < 112.85) {
    return "PARTICLE_CLOSURE";
  }
  if (timelineSec < 113.2) {
    return targetsReady ? "INTERFACE_TARGETS_READY" : "PARTICLE_CLOSURE";
  }
  if (timelineSec < 114.25) {
    return "PARTICLE_REDISTRIBUTION";
  }
  if (timelineSec < 117.65) {
    return "INTERFACE_CONSTRUCTION";
  }
  return "HTML_HANDOFF";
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
