import type { DialogueCue, TimelinePhaseId } from "./formationTypes";
import { buildNaturalWordSpans, type TypedCueSpec } from "./typingSync";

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
  { id: "INTRO_DIALOGUE", startSec: 1.4, endSec: 8.0 },
  { id: "PARTICLE_DISAPPEARANCE", startSec: 8.0, endSec: 9.1 },
  { id: "BLACKOUT", startSec: 9.1, endSec: 10.4 },
  { id: "IDENTITY_REVEAL", startSec: 10.4, endSec: 13.15 },
  { id: "IDENTITY_FADE_OUT", startSec: 13.15, endSec: 14.1 },
  { id: "EDGE_PARTICLE_ENTRY", startSec: 14.1, endSec: 16.8 },
  { id: "PORTRAIT_FORMATION", startSec: 16.8, endSec: 20.8 },
  { id: "PORTRAIT_HOLD", startSec: 20.8, endSec: 29.8 },
  { id: "PORTRAIT_FRACTURE", startSec: 29.8, endSec: 33.0 },
  { id: "FRAGMENT_UNRAVEL", startSec: 33.0, endSec: 36.2 },
  { id: "MIND_FORMATION", startSec: 36.2, endSec: 39.8 },
  { id: "MIND_HOLD", startSec: 39.8, endSec: 44.0 },
  { id: "EXPLORATION_MIND_HOLD", startSec: 44.0, endSec: 48.2 },
  { id: "NEURAL_EXPANSION", startSec: 48.2, endSec: 52.8 },
  { id: "INFINITE_EXPLORATION", startSec: 52.8, endSec: 59.0 },
  { id: "EXPLORATION_DISCOVERY", startSec: 59.0, endSec: 68.0 },
  { id: "EXPLORATION_CURIOSITY", startSec: 68.0, endSec: 74.0 },
  { id: "CONNECTION_REALIZATION", startSec: 74.0, endSec: 79.8 },
  { id: "CONNECTION_IDEAS", startSec: 79.8, endSec: 86.2 },
  { id: "CONNECTION_PURPOSE", startSec: 86.2, endSec: 93.0 },
  { id: "CREATION_EXPERIMENTS", startSec: 93.0, endSec: 98.8 },
  { id: "CREATION_PROJECTS", startSec: 98.8, endSec: 104.8 },
  { id: "CREATION_LEARN_ITERATE", startSec: 104.8, endSec: 114.5 },
] as const;

export const TIMELINE_TOTAL_DURATION = 114.5;

/**
 * Synchronized dialogue captions & narration cues sourced from
 * public/Beyond_the_Code_Voiceover_Script.pdf.
 */
