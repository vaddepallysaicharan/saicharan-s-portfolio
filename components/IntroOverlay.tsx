"use client";

import type { DialogueCue } from "../lib/formationTypes";

export interface IntroOverlayProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  introCompleted: boolean;
  narrationSrc?: string;
  audioRef: React.RefObject<HTMLAudioElement | null>;
  audioNeedsGesture: boolean;
  activeCue: DialogueCue | null;
  onStartAudio: () => void;
  onSkip: () => void;
}

/**
 * Decoupled HTML layer for Phase 03 ("I am Saicharan"), discreet Skip Intro,
 * optional browser-autoplay audio entry, and screen-reader narration cue announcements.
 */
export function IntroOverlay({
  containerRef,
  introCompleted,
  narrationSrc,
  audioRef,
  audioNeedsGesture,
  activeCue,
  onStartAudio,
  onSkip,
}: IntroOverlayProps) {
  return (
    <div ref={containerRef} className="intro-overlay-layer">
      {narrationSrc && (
        <audio ref={audioRef} src={narrationSrc} preload="auto" aria-hidden="true" />
      )}

      {/* Exact Phase 03 identity typography on pure #000000 blackout */}
      <h1 className="intro-dialogue">I am Saicharan</h1>

      {/* Screen-reader-only live narration cue sync (no visible captions during dialogue) */}
      <p className="sr-only" aria-live="polite">
        {activeCue ? activeCue.text : ""}
      </p>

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
