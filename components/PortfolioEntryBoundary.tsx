"use client";

export interface PortfolioEntryBoundaryProps {
  visible: boolean;
  wasSkipped: boolean;
  onReplay: () => void;
}

/**
 * Clean minimal integration boundary marking the handoff from the completed or skipped
 * cinematic film into the interactive developer portfolio. Intentionally avoids
 * implementing full About/Skills/Projects/Experience/Contact sections in Task 07.
 */
export function PortfolioEntryBoundary({
  visible,
  wasSkipped,
  onReplay,
}: PortfolioEntryBoundaryProps) {
  if (!visible) return null;

  return (
    <section
      id="portfolio-entry"
      className="portfolio-entry-boundary"
      aria-label="Developer portfolio entry"
      data-entry-origin={wasSkipped ? "skipped" : "completed"}
    >
      <div className="portfolio-entry-inner">
        <p className="portfolio-entry-eyebrow">BEYOND THE CODE</p>
        <h2 className="portfolio-entry-title">Saicharan</h2>
        <p className="portfolio-entry-subtitle">
          Interactive portfolio entry boundary. Native scrolling is now active.
        </p>
        <div className="portfolio-entry-actions">
          <button
            type="button"
            className="portfolio-entry-btn"
            onClick={onReplay}
            aria-label="Replay cinematic introduction"
          >
            REPLAY INTRO
          </button>
        </div>
      </div>
    </section>
  );
}
