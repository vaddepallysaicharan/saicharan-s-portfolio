"use client";

import { useEffect, useState, type RefObject } from "react";
import { evaluateTypedCue, type TypedCueSpec } from "../lib/typingSync";

export interface UseTypingClockOptions {
  readonly active: boolean;
  readonly resetKey: string;
  readonly durationSec: number;
  readonly reducedMotion: boolean;
}

/**
 * Deterministic, frame-delta-clamped typing clock for portfolio UI headings, titles, and captions.
 * Clamps per-frame `dt` to `33ms` so WebGL shader compilation or layout stalls never skip
 * intermediate characters, and resets synchronously on `resetKey` changes during render.
 */
export function useTypingClock({
  active,
  resetKey,
  durationSec,
  reducedMotion,
}: UseTypingClockOptions): number {
  const [clock, setClock] = useState<{ key: string; sec: number }>(() => ({
    key: resetKey,
    sec: reducedMotion ? durationSec + 1 : 0,
  }));

  useEffect(() => {
    if (!active || reducedMotion) return;

    let rafId = 0;
    let lastNow = performance.now();
    let elapsed = 0;
    const targetEnd = durationSec + 0.1;

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      elapsed += dt;
      setClock({ key: resetKey, sec: elapsed });
      if (elapsed < targetEnd) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active, resetKey, durationSec, reducedMotion]);

  if (reducedMotion) return durationSec + 1;
  if (!active) return 0;
  return clock.key === resetKey ? clock.sec : 0;
}

/**
 * Observes a section or element once cleanly for viewport entry without scroll hijacking.
 */
export function useSectionEntry(
  ref: RefObject<HTMLElement | null>,
  reducedMotion: boolean,
  threshold = 0.02
): boolean {
  const [entered, setEntered] = useState<boolean>(reducedMotion);

  useEffect(() => {
    if (reducedMotion || entered) return;
    const node = ref.current;
    if (!node) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setEntered(true);
          io.disconnect();
        }
      },
      { threshold: Math.min(threshold, 0.05) }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [ref, entered, reducedMotion, threshold]);

  return reducedMotion || entered;
}

export interface CinematicTypingTextProps {
  cue: TypedCueSpec | null;
  timelineSec: number;
  reducedMotion: boolean;
  as?: "p" | "h1" | "h2" | "h3" | "span";
  id?: string;
  className?: string;
  showCursor?: boolean;
  reserveSpace?: boolean;
}

/**
 * Unified global grapheme-aware character-by-character typing animation component.
 * Reserves complete final wrapped layout with invisible trailing text so zero layout
 * shifts occur, reveals every character individually with punctuation pauses, and keeps
 * screen-reader semantics complete via `aria-label`.
 */
export function CinematicTypingText({
  cue,
  timelineSec,
  reducedMotion,
  as = "p",
  id,
  className = "",
  showCursor = true,
  reserveSpace = false,
}: CinematicTypingTextProps) {
  if (!cue) return null;

  const state = evaluateTypedCue(cue, timelineSec, reducedMotion);
  const Tag = as;

  if (!state.visible) {
    if (!reserveSpace) return null;
    return (
      <Tag
        id={id}
        className={className}
        style={{ opacity: 0 }}
        aria-label={cue.text}
      >
        <span className="typed-ghost" aria-hidden="true">
          {cue.text}
        </span>
      </Tag>
    );
  }

  const chars = cue.chars;
  const fullSlice = chars.slice(0, state.fullChars).join("");
  const activeChar =
    state.fullChars < chars.length ? chars[state.fullChars] : "";
  const restSlice =
    state.fullChars + 1 < chars.length
      ? chars.slice(state.fullChars + 1).join("")
      : "";

  return (
    <Tag
      id={id}
      className={className}
      style={{ opacity: state.containerOpacity }}
      aria-label={cue.text}
    >
      <span aria-hidden="true">{fullSlice}</span>
      {activeChar && (
        <span aria-hidden="true" style={{ opacity: state.nextCharAlpha }}>
          {activeChar}
        </span>
      )}
      {showCursor && state.showCursor && (
        <span className="typed-cursor" aria-hidden="true" />
      )}
      {restSlice && (
        <span className="typed-ghost" aria-hidden="true">
          {restSlice}
        </span>
      )}
    </Tag>
  );
}
