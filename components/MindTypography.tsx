"use client";

export interface MindTypographyProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Decoupled HTML typography overlay revealed at MIND_HOLD.
 * Driven via CSS custom property --mind-reveal (0..1) outside React re-renders.
 */
export function MindTypography({ containerRef }: MindTypographyProps) {
  return (
    <div ref={containerRef} className="mind-typography-layer" aria-live="polite">
      <div className="mind-typography-inner">
        <h2 className="mind-title">THE MIND</h2>
        <p className="mind-subtitle">Where logic meets imagination.</p>
      </div>
    </div>
  );
}
