"use client";

import {
  activeTypedDialogueCueAtTime,
  IDENTITY_TYPED_CUE,
} from "../lib/cinematicTimeline";
import type { TextPlacementMode } from "../lib/formationTypes";
import { CinematicTypedText } from "./CinematicTypedText";

const PLACEMENT_CONTAINER_CLASSES: Record<TextPlacementMode, string> = {
  centeredIntro: "dialogue-caption-region dialogue-slot--centeredIntro",
  centeredIdentity: "dialogue-caption-region dialogue-slot--centeredIdentity",
  portraitSideMinimal: "dialogue-caption-region dialogue-slot--portraitSideMinimal",
  mindSideMinimal: "dialogue-caption-region dialogue-slot--mindSideMinimal",
  explorationSideMinimal: "dialogue-caption-region dialogue-slot--explorationSideMinimal",
  connectionSideMinimal: "dialogue-caption-region dialogue-slot--connectionSideMinimal",
};

const PLACEMENT_TEXT_CLASSES: Record<TextPlacementMode, string> = {
  centeredIntro: "dialogue-caption dialogue-caption--centeredIntro",
  centeredIdentity: "intro-dialogue",
  portraitSideMinimal: "dialogue-caption dialogue-caption--portraitSideMinimal",
  mindSideMinimal: "dialogue-caption dialogue-caption--mindSideMinimal",
  explorationSideMinimal: "dialogue-caption dialogue-caption--explorationSideMinimal",
  connectionSideMinimal: "dialogue-caption dialogue-caption--connectionSideMinimal",
};

export interface IntroOverlayProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  timelineSec: number;
  reducedMotion: boolean;
  introCompleted: boolean;
  narrationSrc?: string;
  audioRef: React.RefObject<HTMLAudioElement | null>;
  audioNeedsGesture: boolean;
  onStartAudio: () => void;
  onSkip: () => void;
}

/**
 * Decoupled HTML layer with scene-aware placement modes:
 * centeredIntro inside the floating void, centeredIdentity on pure black,
 * and portraitSideMinimal / mindSideMinimal in surrounding empty negative space.
 */
export function IntroOverlay({
  containerRef,
  timelineSec,
  reducedMotion,
  introCompleted,
  narrationSrc,
  audioRef,
  audioNeedsGesture,
  onStartAudio,
  onSkip,
}: IntroOverlayProps) {
  const activeCaptionCue = activeTypedDialogueCueAtTime(timelineSec);
  const captionMode: TextPlacementMode = activeCaptionCue?.placementMode ?? "centeredIntro";

  return (
    <div ref={containerRef} className="intro-overlay-layer">
      {narrationSrc && (
        <audio ref={audioRef} src={narrationSrc} preload="auto" aria-hidden="true" />
      )}

      {/* Phase 03 centered identity typing reveal ("I am Saicharan") */}
      <CinematicTypedText
        cue={IDENTITY_TYPED_CUE}
        timelineSec={timelineSec}
        reducedMotion={reducedMotion}
        as="h1"
        className={PLACEMENT_TEXT_CLASSES[IDENTITY_TYPED_CUE.placementMode]}
      />

      {/* Composition-aware dialogue region */}
      <div
        className={PLACEMENT_CONTAINER_CLASSES[captionMode]}
        data-placement-mode={activeCaptionCue ? captionMode : undefined}
        aria-live="polite"
      >
        <CinematicTypedText
          cue={activeCaptionCue}
          timelineSec={timelineSec}
          reducedMotion={reducedMotion}
          as="p"
          className={PLACEMENT_TEXT_CLASSES[captionMode]}
        />
      </div>

      {narrationSrc && audioNeedsGesture && !introCompleted && (
        <button
          type="button"
          className="audio-entry-btn"
          onClick={onStartAudio}
          aria-label="Enable narration audio"
        >
          ENABLE VOICEOVER
        </button>
      )}

      {!introCompleted && (
        <button
          type="button"
          className="skip-intro-btn"
          onClick={onSkip}
          aria-label="Skip opening introduction"
        >
          SKIP INTRO
        </button>
      )}

      <div className="scroll-cue" aria-hidden="true">
        <span className="scroll-cue-label">SCROLL</span>
        <span className="scroll-cue-line" />
      </div>
    </div>
  );
}
