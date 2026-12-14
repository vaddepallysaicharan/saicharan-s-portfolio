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
  bundleReady?: boolean;
}

function MonochromeSoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      {muted ? (
        <>
          <line x1="22" y1="9" x2="16" y2="15" />
          <line x1="16" y1="9" x2="22" y2="15" />
        </>
      ) : (
        <>
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
        </>
      )}
    </svg>
  );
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
  bundleReady = true,
}: IntroOverlayProps) {
  const [snap, setSnap] = useState<CinematicPlaybackSnapshot>(() =>
    controller.getSnapshot()
  );

  useEffect(() => {
    return controller.subscribe(setSnap);
  }, [controller]);

  useEffect(() => {
    onAudioAttached();
    const audio = audioRef.current;
    return () => { audio?.pause(); };
  }, [onAudioAttached, narrationSrc, audioRef]);

  const timelineSec = snap.timelineSec;
  const activeCaptionCue = snap.portfolioUnlocked
    ? null
    : activeTypedDialogueCueAtTime(timelineSec);
  const captionMode: TextPlacementMode = activeCaptionCue?.placementMode ?? "centeredIntro";
  const inBlackout =
    bundleReady &&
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
          <audio
            ref={audioRef}
            src={narrationSrc}
            preload="auto"
            playsInline
            aria-hidden="true"
          />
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
            {narrationSrc &&
              !snap.muted &&
              snap.audioStatus !== "failed" &&
              (snap.audioNeedsGesture || snap.audioStatus === "blocked") && (
                <button
                  type="button"
                  className="ctrl-btn"
                  onClick={() => controller.enableAudioFromGesture()}
                  aria-label="Enable voiceover narration"
                >
                  <MonochromeSoundIcon muted={false} />
                  <span>Enable Sound</span>
                </button>
              )}
            {narrationSrc &&
              (snap.muted ||
                (snap.audioStatus !== "blocked" && !snap.audioNeedsGesture)) && (
                <button
                  type="button"
                  className="ctrl-btn"
                  disabled={snap.audioStatus === "failed" && !snap.muted}
                  onClick={() => controller.toggleMute()}
                  aria-label={
                    snap.muted
                      ? "Unmute narration"
                      : snap.audioStatus === "failed"
                        ? "Narration audio unavailable"
                        : "Mute narration"
                  }
                >
                  <MonochromeSoundIcon
                    muted={snap.muted || snap.audioStatus === "failed"}
                  />
                  <span>
                    {snap.muted
                      ? "Sound Off"
                      : snap.audioStatus === "failed"
                        ? "Audio Unavailable"
                        : snap.audioStatus === "playing" ? "Sound On" : "Sound Enabled"}
                  </span>
                </button>
              )}
            <button
              type="button"
              className="ctrl-btn"
              onClick={() => controller.togglePlay()}
              aria-label={snap.playing ? "Pause introduction" : "Resume introduction"}
            >
              {snap.playing ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              className="ctrl-btn skip-intro-btn"
              onClick={() => controller.skipIntro()}
              aria-label="Skip opening introduction"
            >
              Skip Intro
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
