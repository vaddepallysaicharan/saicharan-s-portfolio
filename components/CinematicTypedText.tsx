"use client";

import { evaluateTypedCue, type TypedCueSpec } from "../lib/typingSync";

export interface CinematicTypedTextProps {
  cue: TypedCueSpec | null;
  timelineSec: number;
  reducedMotion: boolean;
  as?: "p" | "h1" | "h2" | "h3";
  className?: string;
  showCursor?: boolean;
}

/**
 * Reusable character-by-character cinematic typing component.
 * Reserves full final layout space with invisible trailing text so zero layout shifts occur,
 * fades the active character smoothly, and hides the subtle cursor once the line completes.
 */
export function CinematicTypedText({
  cue,
  timelineSec,
  reducedMotion,
  as = "p",
  className = "",
  showCursor = true,
}: CinematicTypedTextProps) {
  if (!cue) return null;

  const state = evaluateTypedCue(cue, timelineSec, reducedMotion);
  if (!state.visible) return null;

  const Tag = as;
  const fullSlice = cue.text.slice(0, state.fullChars);
  const activeChar =
    state.fullChars < cue.text.length ? cue.text[state.fullChars] : "";
  const restSlice =
    state.fullChars + 1 < cue.text.length ? cue.text.slice(state.fullChars + 1) : "";

  return (
    <Tag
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
