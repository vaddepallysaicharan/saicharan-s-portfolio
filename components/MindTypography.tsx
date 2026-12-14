"use client";

import {
  MIND_SUBTITLE_TYPED_CUE,
  MIND_TITLE_TYPED_CUE,
} from "../lib/cinematicTimeline";
import { CinematicTypingText } from "./CinematicTypingText";

export interface MindTypographyProps {
  timelineSec: number;
  reducedMotion: boolean;
}

/**
 * Decoupled HTML typography overlay revealed sequentially at MIND_HOLD:
 * types "THE MIND" first, then "Where logic meets imagination." with reserved subtitle height.
 */
export function MindTypography({
  timelineSec,
  reducedMotion,
}: MindTypographyProps) {
  return (
    <div
      className="mind-typography-layer"
      data-placement-mode={MIND_TITLE_TYPED_CUE.placementMode}
      aria-live="polite"
    >
      <div className="mind-typography-inner">
        <div className="mind-title-slot">
          <CinematicTypingText
            cue={MIND_TITLE_TYPED_CUE}
            timelineSec={timelineSec}
            reducedMotion={reducedMotion}
            as="h2"
            className="mind-title"
          />
        </div>
        <div className="mind-subtitle-slot">
          <CinematicTypingText
            cue={MIND_SUBTITLE_TYPED_CUE}
            timelineSec={timelineSec}
            reducedMotion={reducedMotion}
            as="p"
            className="mind-subtitle"
          />
        </div>
      </div>
    </div>
  );
}