export const TYPED_DIALOGUE_CUES: readonly TypedCueSpec[] = [
  {
    id: "cue-01-before",
    text: "Before I tell you what I build...",
    startSec: 1.4,
    typingEndSec: 3.45,
    holdEndSec: 3.85,
    fadeOutEndSec: 4.35,
    wordSpans: buildNaturalWordSpans("Before I tell you what I build...", 1.4, 3.45),
    placementMode: "centeredIntro",
    provisional: true,
  },
  {
    id: "cue-02-who-i-am",
    text: "Let me tell you a little about who I am.",
    startSec: 4.5,
    typingEndSec: 6.85,
    holdEndSec: 7.45,
    fadeOutEndSec: 8.0,
    wordSpans: buildNaturalWordSpans("Let me tell you a little about who I am.", 4.5, 6.85),
    placementMode: "centeredIntro",
    provisional: true,
  },
  {
    id: "cue-04-curious-mind",
    text: "A curious mind, a technology enthusiast, and someone who has always been fascinated by what's possible.",
    startSec: 21.2,
    typingEndSec: 24.4,
    holdEndSec: 25.1,
    fadeOutEndSec: 25.6,
    wordSpans: buildNaturalWordSpans(
      "A curious mind, a technology enthusiast, and someone who has always been fascinated by what's possible.",
      21.2,
      24.4
    ),
    placementMode: "portraitSideMinimal",
    provisional: true,
  },
  {
    id: "cue-05-wondering",
    text: "I'm the kind of person who sees a new technology and immediately starts wondering...",
    startSec: 25.8,
    typingEndSec: 28.6,
    holdEndSec: 29.2,
    fadeOutEndSec: 29.7,
    wordSpans: buildNaturalWordSpans(
      "I'm the kind of person who sees a new technology and immediately starts wondering...",
      25.8,
      28.6
    ),
    placementMode: "portraitSideMinimal",
    provisional: true,
  },
  {
    id: "cue-06-not-just-code",
    text: "For me, technology has never been limited to just writing code.",
    startSec: 44.1,
    typingEndSec: 46.8,
    holdEndSec: 47.6,
    fadeOutEndSec: 48.2,
    wordSpans: buildNaturalWordSpans(
      "For me, technology has never been limited to just writing code.",
      44.1,
      46.8
    ),
    placementMode: "mindSideMinimal",
    provisional: true,
  },
  {
    id: "cue-07-endless-space",
    text: "It's an endless space to explore, experiment, question, and create.",
    startSec: 52.2,
    typingEndSec: 55.6,
    holdEndSec: 57.2,
    fadeOutEndSec: 58.1,
    wordSpans: buildNaturalWordSpans(
      "It's an endless space to explore, experiment, question, and create.",
      52.2,
      55.6
    ),
    placementMode: "explorationSideMinimal",
    provisional: true,
  },
  {
    id: "cue-08-discovery",
    text: "From software development to artificial intelligence, from discovering new tools to imagining entirely new products...",
    startSec: 59.0,
    typingEndSec: 63.8,
    holdEndSec: 66.2,
    fadeOutEndSec: 67.2,
    wordSpans: buildNaturalWordSpans(
      "From software development to artificial intelligence, from discovering new tools to imagining entirely new products...",
      59.0,
      63.8
    ),
    placementMode: "explorationSideMinimal",
    provisional: true,
  },
  {
    id: "cue-09-curiosity",
    text: "There's always something that catches my curiosity.",
    startSec: 68.1,
    typingEndSec: 70.6,
    holdEndSec: 72.8,
    fadeOutEndSec: 73.9,
    wordSpans: buildNaturalWordSpans(
      "There's always something that catches my curiosity.",
      68.1,
      70.6
    ),
    placementMode: "explorationSideMinimal",
    provisional: true,
  },
  {
    id: "cue-10-realised",
    text: "And somewhere along this journey, I realised something.",
    startSec: 74.2,
    typingEndSec: 76.9,
    holdEndSec: 78.7,
    fadeOutEndSec: 79.5,
    wordSpans: buildNaturalWordSpans(
      "And somewhere along this journey, I realised something.",
      74.2,
      76.9
    ),
    placementMode: "connectionSideMinimal",
    provisional: true,
  },
  {
    id: "cue-11-not-just-others",
    text: "I didn't just want to explore what others had built.",
    startSec: 80.0,
    typingEndSec: 82.9,
    holdEndSec: 84.9,
    fadeOutEndSec: 85.7,
    wordSpans: buildNaturalWordSpans(
      "I didn't just want to explore what others had built.",
      80.0,
      82.9
    ),
    placementMode: "connectionSideMinimal",
    provisional: true,
  },
  {
    id: "cue-12-build-my-own",
    text: "I wanted to build something of my own.",
    startSec: 86.4,
    typingEndSec: 89.0,
    holdEndSec: 91.6,
    fadeOutEndSec: 92.8,
    wordSpans: buildNaturalWordSpans(
      "I wanted to build something of my own.",
      86.4,
      89.0
    ),
    placementMode: "connectionSideMinimal",
    provisional: true,
  },
  {
    id: "cue-13-experiments",
    text: "Ideas started becoming experiments.",
    startSec: 93.3,
    typingEndSec: 95.8,
    holdEndSec: 97.6,
    fadeOutEndSec: 98.5,
    wordSpans: buildNaturalWordSpans(
      "Ideas started becoming experiments.",
      93.3,
      95.8
    ),
    placementMode: "creationSideMinimal",
    provisional: true,
  },
  {
    id: "cue-14-projects",
    text: "Experiments started becoming projects.",
    startSec: 99.1,
    typingEndSec: 101.7,
    holdEndSec: 103.7,
    fadeOutEndSec: 104.6,
    wordSpans: buildNaturalWordSpans(
      "Experiments started becoming projects.",
      99.1,
      101.7
    ),
    placementMode: "creationSideMinimal",
    provisional: true,
  },
  {
    id: "cue-15-learn-fail-create",
    text: "And those projects became opportunities to learn, fail, improve, and create.",
    startSec: 105.0,
    typingEndSec: 109.8,
    holdEndSec: 112.9,
    fadeOutEndSec: 114.2,
    wordSpans: buildNaturalWordSpans(
      "And those projects became opportunities to learn, fail, improve, and create.",
      105.0,
      109.8
    ),
    placementMode: "creationSideMinimal",
    provisional: true,
  },
] as const;

