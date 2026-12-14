import type {
  DialogueCue,
  SilentIntervalSpec,
  TimelinePhaseId,
} from "./formationTypes";
import {
  createTypedCue,
  type PhraseGapSpec,
  type TypedCueSpec,
} from "./typingSync";

/**
 * Single authoritative handoff & interface-construction timing configuration
 * shared across `cinematicTimeline`, `interfaceAssemblyProgress`, `InterfaceAssemblyCanvas`,
 * `ParticleCloud`, `PortfolioHero`, and `ClientStage`.
 */
export const HANDOFF_TIMING = {
  prestageStart: 106.79,
  finalDialogueStart: 109.68,
  finalDialogueTypingEnd: 110.68,
  finalDialogueHoldSec: 0.65,
  finalDialogueFadeSec: 0.27,
  pageFormationStart: 111.6,
  closurePeak: 112.25,
  redistributionStart: 112.3,
  constructionStart: 112.75,
  htmlHandoffStart: 114.35,
  totalDuration: 115.05,
} as const;

/**
 * Authoritative timeline boundary markers synchronized 1:1 with the non-destructive
 * derived voiceover asset (`public/audio/intro-voiceover.wav`), preserving
 * the untouched original recording (`Generated Audio December 14, 2026 - 1_21AM.wav`,
 * 82.520s) without time-stretching or cutting words.
 */
export const TIMELINE_MARKERS = {
  totalDuration: HANDOFF_TIMING.totalDuration,
  origAudioDuration: 82.52,
  insertedSilenceTotal: 32.53,

  // Phase boundaries
  voidStart: 0.0,
  introDialogueStart: 1.2,
  introDialogueEnd: 5.08,
  voidFadeStart: 5.05,
  voidFadeEnd: 6.15,
  blackoutStart: 6.15,
  blackoutEnd: 7.58,
  blackoutControlsStart: 6.15,
  blackoutControlsEnd: 10.65,
  identityStart: 8.05,
  identityTypingEnd: 9.52,
  identityHoldEnd: 10.05,
  identityFadeEnd: 10.62,

  edgeEntryStart: 10.65,
  portraitFormStart: 13.45,
  portraitHoldStart: 17.3,
  portraitFractureStart: 28.87,
  fragmentUnravelStart: 31.8,
  mindFormStart: 34.6,
  mindHoldStart: 37.2,
  explorationMindHoldStart: 38.7,
  neuralExpansionStart: 42.28,
  infiniteExplorationStart: 44.5,
  explorationDiscoveryStart: 49.0,
  explorationCuriosityStart: 55.65,
  connectionRealizationStart: 59.89,
  connectionIdeasStart: 63.8,
  connectionPurposeStart: 66.75,
  creationExperimentsStart: 70.6,
  creationProjectsStart: 73.15,
  creationLearnIterateStart: 75.4,
  sparkLearningStart: 81.7,
  sparkCuriosityStart: 85.8,
  sparkTomorrowStart: 92.2,
  sparkJourneyStart: 100.1,
  sparkIdentityStart: HANDOFF_TIMING.prestageStart,
  sparkFinalHoldStart: HANDOFF_TIMING.finalDialogueTypingEnd,
  pageFormationStart: HANDOFF_TIMING.pageFormationStart,
} as const;

export const TIMELINE_TOTAL_DURATION = TIMELINE_MARKERS.totalDuration;

/**
 * Explicit silent intervals inserted at verified quiet pause midpoints of the
 * supplied voiceover so blackouts, identity reveal, portrait assembly, and sculptural
 * transformations hold cleanly without compressing speech.
 */
