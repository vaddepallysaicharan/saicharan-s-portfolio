import { HANDOFF_TIMING } from "./cinematicTimeline";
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
 * Normalized 0..1 progress across the `HANDOFF_TIMING` formation window
 * (`pageFormationStart -> totalDuration`).
 */
export function handoffNormalizedProgress(timelineSec: number): number {
  const span = Math.max(
    0.1,
    HANDOFF_TIMING.totalDuration - HANDOFF_TIMING.pageFormationStart
  );
  return Math.max(
    0,
    Math.min(1, (timelineSec - HANDOFF_TIMING.pageFormationStart) / span)
  );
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
  if (timelineSec < HANDOFF_TIMING.finalDialogueStart) {
    return "INTRO_PLAYING";
  }
  if (timelineSec < HANDOFF_TIMING.pageFormationStart) {
    return "FINAL_DIALOGUE_HOLD";
  }
  if (timelineSec < HANDOFF_TIMING.closurePeak) {
    return "PARTICLE_CLOSURE";
  }
  if (timelineSec < HANDOFF_TIMING.redistributionStart) {
    return targetsReady ? "INTERFACE_TARGETS_READY" : "PARTICLE_CLOSURE";
  }
  if (!targetsReady) {
    return "PARTICLE_CLOSURE";
  }
  if (timelineSec < HANDOFF_TIMING.constructionStart) {
    return "PARTICLE_REDISTRIBUTION";
  }
  if (timelineSec < HANDOFF_TIMING.htmlHandoffStart) {
    return "INTERFACE_CONSTRUCTION";
  }
  return "HTML_HANDOFF";
}

/**
 * Computes normalized 0..1 UI group visibility locked to the shared `HANDOFF_TIMING`
 * particle assembly phase, plus instant 1.0 visibility when COMPLETED/SKIPPED/Reduced-Motion.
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

  const p = handoffNormalizedProgress(timelineSec);
  return {
    nav: smoothstep(0.42, 0.58, p),
    name: smoothstep(0.45, 0.62, p),
    body: smoothstep(0.62, 0.78, p),
    actions: smoothstep(0.66, 0.82, p),
    socials: smoothstep(0.7, 0.85, p),
    portrait: smoothstep(0.72, 0.92, p),
    backdrop: smoothstep(0.84, 0.98, p),
  };
}
