"use client";

import { useEffect, useRef } from "react";

export interface IntroOverlayProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  introCompleted: boolean;
  narrationSrc?: string;
  onSkip: () => void;
}

/**
 * Decoupled HTML layer for Task 03.1 opening dialogue ("I am Saicharan."),
 * discreet Skip Intro action, and subtle post-formation scroll cue.
 * Opacity values are driven via CSS custom properties from the single R3F loop.
 */
export function IntroOverlay({
  containerRef,
  introCompleted,
  narrationSrc,
  onSkip,
}: IntroOverlayProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!narrationSrc) return;
    const audio = audioRef.current;
    if (!audio) return;

    const tryPlayOnGesture = () => {
      if (audio.paused) {
        audio.play().catch(() => {
          // Respect browser autoplay restrictions silently.
        });
      }
    };

    window.addEventListener("pointerdown", tryPlayOnGesture, { once: true, passive: true });
    window.addEventListener("keydown", tryPlayOnGesture, { once: true });
    return () => {
      window.removeEventListener("pointerdown", tryPlayOnGesture);
      window.removeEventListener("keydown", tryPlayOnGesture);
    };
  }, [narrationSrc]);

  return (
    <div ref={containerRef} className="intro-overlay-layer">
      {narrationSrc && (
        <audio ref={audioRef} src={narrationSrc} preload="metadata" aria-hidden="true" />
      )}

      <p className="intro-dialogue" aria-live="polite">
        I am Saicharan.
      </p>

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
