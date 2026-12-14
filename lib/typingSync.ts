import type { TextPlacementMode } from "./formationTypes";

export interface WordSpan {
  readonly word: string;
  readonly startChar: number;
  readonly endChar: number;
  readonly startSec: number;
  readonly endSec: number;
}

export interface CharSpan {
  readonly char: string;
  readonly index: number;
  readonly startSec: number;
  readonly endSec: number;
}

export interface PhraseGapSpec {
  /** Character index after which an extra natural spoken pause occurs. */
  readonly afterCharIndex: number;
  /** Weight units of pause relative to a standard character (~1.0 unit). */
  readonly extraPauseWeight: number;
}

export interface TypedCueSpec {
  readonly id: string;
  readonly text: string;
  readonly chars: readonly string[];
  readonly startSec: number;
  readonly typingEndSec: number;
  /** Omit holdEndSec/fadeOutEndSec for text that stays visible once typed (e.g. headings). */
  readonly holdEndSec?: number;
  readonly fadeOutEndSec?: number;
  readonly charSpans: readonly CharSpan[];
  readonly wordSpans: readonly WordSpan[];
  readonly placementMode: TextPlacementMode;
  readonly provisional: boolean;
}

export interface TypedCueEval {
  readonly visible: boolean;
  readonly fullChars: number;
  readonly nextCharAlpha: number;
  readonly containerOpacity: number;
  readonly showCursor: boolean;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(
    0,
    Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0))
  );
  return t * t * (3 - 2 * t);
}

function charRevealWeight(ch: string): number {
  if (ch === " ") return 0.36;
  if (ch === "," || ch === ";" || ch === ":" || ch === "—" || ch === "–") {
    return 0.74;
  }
  if (ch === "." || ch === "!" || ch === "?" || ch === "…") {
    return 0.72;
  }
  return 1.0;
}

function postCharPauseWeight(
  chars: readonly string[],
  index: number,
  extraGaps: ReadonlyMap<number, number>
): number {
  const ch = chars[index];
  const isLast = index >= chars.length - 1;
  let pause = extraGaps.get(index) ?? 0;

  if (isLast) return pause;

  if (ch === "," || ch === ";" || ch === ":" || ch === "—" || ch === "–") {
    pause += 2.6;
  } else if (ch === "." || ch === "!" || ch === "?" || ch === "…") {
    const prevIsDot = index > 0 && chars[index - 1] === ".";
    const nextIsDot = chars[index + 1] === ".";
    if (ch === "." && nextIsDot) {
      pause += prevIsDot ? 0.75 : 0.75;
    } else if (ch === "." && prevIsDot) {
      pause += 2.6;
    } else {
      pause += 3.15;
    }
  }

  return pause;
}

/**
 * Generates deterministic grapheme-aware per-character timing spans across `[startSec, typingEndSec]`.
 * Punctuation marks reveal cleanly at natural speed and introduce an authentic breathing
 * pause *after* the mark before the following character begins.
 */
export function buildCharacterSpans(
  text: string,
  startSec: number,
  typingEndSec: number,
  phraseGaps?: readonly PhraseGapSpec[]
): CharSpan[] {
  const chars = Array.from(text);
  if (chars.length === 0) return [];

  const gapMap = new Map<number, number>();
  if (phraseGaps) {
    for (const gap of phraseGaps) {
      gapMap.set(
        gap.afterCharIndex,
        (gapMap.get(gap.afterCharIndex) ?? 0) + gap.extraPauseWeight
      );
    }
  }

  const units: { reveal: number; pause: number }[] = [];
  let totalUnits = 0;
  for (let i = 0; i < chars.length; i++) {
    const reveal = charRevealWeight(chars[i]);
    const pause = postCharPauseWeight(chars, i, gapMap);
    units.push({ reveal, pause });
    totalUnits += reveal + pause;
  }

  const spanDuration = Math.max(0.12, typingEndSec - startSec);
  const unitSec = spanDuration / Math.max(0.001, totalUnits);

  const spans: CharSpan[] = [];
  let cursor = startSec;
  for (let i = 0; i < chars.length; i++) {
    const { reveal, pause } = units[i];
    const chStart = cursor;
    const chEnd =
      i === chars.length - 1 && pause <= 0
        ? startSec + spanDuration
        : chStart + reveal * unitSec;
    spans.push({
      char: chars[i],
      index: i,
      startSec: chStart,
      endSec: Math.max(chStart + 0.001, chEnd),
    });
    cursor = chEnd + pause * unitSec;
  }

  return spans;
}

/**
 * Generates word-level grouping metadata aligned with `buildCharacterSpans`
 * for diagnostics and compatibility.
 */