export const SILENT_INTERVALS: readonly SilentIntervalSpec[] = [
  {
    id: "sil-01-void-leadin",
    startSec: 0.0,
    endSec: 1.2,
    durationSec: 1.2,
    origAnchorSec: 0.0,
    purpose: "Opening infinite 3D void before first dialogue begins",
  },
  {
    id: "sil-02-blackout",
    startSec: 5.0752,
    endSec: 7.5852,
    durationSec: 2.51,
    origAnchorSec: 3.8752,
    purpose: "Complete particle disappearance and silent pure-black pause",
  },
  {
    id: "sil-03-portrait-build",
    startSec: 9.8253,
    endSec: 17.3353,
    durationSec: 7.51,
    origAnchorSec: 6.1153,
    purpose: "Identity text fade-out, edge particle entry, and full portrait reconstruction",
  },
  {
    id: "sil-04-fracture-to-mind",
    startSec: 28.87,
    endSec: 38.7,
    durationSec: 9.83,
    origAnchorSec: 17.65,
    purpose: "Chiseled portrait fracture, flowing neural unravel, Mind formation, and THE MIND title reveal",
  },
  {
    id: "sil-05-neural-expansion",
    startSec: 42.2752,
    endSec: 43.6852,
    durationSec: 1.41,
    origAnchorSec: 21.2252,
    purpose: "Neural threads release outward into expansive 3D space",
  },
  {
    id: "sil-06-curiosity-settle",
    startSec: 58.5951,
    endSec: 59.8851,
    durationSec: 1.29,
    origAnchorSec: 36.1351,
    purpose: "Exploration Curiosity hold settling into Connection realization",
  },
  {
    id: "sil-07-purpose-nexus",
    startSec: 69.23,
    endSec: 70.6,
    durationSec: 1.37,
    origAnchorSec: 45.48,
    purpose: "Connection focal nexus luminous pulse before Creation begins",
  },
  {
    id: "sil-08-creation-hold",
    startSec: 80.04,
    endSec: 81.7,
    durationSec: 1.66,
    origAnchorSec: 54.92,
    purpose: "Completed Creation sculpture hold before Spark release",
  },
  {
    id: "sil-09-spiral-to-spark",
    startSec: 105.2855,
    endSec: 106.7855,
    durationSec: 1.5,
    origAnchorSec: 78.5055,
    purpose: "Particle spiral convergence to single luminous center spark before closing lines",
  },
  {
    id: "sil-10-final-hold-handoff",
    startSec: HANDOFF_TIMING.finalDialogueTypingEnd,
    endSec: HANDOFF_TIMING.totalDuration,
    durationSec: Number(
      (HANDOFF_TIMING.totalDuration - HANDOFF_TIMING.finalDialogueTypingEnd).toFixed(2)
    ),
    origAnchorSec: 82.52,
    purpose: "Final dialogue hold ('Is just the beginning.') and complete particle-to-interface portfolio formation",
  },
] as const;

export interface PhaseTiming {
  readonly id: TimelinePhaseId;
  readonly startSec: number;
  readonly endSec: number;
}

export const TIMELINE_PHASES: readonly PhaseTiming[] = [
  { id: "VOID_PARTICLES", startSec: 0.0, endSec: 1.2 },
  { id: "INTRO_DIALOGUE", startSec: 1.2, endSec: 5.08 },
  { id: "PARTICLE_DISAPPEARANCE", startSec: 5.08, endSec: 6.15 },
  { id: "BLACKOUT", startSec: 6.15, endSec: 7.58 },
  { id: "IDENTITY_REVEAL", startSec: 7.58, endSec: 9.95 },
  { id: "IDENTITY_FADE_OUT", startSec: 9.95, endSec: 10.65 },
  { id: "EDGE_PARTICLE_ENTRY", startSec: 10.65, endSec: 13.45 },
  { id: "PORTRAIT_FORMATION", startSec: 13.45, endSec: 17.3 },
  { id: "PORTRAIT_HOLD", startSec: 17.3, endSec: 28.87 },
  { id: "PORTRAIT_FRACTURE", startSec: 28.87, endSec: 31.8 },
  { id: "FRAGMENT_UNRAVEL", startSec: 31.8, endSec: 34.6 },
  { id: "MIND_FORMATION", startSec: 34.6, endSec: 37.2 },
  { id: "MIND_HOLD", startSec: 37.2, endSec: 38.7 },
  { id: "EXPLORATION_MIND_HOLD", startSec: 38.7, endSec: 42.28 },
  { id: "NEURAL_EXPANSION", startSec: 42.28, endSec: 44.5 },
  { id: "INFINITE_EXPLORATION", startSec: 44.5, endSec: 49.0 },
  { id: "EXPLORATION_DISCOVERY", startSec: 49.0, endSec: 55.65 },
  { id: "EXPLORATION_CURIOSITY", startSec: 55.65, endSec: 59.89 },
  { id: "CONNECTION_REALIZATION", startSec: 59.89, endSec: 63.8 },
  { id: "CONNECTION_IDEAS", startSec: 63.8, endSec: 66.75 },
  { id: "CONNECTION_PURPOSE", startSec: 66.75, endSec: 70.6 },
  { id: "CREATION_EXPERIMENTS", startSec: 70.6, endSec: 73.15 },
  { id: "CREATION_PROJECTS", startSec: 73.15, endSec: 75.4 },
  { id: "CREATION_LEARN_ITERATE", startSec: 75.4, endSec: 81.7 },
  { id: "SPARK_LEARNING", startSec: 81.7, endSec: 85.8 },
  { id: "SPARK_CURIOSITY", startSec: 85.8, endSec: 92.2 },
  { id: "SPARK_TOMORROW", startSec: 92.2, endSec: 100.1 },
  { id: "SPARK_JOURNEY", startSec: 100.1, endSec: 106.79 },
  { id: "SPARK_IDENTITY", startSec: HANDOFF_TIMING.prestageStart, endSec: HANDOFF_TIMING.finalDialogueTypingEnd },
  { id: "SPARK_FINAL_HOLD", startSec: HANDOFF_TIMING.finalDialogueTypingEnd, endSec: HANDOFF_TIMING.pageFormationStart },
  { id: "PAGE_FORMATION", startSec: HANDOFF_TIMING.pageFormationStart, endSec: HANDOFF_TIMING.totalDuration },
] as const;

