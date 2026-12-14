"use client";

import { useEffect, useState } from "react";
import type {
  CinematicController,
  CinematicPlaybackSnapshot,
} from "../lib/cinematicController";
import {
  activeTypedDialogueCueAtTime,
  IDENTITY_TYPED_CUE,
  TIMELINE_MARKERS,
} from "../lib/cinematicTimeline";
import type { TextPlacementMode } from "../lib/formationTypes";
import { CinematicTypingText } from "./CinematicTypingText";
import { MindTypography } from "./MindTypography";

const PLACEMENT_CONTAINER_CLASSES: Record<TextPlacementMode, string> = {
  centeredIntro: "dialogue-caption-region dialogue-slot--centeredIntro",
  centeredIdentity: "dialogue-caption-region dialogue-slot--centeredIdentity",
  portraitSideMinimal: "dialogue-caption-region dialogue-slot--portraitSideMinimal",
  mindSideMinimal: "dialogue-caption-region dialogue-slot--mindSideMinimal",
  explorationSideMinimal: "dialogue-caption-region dialogue-slot--explorationSideMinimal",
  connectionSideMinimal: "dialogue-caption-region dialogue-slot--connectionSideMinimal",
  creationSideMinimal: "dialogue-caption-region dialogue-slot--creationSideMinimal",
  sparkSideMinimal: "dialogue-caption-region dialogue-slot--sparkSideMinimal",
  centeredClosing: "dialogue-caption-region dialogue-slot--centeredClosing",
};

const PLACEMENT_TEXT_CLASSES: Record<TextPlacementMode, string> = {
  centeredIntro: "dialogue-caption dialogue-caption--centeredIntro",
  centeredIdentity: "intro-dialogue",
  portraitSideMinimal: "dialogue-caption dialogue-caption--portraitSideMinimal",
  mindSideMinimal: "dialogue-caption dialogue-caption--mindSideMinimal",
  explorationSideMinimal: "dialogue-caption dialogue-caption--explorationSideMinimal",
  connectionSideMinimal: "dialogue-caption dialogue-caption--connectionSideMinimal",
  creationSideMinimal: "dialogue-caption dialogue-caption--creationSideMinimal",
  sparkSideMinimal: "dialogue-caption dialogue-caption--sparkSideMinimal",
  centeredClosing: "dialogue-caption dialogue-caption--centeredClosing",
};

export interface IntroOverlayProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  controller: CinematicController;
  narrationSrc?: string;
  audioRef: React.RefObject<HTMLAudioElement | null>;
  onAudioAttached: () => void;
}

/**
 * Isolated HTML overlay layer subscribing directly to CinematicController.
 * Keeps typing updates completely decoupled from the React Three Fiber Canvas.
 */
export function IntroOverlay({
  containerRef,
  controller,
  narrationSrc,
  audioRef,
  onAudioAttached,
}: IntroOverlayProps) {
  const [snap, setSnap] = useState<CinematicPlaybackSnapshot>(() =>
    controller.getSnapshot()
  );

  useEffect(() => {
    return controller.subscribe(setSnap);
  }, [controller]);

  useEffect(() => {
    onAudioAttached();
  }, [onAudioAttached, narrationSrc]);

  const timelineSec = snap.timelineSec;
  const activeCaptionCue = snap.portfolioUnlocked
    ? null
    : activeTypedDialogueCueAtTime(timelineSec);
  const captionMode: TextPlacementMode = activeCaptionCue?.placementMode ?? "centeredIntro";
  const inBlackout =
    timelineSec >= TIMELINE_MARKERS.blackoutControlsStart &&
    timelineSec < TIMELINE_MARKERS.blackoutControlsEnd;

  return (
    <>
      <div
        ref={containerRef}
        className="intro-overlay-layer"
        data-playback-mode={snap.mode}
      >
        {narrationSrc && (
          <audio ref={audioRef} src={narrationSrc} preload="auto" aria-hidden="true" />
        )}

        {/* Phase 03 centered identity typing reveal ("I am Saicharan") */}
        {!snap.portfolioUnlocked && (
          <CinematicTypingText
            cue={IDENTITY_TYPED_CUE}
            timelineSec={timelineSec}
            reducedMotion={snap.reducedMotion}
            as="h1"
            className={PLACEMENT_TEXT_CLASSES[IDENTITY_TYPED_CUE.placementMode]}
          />
        )}

        {/* Composition-aware dialogue region */}
        <div
          className={PLACEMENT_CONTAINER_CLASSES[captionMode]}
          data-placement-mode={activeCaptionCue ? captionMode : undefined}
          aria-live="polite"
        >
          <CinematicTypingText
            cue={activeCaptionCue}
            timelineSec={timelineSec}
            reducedMotion={snap.reducedMotion}
            as="p"
            className={PLACEMENT_TEXT_CLASSES[captionMode]}
          />
        </div>

        {/* Subtle pause-mode manual exploration cue */}
        {snap.pausedManual && !inBlackout && (
          <div className="manual-explore-hint" aria-live="off">
            SCROLL TO EXPLORE
          </div>
        )}

        {/* Discreet minimal playback controls in bottom-right corner */}
        {!snap.portfolioUnlocked && (
          <nav
            className={`playback-controls${inBlackout ? " playback-controls--blackout" : ""}`}
            aria-label="Cinematic playback controls"
          >
            {narrationSrc && snap.audioNeedsGesture && (
              <button
                type="button"
                className="ctrl-btn"
                onClick={() => controller.enableAudioFromGesture()}
                aria-label="Enable voiceover narration"
              >
                ENABLE VOICEOVER
              </button>
            )}
            {narrationSrc && !snap.audioNeedsGesture && (
              <button
                type="button"
                className="ctrl-btn"
                onClick={() => controller.toggleMute()}
                aria-label={snap.muted ? "Unmute narration" : "Mute narration"}
              >
                {snap.muted ? "SOUND OFF" : "SOUND ON"}
              </button>
            )}
            <button
              type="button"
              className="ctrl-btn"
              onClick={() => controller.togglePlay()}
              aria-label={snap.playing ? "Pause introduction" : "Resume introduction"}
            >
              {snap.playing ? "PAUSE" : "PLAY"}
            </button>
            <button
              type="button"
              className="ctrl-btn skip-intro-btn"
              onClick={() => controller.skipIntro()}
              aria-label="Skip opening introduction"
            >
              SKIP INTRO
            </button>
          </nav>
        )}
      </div>

      {!snap.portfolioUnlocked && (
        <MindTypography
          timelineSec={timelineSec}
          reducedMotion={snap.reducedMotion}
        />
      )}
    </>
  );
}
