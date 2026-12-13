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
  { id: "SPARK_LEARNING", startSec: 114.5, endSec: 122.2 },
  { id: "SPARK_CURIOSITY", startSec: 122.2, endSec: 130.0 },
  { id: "SPARK_TOMORROW", startSec: 130.0, endSec: 139.2 },
  { id: "SPARK_JOURNEY", startSec: 139.2, endSec: 146.5 },
  { id: "SPARK_IDENTITY", startSec: 146.5, endSec: 154.5 },
  { id: "SPARK_FINAL_HOLD", startSec: 154.5, endSec: 155.3 },
  { id: "PAGE_FORMATION", startSec: 155.3, endSec: 161.2 },
] as const;

export const TIMELINE_TOTAL_DURATION = 161.2;

/**
 * Synchronized dialogue captions & narration cues sourced from
 * reference-assets/Beyond_the_Code_Voiceover_Script.pdf.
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
  {
    id: "cue-16-still-learning",
    text: "I'm still learning.",
    startSec: 114.8,
    typingEndSec: 116.1,
    holdEndSec: 117.1,
    fadeOutEndSec: 117.6,
    wordSpans: buildNaturalWordSpans("I'm still learning.", 114.8, 116.1),
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-17-still-exploring",
    text: "Still exploring.",
    startSec: 117.7,
    typingEndSec: 118.9,
    holdEndSec: 119.7,
    fadeOutEndSec: 120.1,
    wordSpans: buildNaturalWordSpans("Still exploring.", 117.7, 118.9),
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-18-figuring-out",
    text: "Still figuring things out.",
    startSec: 120.2,
    typingEndSec: 121.4,
    holdEndSec: 121.9,
    fadeOutEndSec: 122.3,
    wordSpans: buildNaturalWordSpans("Still figuring things out.", 120.2, 121.4),
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-19-dont-know-everything",
    text: "I don't claim to know everything.",
    startSec: 122.5,
    typingEndSec: 124.2,
    holdEndSec: 125.0,
    fadeOutEndSec: 125.5,
    wordSpans: buildNaturalWordSpans(
      "I don't claim to know everything.",
      122.5,
      124.2
    ),
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-20-never-stop-curious",
    text: "But I know that I never want to stop being curious.",
    startSec: 125.7,
    typingEndSec: 128.4,
    holdEndSec: 129.3,
    fadeOutEndSec: 129.9,
    wordSpans: buildNaturalWordSpans(
      "But I know that I never want to stop being curious.",
      125.7,
      128.4
    ),
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-21-best-part-today",
    text: "Because for me, the best part of technology isn't knowing what's possible today.",
    startSec: 130.2,
    typingEndSec: 133.9,
    holdEndSec: 134.8,
    fadeOutEndSec: 135.3,
    wordSpans: buildNaturalWordSpans(
      "Because for me, the best part of technology isn't knowing what's possible today.",
      130.2,
      133.9
    ),
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-22-possible-tomorrow",
    text: "It's discovering what might be possible tomorrow.",
    startSec: 135.5,
    typingEndSec: 138.1,
    holdEndSec: 138.8,
    fadeOutEndSec: 139.2,
    wordSpans: buildNaturalWordSpans(
      "It's discovering what might be possible tomorrow.",
      135.5,
      138.1
    ),
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-23-my-journey",
    text: "This is my journey.",
    startSec: 139.5,
    typingEndSec: 140.8,
    holdEndSec: 141.5,
    fadeOutEndSec: 141.9,
    wordSpans: buildNaturalWordSpans("This is my journey.", 139.5, 140.8),
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-24-my-curiosity",
    text: "This is my curiosity.",
    startSec: 142.1,
    typingEndSec: 143.5,
    holdEndSec: 144.1,
    fadeOutEndSec: 144.5,
    wordSpans: buildNaturalWordSpans("This is my curiosity.", 142.1, 143.5),
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-25-way-of-creating",
    text: "This is my way of creating.",
    startSec: 144.6,
    typingEndSec: 145.9,
    holdEndSec: 146.3,
    fadeOutEndSec: 146.6,
    wordSpans: buildNaturalWordSpans("This is my way of creating.", 144.6, 145.9),
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-26-im-saicharan-end",
    text: "I'm Saicharan.",
    startSec: 146.8,
    typingEndSec: 147.9,
    holdEndSec: 148.8,
    fadeOutEndSec: 149.3,
    wordSpans: buildNaturalWordSpans("I'm Saicharan.", 146.8, 147.9),
    placementMode: "centeredClosing",
    provisional: true,
  },
  {
    id: "cue-27-and-this",
    text: "And this...",
    startSec: 149.5,
    typingEndSec: 150.5,
    holdEndSec: 151.4,
    fadeOutEndSec: 151.8,
    wordSpans: buildNaturalWordSpans("And this...", 149.5, 150.5),
    placementMode: "centeredClosing",
    provisional: true,
  },
  {
    id: "cue-28-just-the-beginning",
    text: "Is just the beginning.",
    startSec: 152.0,
    typingEndSec: 153.4,
    holdEndSec: 154.4,
    fadeOutEndSec: 155.0,
    wordSpans: buildNaturalWordSpans("Is just the beginning.", 152.0, 153.4),
    placementMode: "centeredClosing",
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
  {
    id: "cue-16-still-learning",
    phase: "SPARK_LEARNING",
    text: "I'm still learning.",
    startSec: 114.8,
    endSec: 117.6,
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-17-still-exploring",
    phase: "SPARK_LEARNING",
    text: "Still exploring.",
    startSec: 117.7,
    endSec: 120.1,
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-18-figuring-out",
    phase: "SPARK_LEARNING",
    text: "Still figuring things out.",
    startSec: 120.2,
    endSec: 122.3,
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-19-dont-know-everything",
    phase: "SPARK_CURIOSITY",
    text: "I don't claim to know everything.",
    startSec: 122.5,
    endSec: 125.5,
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-20-never-stop-curious",
    phase: "SPARK_CURIOSITY",
    text: "But I know that I never want to stop being curious.",
    startSec: 125.7,
    endSec: 129.9,
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-21-best-part-today",
    phase: "SPARK_TOMORROW",
    text: "Because for me, the best part of technology isn't knowing what's possible today.",
    startSec: 130.2,
    endSec: 135.3,
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-22-possible-tomorrow",
    phase: "SPARK_TOMORROW",
    text: "It's discovering what might be possible tomorrow.",
    startSec: 135.5,
    endSec: 139.2,
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-23-my-journey",
    phase: "SPARK_JOURNEY",
    text: "This is my journey.",
    startSec: 139.5,
    endSec: 141.9,
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-24-my-curiosity",
    phase: "SPARK_JOURNEY",
    text: "This is my curiosity.",
    startSec: 142.1,
    endSec: 144.5,
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-25-way-of-creating",
    phase: "SPARK_JOURNEY",
    text: "This is my way of creating.",
    startSec: 144.6,
    endSec: 146.6,
    placementMode: "sparkSideMinimal",
    provisional: true,
  },
  {
    id: "cue-26-im-saicharan-end",
    phase: "SPARK_IDENTITY",
    text: "I'm Saicharan.",
    startSec: 146.8,
    endSec: 149.3,
    placementMode: "centeredClosing",
    provisional: true,
  },
  {
    id: "cue-27-and-this",
    phase: "SPARK_IDENTITY",
    text: "And this...",
    startSec: 149.5,
    endSec: 151.8,
    placementMode: "centeredClosing",
    provisional: true,
  },
  {
    id: "cue-28-just-the-beginning",
    phase: "SPARK_IDENTITY",
    text: "Is just the beginning.",
    startSec: 152.0,
    endSec: 155.0,
    placementMode: "centeredClosing",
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