export interface NarratedCueDefinition extends TypedCueSpec {
  readonly phase: TimelinePhaseId;
  readonly origAudioStartSec: number;
  readonly origAudioEndSec: number;
  readonly holdDurationSec: number;
}

function makeCue(spec: {
  id: string;
  phase: TimelinePhaseId;
  text: string;
  origStartSec: number;
  origEndSec: number;
  timelineOffsetSec: number;
  holdDurationSec: number;
  fadeOutDurationSec: number;
  placementMode: TypedCueSpec["placementMode"];
  phraseGaps?: readonly PhraseGapSpec[];
}): NarratedCueDefinition {
  const startSec = Number((spec.origStartSec + spec.timelineOffsetSec).toFixed(3));
  const typingEndSec = Number((spec.origEndSec + spec.timelineOffsetSec).toFixed(3));
  const holdEndSec = Number((typingEndSec + spec.holdDurationSec).toFixed(3));
  const fadeOutEndSec = Number((holdEndSec + spec.fadeOutDurationSec).toFixed(3));
  const typed = createTypedCue({
    id: spec.id,
    text: spec.text,
    startSec,
    typingEndSec,
    holdEndSec,
    fadeOutEndSec,
    placementMode: spec.placementMode,
    phraseGaps: spec.phraseGaps,
    provisional: false,
  });

  return {
    ...typed,
    phase: spec.phase,
    origAudioStartSec: spec.origStartSec,
    origAudioEndSec: spec.origEndSec,
    holdDurationSec: spec.holdDurationSec,
  };
}

/**
 * Complete synchronized caption timeline derived from exact 10ms RMS measurements
 * of `Generated Audio December 14, 2026 - 1_21AM.wav` + verified silent pauses.
 * Note: audio begins Cue 1 slightly past-tense ("what I built") while visual intro
 * displays the approved opening line ("Before I tell you what I build...").
 */