export function buildNaturalWordSpans(
  text: string,
  startSec: number,
  typingEndSec: number,
  phraseGaps?: readonly PhraseGapSpec[]
): WordSpan[] {
  const chars = Array.from(text);
  const charSpans = buildCharacterSpans(text, startSec, typingEndSec, phraseGaps);
  const spans: WordSpan[] = [];
  let i = 0;

  while (i < chars.length) {
    while (i < chars.length && chars[i] === " ") i++;
    if (i >= chars.length) break;
    const startChar = i;
    while (i < chars.length && chars[i] !== " ") i++;
    const endChar = i < chars.length && chars[i] === " " ? i + 1 : i;
    const first = charSpans[startChar];
    const last = charSpans[Math.max(startChar, endChar - 1)];
    spans.push({
      word: chars.slice(startChar, endChar).join(""),
      startChar,
      endChar,
      startSec: first?.startSec ?? startSec,
      endSec: last?.endSec ?? typingEndSec,
    });
    i = endChar;
  }

  return spans;
}

export interface CreateTypedCueOptions {
  readonly id: string;
  readonly text: string;
  readonly startSec: number;
  readonly typingEndSec: number;
  readonly holdEndSec?: number;
  readonly fadeOutEndSec?: number;
  readonly placementMode?: TextPlacementMode;
  readonly phraseGaps?: readonly PhraseGapSpec[];
  readonly provisional?: boolean;
}

/**
 * Creates a complete `TypedCueSpec` with grapheme-aware per-character timing and punctuation pauses.
 */
export function createTypedCue(options: CreateTypedCueOptions): TypedCueSpec {
  const chars = Array.from(options.text);
  const charSpans = buildCharacterSpans(
    options.text,
    options.startSec,
    options.typingEndSec,
    options.phraseGaps
  );
  const wordSpans = buildNaturalWordSpans(
    options.text,
    options.startSec,
    options.typingEndSec,
    options.phraseGaps
  );
  return {
    id: options.id,
    text: options.text,
    chars,
    startSec: options.startSec,
    typingEndSec: options.typingEndSec,
    holdEndSec: options.holdEndSec,
    fadeOutEndSec: options.fadeOutEndSec,
    charSpans,
    wordSpans,
    placementMode: options.placementMode ?? "centeredIdentity",
    provisional: options.provisional ?? false,
  };
}

/**
 * Convenience helper for persistent portfolio headings, titles, and captions
 * that type letter-by-letter at natural readable speed (~55 ms/char) and stay visible.
 */
export function createPortfolioTypedCue(
  id: string,
  text: string,
  durationSec?: number,
  startDelaySec = 0.04
): TypedCueSpec {
  const charCount = Array.from(text).length;
  const resolvedDuration =
    durationSec !== undefined
      ? Math.max(0.42, durationSec)
      : Math.max(0.55, Math.min(2.6, charCount * 0.056));
  return createTypedCue({
    id,
    text,
    startSec: startDelaySec,
    typingEndSec: startDelaySec + resolvedDuration,
    placementMode: "centeredIdentity",
  });
}

/**
 * Evaluates exact character-by-character visibility and opacity for any timeline timestamp.
 * Deterministic across forward playback, pause, resume, backward seeking, and replay.
 */
export function evaluateTypedCue(
  cue: TypedCueSpec,
  timelineSec: number,
  reducedMotion: boolean
): TypedCueEval {
  const totalChars = cue.chars.length;

  if (timelineSec < cue.startSec) {
    return {
      visible: false,
      fullChars: 0,
      nextCharAlpha: 0,
      containerOpacity: 0,
      showCursor: false,
    };
  }

  if (cue.fadeOutEndSec !== undefined && timelineSec >= cue.fadeOutEndSec) {
    return {
      visible: false,
      fullChars: totalChars,
      nextCharAlpha: 0,
      containerOpacity: 0,
      showCursor: false,
    };
  }

  const fadeIn = smoothstep(cue.startSec, cue.startSec + 0.08, timelineSec);
  const fadeOut =
    cue.holdEndSec !== undefined && cue.fadeOutEndSec !== undefined
      ? 1 - smoothstep(cue.holdEndSec, cue.fadeOutEndSec, timelineSec)
      : 1;
  const containerOpacity = Number((fadeIn * fadeOut).toFixed(3));

  if (reducedMotion) {
    return {
      visible: containerOpacity > 0.005,
      fullChars: totalChars,
      nextCharAlpha: 0,
      containerOpacity,
      showCursor: false,
    };
  }

  if (timelineSec >= cue.typingEndSec) {
    return {
      visible: containerOpacity > 0.005,
      fullChars: totalChars,
      nextCharAlpha: 0,
      containerOpacity,
      showCursor: false,
    };
  }

  let fullChars = 0;
  let nextCharAlpha = 0;

  for (let i = 0; i < cue.charSpans.length; i++) {
    const span = cue.charSpans[i];
    if (timelineSec >= span.endSec) {
      fullChars = i + 1;
    } else if (timelineSec >= span.startSec) {
      const local =
        (timelineSec - span.startSec) /
        Math.max(0.001, span.endSec - span.startSec);
      nextCharAlpha = Number(smoothstep(0, 1, local).toFixed(3));
      fullChars = i;
      break;
    } else {
      fullChars = i;
      nextCharAlpha = 0;
      break;
    }
  }

  return {
    visible: containerOpacity > 0.005,
    fullChars,
    nextCharAlpha,
    containerOpacity,
    showCursor: fullChars < totalChars && containerOpacity > 0.12,
  };
}
