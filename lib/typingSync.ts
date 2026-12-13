import type { TextPlacementMode } from "./formationTypes";

export interface WordSpan {
  readonly word: string;
  readonly startChar: number;
  readonly endChar: number;
  readonly startSec: number;
  readonly endSec: number;
}

export interface TypedCueSpec {
  readonly id: string;
  readonly text: string;
  readonly startSec: number;
  readonly typingEndSec: number;
  /** Omit holdEndSec/fadeOutEndSec for text that stays visible once typed (e.g. Mind title). */
  readonly holdEndSec?: number;
  readonly fadeOutEndSec?: number;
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
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function charWeight(ch: string): number {
  if (ch === " ") return 0.55;
  if (ch === "," || ch === ";" || ch === ":") return 3.2;
  if (ch === "." || ch === "!" || ch === "?") return 4.2;
  return 1.0;
}

/**
 * Generates deterministic punctuation-weighted word spans across [startSec, typingEndSec]
 * so provisional typing cadence breathes naturally at commas and ellipses.
 * Can be replaced 1:1 with real word-level audio alignment timestamps when supplied.
 */
export function buildNaturalWordSpans(
  text: string,
  startSec: number,
  typingEndSec: number
): WordSpan[] {
  const tokens: { word: string; startChar: number; endChar: number; weight: number }[] = [];
  let i = 0;

  while (i < text.length) {
    while (i < text.length && text[i] === " ") i++;
    if (i >= text.length) break;
    const startChar = i;
    let weight = 0;
    while (i < text.length && text[i] !== " ") {
      weight += charWeight(text[i]);
      i++;
    }
    // Include trailing space rhythm in span duration
    let endChar = i;
    if (i < text.length && text[i] === " ") {
      weight += charWeight(" ");
      endChar = i + 1;
    }
    tokens.push({
      word: text.slice(startChar, endChar),
      startChar,
      endChar,
      weight,
    });
  }

  let totalWeight = 0;
  for (const tok of tokens) totalWeight += tok.weight;
  const spanDuration = Math.max(0.1, typingEndSec - startSec);

  const spans: WordSpan[] = [];
  let cursorSec = startSec;
  for (let idx = 0; idx < tokens.length; idx++) {
    const tok = tokens[idx];
    const dur =
      idx === tokens.length - 1
        ? startSec + spanDuration - cursorSec
        : (tok.weight / Math.max(0.001, totalWeight)) * spanDuration;
    spans.push({
      word: tok.word,
      startChar: tok.startChar,
      endChar: tok.endChar,
      startSec: cursorSec,
      endSec: cursorSec + dur,
    });
    cursorSec += dur;
  }

  return spans;
}

/**
 * Evaluates exact character visibility and opacity for any timeline timestamp.
 * Deterministic across forward playback, pause, resume, seeking, and replay.
 */
export function evaluateTypedCue(
  cue: TypedCueSpec,
  timelineSec: number,
  reducedMotion: boolean
): TypedCueEval {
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
      fullChars: cue.text.length,
      nextCharAlpha: 0,
      containerOpacity: 0,
      showCursor: false,
    };
  }

  const fadeIn = smoothstep(cue.startSec, cue.startSec + 0.16, timelineSec);
  const fadeOut =
    cue.holdEndSec !== undefined && cue.fadeOutEndSec !== undefined
      ? 1 - smoothstep(cue.holdEndSec, cue.fadeOutEndSec, timelineSec)
      : 1;
  const containerOpacity = Number((fadeIn * fadeOut).toFixed(3));

  if (reducedMotion) {
    return {
      visible: containerOpacity > 0.005,
      fullChars: cue.text.length,
      nextCharAlpha: 0,
      containerOpacity,
      showCursor: false,
    };
  }

  if (timelineSec >= cue.typingEndSec) {
    return {
      visible: containerOpacity > 0.005,
      fullChars: cue.text.length,
      nextCharAlpha: 0,
      containerOpacity,
      showCursor: false,
    };
  }

  let floatChars = 0;
  for (const span of cue.wordSpans) {
    if (timelineSec >= span.endSec) {
      floatChars = span.endChar;
    } else if (timelineSec >= span.startSec) {
      const local = (timelineSec - span.startSec) / Math.max(0.001, span.endSec - span.startSec);
      floatChars = span.startChar + local * (span.endChar - span.startChar);
      break;
    } else {
      break;
    }
  }

  const fullChars = Math.max(0, Math.min(cue.text.length, Math.floor(floatChars)));
  const nextCharAlpha =
    fullChars < cue.text.length ? Number((floatChars - fullChars).toFixed(3)) : 0;

  return {
    visible: containerOpacity > 0.005,
    fullChars,
    nextCharAlpha,
    containerOpacity,
    showCursor: fullChars < cue.text.length && containerOpacity > 0.15,
  };
}