export const TYPED_DIALOGUE_CUES: readonly NarratedCueDefinition[] = [
  makeCue({
    id: "cue-01-before",
    phase: "INTRO_DIALOGUE",
    text: "Before I tell you what I build...",
    origStartSec: 0.0,
    origEndSec: 1.5,
    timelineOffsetSec: 1.2,
    holdDurationSec: 0.25,
    fadeOutDurationSec: 0.17,
    placementMode: "centeredIntro",
  }),
  makeCue({
    id: "cue-02-who-i-am",
    phase: "INTRO_DIALOGUE",
    text: "Let me tell you a little about who I am.",
    origStartSec: 1.95,
    origEndSec: 3.5,
    timelineOffsetSec: 1.2,
    holdDurationSec: 0.22,
    fadeOutDurationSec: 0.16,
    placementMode: "centeredIntro",
  }),
  makeCue({
    id: "cue-04-curious-mind",
    phase: "PORTRAIT_HOLD",
    text: "A curious mind, a technology enthusiast, and someone who has always been fascinated by what's possible.",
    origStartSec: 6.15,
    origEndSec: 12.05,
    timelineOffsetSec: 11.22,
    holdDurationSec: 0.48,
    fadeOutDurationSec: 0.3,
    placementMode: "portraitSideMinimal",
  }),
  makeCue({
    id: "cue-05-wondering",
    phase: "PORTRAIT_HOLD",
    text: "I'm the kind of person who sees a new technology and immediately starts wondering...",
    origStartSec: 12.9,
    origEndSec: 16.95,
    timelineOffsetSec: 11.22,
    holdDurationSec: 0.38,
    fadeOutDurationSec: 0.32,
    placementMode: "portraitSideMinimal",
  }),
  makeCue({
    id: "cue-06-not-just-code",
    phase: "EXPLORATION_MIND_HOLD",
    text: "For me, technology has never been limited to just writing code.",
    origStartSec: 17.85,
    origEndSec: 21.1,
    timelineOffsetSec: 21.05,
    holdDurationSec: 0.2,
    fadeOutDurationSec: 0.22,
    placementMode: "mindSideMinimal",
  }),
  makeCue({
    id: "cue-07-endless-space",
    phase: "INFINITE_EXPLORATION",
    text: "It's an endless space to explore, experiment, question, and create.",
    origStartSec: 21.5,
    origEndSec: 26.0,
    timelineOffsetSec: 22.46,
    holdDurationSec: 0.42,
    fadeOutDurationSec: 0.26,
    placementMode: "explorationSideMinimal",
  }),
  makeCue({
    id: "cue-08-discovery",
    phase: "EXPLORATION_DISCOVERY",
    text: "From software development to artificial intelligence, from discovering new tools to imagining entirely new products...",
    origStartSec: 26.85,
    origEndSec: 32.9,
    timelineOffsetSec: 22.46,
    holdDurationSec: 0.24,
    fadeOutDurationSec: 0.22,
    placementMode: "explorationSideMinimal",
  }),
  makeCue({
    id: "cue-09-curiosity",
    phase: "EXPLORATION_CURIOSITY",
    text: "There's always something that catches my curiosity.",
    origStartSec: 33.4,
    origEndSec: 35.4,
    timelineOffsetSec: 22.46,
    holdDurationSec: 1.25,
    fadeOutDurationSec: 0.4,
    placementMode: "explorationSideMinimal",
  }),
  makeCue({
    id: "cue-10-realised",
    phase: "CONNECTION_REALIZATION",
    text: "And somewhere along this journey, I realised something.",
    origStartSec: 36.3,
    origEndSec: 39.35,
    timelineOffsetSec: 23.75,
    holdDurationSec: 0.45,
    fadeOutDurationSec: 0.3,
    placementMode: "connectionSideMinimal",
  }),
  makeCue({
    id: "cue-11-not-just-others",
    phase: "CONNECTION_IDEAS",
    text: "I didn't just want to explore what others had built.",
    origStartSec: 40.25,
    origEndSec: 42.45,
    timelineOffsetSec: 23.75,
    holdDurationSec: 0.35,
    fadeOutDurationSec: 0.22,
    placementMode: "connectionSideMinimal",
  }),
  makeCue({
    id: "cue-12-build-my-own",
    phase: "CONNECTION_PURPOSE",
    text: "I wanted to build something of my own.",
    origStartSec: 43.1,
    origEndSec: 44.55,
    timelineOffsetSec: 23.75,
    holdDurationSec: 1.2,
    fadeOutDurationSec: 0.42,
    placementMode: "connectionSideMinimal",
  }),
  makeCue({
    id: "cue-13-experiments",
    phase: "CREATION_EXPERIMENTS",
    text: "Ideas started becoming experiments.",
    origStartSec: 45.5,
    origEndSec: 47.75,
    timelineOffsetSec: 25.12,
    holdDurationSec: 0.18,
    fadeOutDurationSec: 0.14,
    placementMode: "creationSideMinimal",
  }),
  makeCue({
    id: "cue-14-projects",
    phase: "CREATION_PROJECTS",
    text: "Experiments started becoming projects.",
    origStartSec: 48.1,
    origEndSec: 49.85,
    timelineOffsetSec: 25.12,
    holdDurationSec: 0.28,
    fadeOutDurationSec: 0.22,
    placementMode: "creationSideMinimal",
  }),
  makeCue({
    id: "cue-15-learn-fail-create",
    phase: "CREATION_LEARN_ITERATE",
    text: "And those projects became opportunities to learn, fail, improve, and create.",
    origStartSec: 50.45,
    origEndSec: 54.7,
    timelineOffsetSec: 25.12,
    holdDurationSec: 1.15,
    fadeOutDurationSec: 0.45,
    placementMode: "creationSideMinimal",
  }),
  makeCue({
    id: "cue-16-still-learning",
    phase: "SPARK_LEARNING",
    text: "I'm still learning.",
    origStartSec: 55.05,
    origEndSec: 55.65,
    timelineOffsetSec: 26.78,
    holdDurationSec: 0.45,
    fadeOutDurationSec: 0.25,
    placementMode: "sparkSideMinimal",
  }),
  makeCue({
    id: "cue-17-still-exploring",
    phase: "SPARK_LEARNING",
    text: "Still exploring.",
    origStartSec: 56.5,
    origEndSec: 57.2,
    timelineOffsetSec: 26.78,
    holdDurationSec: 0.24,
    fadeOutDurationSec: 0.2,
    placementMode: "sparkSideMinimal",
  }),
  makeCue({
    id: "cue-18-figuring-out",
    phase: "SPARK_LEARNING",
    text: "Still figuring things out.",
    origStartSec: 57.7,
    origEndSec: 58.8,
    timelineOffsetSec: 26.78,
    holdDurationSec: 0.1,
    fadeOutDurationSec: 0.08,
    placementMode: "sparkSideMinimal",
  }),
  makeCue({
    id: "cue-19-dont-know-everything",
    phase: "SPARK_CURIOSITY",
    text: "I don't claim to know everything.",
    origStartSec: 59.0,
    origEndSec: 59.85,
    timelineOffsetSec: 26.78,
    holdDurationSec: 0.45,
    fadeOutDurationSec: 0.28,
    placementMode: "sparkSideMinimal",
  }),
  makeCue({
    id: "cue-20-never-stop-curious",
    phase: "SPARK_CURIOSITY",
    text: "But I know that I never want to stop being curious.",
    origStartSec: 60.75,
    origEndSec: 64.85,
    timelineOffsetSec: 26.78,
    holdDurationSec: 0.55,
    fadeOutDurationSec: 0.32,
    placementMode: "sparkSideMinimal",
  }),
  makeCue({
    id: "cue-21-best-part-today",
    phase: "SPARK_TOMORROW",
    text: "Because for me, the best part of technology isn't knowing what's possible today.",
    origStartSec: 65.85,
    origEndSec: 70.05,
    timelineOffsetSec: 26.78,
    holdDurationSec: 0.28,
    fadeOutDurationSec: 0.2,
    placementMode: "sparkSideMinimal",
  }),
  makeCue({
    id: "cue-22-possible-tomorrow",
    phase: "SPARK_TOMORROW",
    text: "It's discovering what might be possible tomorrow.",
    origStartSec: 70.6,
    origEndSec: 72.85,
    timelineOffsetSec: 26.78,
    holdDurationSec: 0.42,
    fadeOutDurationSec: 0.28,
    placementMode: "sparkSideMinimal",
  }),
  makeCue({
    id: "cue-23-my-journey",
    phase: "SPARK_JOURNEY",
    text: "This is my journey.",
    origStartSec: 73.7,
    origEndSec: 74.45,
    timelineOffsetSec: 26.78,
    holdDurationSec: 0.35,
    fadeOutDurationSec: 0.24,
    placementMode: "sparkSideMinimal",
  }),
  makeCue({
    id: "cue-24-my-curiosity",
    phase: "SPARK_JOURNEY",
    text: "This is my curiosity.",
    origStartSec: 75.15,
    origEndSec: 76.15,
    timelineOffsetSec: 26.78,
    holdDurationSec: 0.38,
    fadeOutDurationSec: 0.26,
    placementMode: "sparkSideMinimal",
  }),
  makeCue({
    id: "cue-25-way-of-creating",
    phase: "SPARK_JOURNEY",
    text: "This is my way of creating.",
    origStartSec: 76.95,
    origEndSec: 78.15,
    timelineOffsetSec: 26.78,
    holdDurationSec: 0.72,
    fadeOutDurationSec: 0.35,
    placementMode: "sparkSideMinimal",
  }),
  makeCue({
    id: "cue-26-im-saicharan-end",
    phase: "SPARK_IDENTITY",
    text: "I'm Saicharan.",
    origStartSec: 79.0,
    origEndSec: 79.75,
    timelineOffsetSec: 28.28,
    holdDurationSec: 0.26,
    fadeOutDurationSec: 0.2,
    placementMode: "centeredClosing",
  }),
  makeCue({
    id: "cue-27-and-this",
    phase: "SPARK_IDENTITY",
    text: "And this...",
    origStartSec: 80.3,
    origEndSec: 80.9,
    timelineOffsetSec: 28.28,
    holdDurationSec: 0.22,
    fadeOutDurationSec: 0.18,
    placementMode: "centeredClosing",
  }),
  makeCue({
    id: "cue-28-just-the-beginning",
    phase: "SPARK_IDENTITY",
    text: "Is just the beginning.",
    origStartSec: 81.4,
    origEndSec: 82.4,
    timelineOffsetSec: 28.28,
    holdDurationSec: HANDOFF_TIMING.finalDialogueHoldSec,
    fadeOutDurationSec: HANDOFF_TIMING.finalDialogueFadeSec,
    placementMode: "centeredClosing",
  }),
] as const;

