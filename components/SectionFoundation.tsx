"use client";

import type { SectionFoundationConfig } from "../config/portfolioContent";

export interface SectionFoundationProps {
  section: SectionFoundationConfig;
}

/**
 * Minimal architectural foundation placeholder for future portfolio sections.
 * Deliberately excludes fake project cards, fabricated credentials, or mock content.
 */
export function SectionFoundation({ section }: SectionFoundationProps) {
  return (
    <section
      id={section.id}
      className="portfolio-section-foundation"
      aria-labelledby={`${section.id}-heading`}
    >
      <div className="portfolio-section-inner">
        <span className="portfolio-section-index">{section.indexLabel}</span>
        <h2 id={`${section.id}-heading`} className="portfolio-section-heading">
          {section.title}
        </h2>
        <p className="portfolio-section-note">{section.architecturalNote}</p>
      </div>
    </section>
  );
}