export const IDENTITY_TYPED_CUE: TypedCueSpec = {
  id: "cue-03-identity",
  text: "I am Saicharan",
  startSec: 10.4,
  typingEndSec: 12.1,
  holdEndSec: 13.15,
  fadeOutEndSec: 13.95,
  wordSpans: buildNaturalWordSpans("I am Saicharan", 10.4, 12.1),
  placementMode: "centeredIdentity",
  provisional: true,
};

export const MIND_TITLE_TYPED_CUE: TypedCueSpec = {
  id: "cue-mind-title",
  text: "THE MIND",
  startSec: 40.0,
  typingEndSec: 40.85,
  holdEndSec: 43.2,
  fadeOutEndSec: 43.95,
  wordSpans: buildNaturalWordSpans("THE MIND", 40.0, 40.85),
  placementMode: "mindSideMinimal",
  provisional: true,
};

export const MIND_SUBTITLE_TYPED_CUE: TypedCueSpec = {
  id: "cue-mind-subtitle",
  text: "Where logic meets imagination.",
  startSec: 41.05,
  typingEndSec: 42.35,
  holdEndSec: 43.2,
  fadeOutEndSec: 43.95,
  wordSpans: buildNaturalWordSpans("Where logic meets imagination.", 41.05, 42.35),
  placementMode: "mindSideMinimal",
  provisional: true,
};

