import type { DialogueCue, TimelinePhaseId } from "./formationTypes";

export interface PhaseTiming {
  readonly id: TimelinePhaseId;
  readonly startSec: number;
  readonly endSec: number;
}

/**
 * Centralized 13-phase narrative timeline (provisional timings calibrated for
 * deep British English conversational pacing until final voiceover audio is supplied).
 */
export const TIMELINE_PHASES: readonly PhaseTiming[] = [
  { id: "VOID_PARTICLES", startSec: 0.0, endSec: 1.4 },
  { id: "INTRO_DIALOGUE", startSec: 1.4, endSec: 7.6 },
  { id: "PARTICLE_DISAPPEARANCE", startSec: 7.6, endSec: 9.0 },
  { id: "BLACKOUT", startSec: 9.0, endSec: 10.2 },
  { id: "IDENTITY_REVEAL", startSec: 10.2, endSec: 12.8 },
  { id: "IDENTITY_FADE_OUT", startSec: 12.8, endSec: 13.8 },
  { id: "EDGE_PARTICLE_ENTRY", startSec: 13.8, endSec: 16.4 },
  { id: "PORTRAIT_FORMATION", startSec: 16.4, endSec: 20.4 },
  { id: "PORTRAIT_HOLD", startSec: 20.4, endSec: 28.4 },
  { id: "PORTRAIT_FRACTURE", startSec: 28.4, endSec: 31.6 },
  { id: "FRAGMENT_UNRAVEL", startSec: 31.6, endSec: 34.8 },
  { id: "MIND_FORMATION", startSec: 34.8, endSec: 38.4 },
  { id: "MIND_HOLD", startSec: 38.4, endSec: 41.0 },
] as const;

export const TIMELINE_TOTAL_DURATION = 41.0;

/** Time when the opening intro settles cleanly into the completed portrait. */
export const INTRO_COMPLETION_SEC = 20.4;

/** Time window where scroll scrubs reversibly between Completed Portrait and Mind Hold. */
export const SCROLL_START_SEC = 28.0;
export const SCROLL_END_SEC = 39.4;

/**
 * Provisional dialogue cue map sourced directly from public/Beyond_the_Code_Voiceover_Script.pdf.
 * No captions are rendered on screen for spoken lines except the dedicated "I am Saicharan" reveal.
 */
export const DIALOGUE_CUES: readonly DialogueCue[] = [
  {
    id: "cue-01-before",
    phase: "INTRO_DIALOGUE",
    text: "Before I tell you what I build...",
    startSec: 1.4,
    endSec: 4.0,
    provisional: true,
  },
  {
    id: "cue-02-who-i-am",
    phase: "INTRO_DIALOGUE",
    text: "Let me tell you a little about who I am.",
    startSec: 4.6,
    endSec: 7.6,
    provisional: true,
  },
  {
    id: "cue-03-identity",
    phase: "IDENTITY_REVEAL",
    text: "Hey, I'm Saicharan.",
    startSec: 10.4,
    endSec: 12.6,
    provisional: true,
  },
  {
    id: "cue-04-curious-mind",
    phase: "PORTRAIT_HOLD",
    text: "A curious mind, a technology enthusiast, and someone who has always been fascinated by what's possible.",
    startSec: 20.8,
    endSec: 24.9,
    provisional: true,
  },
  {
    id: "cue-05-wondering",
    phase: "PORTRAIT_HOLD",
    text: "I'm the kind of person who sees a new technology and immediately starts wondering...",
    startSec: 25.2,
    endSec: 28.4,
    provisional: true,
  },
] as const;

export function phaseAtTimelineTime(seconds: number): TimelinePhaseId {
  const t = Math.max(0, seconds);
  for (let i = TIMELINE_PHASES.length - 1; i >= 0; i--) {
    if (t >= TIMELINE_PHASES[i].startSec) {
      return TIMELINE_PHASES[i].id;
    }
  }
  return "VOID_PARTICLES";
}

export function dialogueCueAtTime(seconds: number): DialogueCue | null {
  for (const cue of DIALOGUE_CUES) {
    if (seconds >= cue.startSec && seconds <= cue.endSec) {
      return cue;
    }
  }
  return null;
}

export function scrollProgressToTimelineTime(progress: number): number {
  const clamped = Math.max(0, Math.min(1, progress));
  return SCROLL_START_SEC + (SCROLL_END_SEC - SCROLL_START_SEC) * clamped;
}

export function timelineTimeToScrollProgress(seconds: number): number {
  const raw = (seconds - SCROLL_START_SEC) / (SCROLL_END_SEC - SCROLL_START_SEC);
  return Math.max(0, Math.min(1, raw));
}