export const IDENTITY_TYPED_CUE: TypedCueSpec = createTypedCue({
  id: "cue-03-identity",
  text: "I am Saicharan",
  startSec: 8.05,
  typingEndSec: 9.52,
  holdEndSec: 10.05,
  fadeOutEndSec: 10.62,
  phraseGaps: [{ afterCharIndex: 4, extraPauseWeight: 4.5 }],
  placementMode: "centeredIdentity",
  provisional: false,
});

export const MIND_TITLE_TYPED_CUE: TypedCueSpec = createTypedCue({
  id: "cue-mind-title",
  text: "THE MIND",
  startSec: 35.8,
  typingEndSec: 36.55,
  holdEndSec: 38.2,
  fadeOutEndSec: 38.68,
  placementMode: "mindSideMinimal",
  provisional: false,
});

export const MIND_SUBTITLE_TYPED_CUE: TypedCueSpec = createTypedCue({
  id: "cue-mind-subtitle",
  text: "Where logic meets imagination.",
  startSec: 36.7,
  typingEndSec: 38.0,
  holdEndSec: 38.25,
  fadeOutEndSec: 38.68,
  placementMode: "mindSideMinimal",
  provisional: false,
});

export const DIALOGUE_CUES: readonly DialogueCue[] = [
  ...TYPED_DIALOGUE_CUES.slice(0, 2).map((c) => ({
    id: c.id,
    phase: c.phase,
    text: c.text,
    startSec: c.startSec,
    endSec: c.fadeOutEndSec ?? c.typingEndSec,
    origAudioStartSec: c.origAudioStartSec,
    origAudioEndSec: c.origAudioEndSec,
    typingEndSec: c.typingEndSec,
    holdEndSec: c.holdEndSec ?? c.typingEndSec,
    placementMode: c.placementMode,
    provisional: false,
  })),
  {
    id: "cue-03-identity",
    phase: "IDENTITY_REVEAL",
    text: "I am Saicharan",
    startSec: IDENTITY_TYPED_CUE.startSec,
    endSec: IDENTITY_TYPED_CUE.fadeOutEndSec ?? 10.62,
    origAudioStartSec: 4.45,
    origAudioEndSec: 5.85,
    typingEndSec: IDENTITY_TYPED_CUE.typingEndSec,
    holdEndSec: IDENTITY_TYPED_CUE.holdEndSec ?? 9.95,
    placementMode: "centeredIdentity",
    provisional: false,
  },
  ...TYPED_DIALOGUE_CUES.slice(2).map((c) => ({
    id: c.id,
    phase: c.phase,
    text: c.text,
    startSec: c.startSec,
    endSec: c.fadeOutEndSec ?? c.typingEndSec,
    origAudioStartSec: c.origAudioStartSec,
    origAudioEndSec: c.origAudioEndSec,
    typingEndSec: c.typingEndSec,
    holdEndSec: c.holdEndSec ?? c.typingEndSec,
    placementMode: c.placementMode,
    provisional: false,
  })),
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