export const DIALOGUE_CUES: readonly DialogueCue[] = [
  {
    id: "cue-01-before",
    phase: "INTRO_DIALOGUE",
    text: "Before I tell you what I build...",
    startSec: 1.4,
    endSec: 4.35,
    placementMode: "centeredIntro",
    provisional: true,
  },
  {
    id: "cue-02-who-i-am",
    phase: "INTRO_DIALOGUE",
    text: "Let me tell you a little about who I am.",
    startSec: 4.5,
    endSec: 8.0,
    placementMode: "centeredIntro",
    provisional: true,
  },
  {
    id: "cue-03-identity",
    phase: "IDENTITY_REVEAL",
    text: "Hey, I'm Saicharan.",
    startSec: 10.4,
    endSec: 13.15,
    placementMode: "centeredIdentity",
    provisional: true,
  },
  {
    id: "cue-04-curious-mind",
    phase: "PORTRAIT_HOLD",
    text: "A curious mind, a technology enthusiast, and someone who has always been fascinated by what's possible.",
    startSec: 21.2,
    endSec: 25.6,
    placementMode: "portraitSideMinimal",
    provisional: true,
  },
  {
    id: "cue-05-wondering",
    phase: "PORTRAIT_HOLD",
    text: "I'm the kind of person who sees a new technology and immediately starts wondering...",
    startSec: 25.8,
    endSec: 29.7,
    placementMode: "portraitSideMinimal",
    provisional: true,
  },
  {
    id: "cue-06-not-just-code",
    phase: "EXPLORATION_MIND_HOLD",
    text: "For me, technology has never been limited to just writing code.",
    startSec: 44.1,
    endSec: 48.2,
    placementMode: "mindSideMinimal",
    provisional: true,
  },
  {
    id: "cue-07-endless-space",
    phase: "INFINITE_EXPLORATION",
    text: "It's an endless space to explore, experiment, question, and create.",
    startSec: 52.2,
    endSec: 58.1,
    placementMode: "explorationSideMinimal",
    provisional: true,
  },
  {
    id: "cue-08-discovery",
    phase: "EXPLORATION_DISCOVERY",
    text: "From software development to artificial intelligence, from discovering new tools to imagining entirely new products...",
    startSec: 59.0,
    endSec: 67.2,
    placementMode: "explorationSideMinimal",
    provisional: true,
  },
  {
    id: "cue-09-curiosity",
    phase: "EXPLORATION_CURIOSITY",
    text: "There's always something that catches my curiosity.",
    startSec: 68.1,
    endSec: 73.9,
    placementMode: "explorationSideMinimal",
    provisional: true,
  },
  {
    id: "cue-10-realised",
    phase: "CONNECTION_REALIZATION",
    text: "And somewhere along this journey, I realised something.",
    startSec: 74.2,
    endSec: 79.5,
    placementMode: "connectionSideMinimal",
    provisional: true,
  },
  {
    id: "cue-11-not-just-others",
    phase: "CONNECTION_IDEAS",
    text: "I didn't just want to explore what others had built.",
    startSec: 80.0,
    endSec: 85.7,
    placementMode: "connectionSideMinimal",
    provisional: true,
  },
  {
    id: "cue-12-build-my-own",
    phase: "CONNECTION_PURPOSE",
    text: "I wanted to build something of my own.",
    startSec: 86.4,
    endSec: 92.8,
    placementMode: "connectionSideMinimal",
    provisional: true,
  },
  {
    id: "cue-13-experiments",
    phase: "CREATION_EXPERIMENTS",
    text: "Ideas started becoming experiments.",
    startSec: 93.3,
    endSec: 98.5,
    placementMode: "creationSideMinimal",
    provisional: true,
  },
  {
    id: "cue-14-projects",
    phase: "CREATION_PROJECTS",
    text: "Experiments started becoming projects.",
    startSec: 99.1,
    endSec: 104.6,
    placementMode: "creationSideMinimal",
    provisional: true,
  },
  {
    id: "cue-15-learn-fail-create",
    phase: "CREATION_LEARN_ITERATE",
    text: "And those projects became opportunities to learn, fail, improve, and create.",
    startSec: 105.0,
    endSec: 114.2,
    placementMode: "creationSideMinimal",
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

export function phaseProgressAtTime(seconds: number): number {
  const t = Math.max(0, seconds);
  for (let i = TIMELINE_PHASES.length - 1; i >= 0; i--) {
    const p = TIMELINE_PHASES[i];
    if (t >= p.startSec) {
      const span = Math.max(0.001, p.endSec - p.startSec);
      return Math.max(0, Math.min(1, (t - p.startSec) / span));
    }
  }
  return 0;
}

export function dialogueCueAtTime(seconds: number): DialogueCue | null {
  for (const cue of DIALOGUE_CUES) {
    if (seconds >= cue.startSec && seconds <= cue.endSec) {
      return cue;
    }
  }
  return null;
}

export function activeTypedDialogueCueAtTime(seconds: number): TypedCueSpec | null {
  for (const cue of TYPED_DIALOGUE_CUES) {
    if (
      seconds >= cue.startSec &&
      (cue.fadeOutEndSec === undefined || seconds < cue.fadeOutEndSec)
    ) {
      return cue;
    }
  }
  return null;
}
