"use client";

export interface MindTypographyProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Decoupled HTML typography overlay for Scene 2 ("THE MIND").
 * Visibility is driven via CSS variable --mind-reveal (0..1) outside React re-renders.
 */
export function MindTypography({ containerRef }: MindTypographyProps) {
  return (
    <div ref={containerRef} className="mind-typography-layer" aria-live="polite">
      <div className="mind-typography-inner">
        <h1 className="mind-title">THE MIND</h1>
        <p className="mind-subtitle">Where logic meets imagination.</p>
      </div>
    </div>
  );
}
