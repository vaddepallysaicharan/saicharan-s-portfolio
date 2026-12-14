"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { JourneySectionContent } from "../config/portfolioContent";
import { createPortfolioTypedCue, type TypedCueSpec } from "../lib/typingSync";
import {
  CinematicTypingText,
  useSectionEntry,
  useTypingClock,
} from "./CinematicTypingText";
import { JourneyPathwayCanvas } from "./JourneyPathwayCanvas";
import { LazyCanvasMount } from "./LazyCanvasMount";

export interface PortfolioJourneyProps {
  content: JourneySectionContent;
  reducedMotion: boolean;
  onNavigateToProject?: (projectSlug: string) => void;
}

/**
 * 04 / MY JOURNEY — Interactive continuous particle pathway and growth monograph
 * presenting documented education, practical project building, expo recognition,
 * hackathon participation, NPTEL certification, continuous learning, and future direction.
 */
export function PortfolioJourney({
  content,
  reducedMotion,
  onNavigateToProject,
}: PortfolioJourneyProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const scrollParallaxRef = useRef<number>(0.5);

  const hasEntered = useSectionEntry(sectionRef, reducedMotion, 0.12);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const milestones = content.milestones;
  const activeMilestone = milestones[activeIndex] ?? milestones[0];

  const headingCue = useMemo<TypedCueSpec>(
    () =>
      createPortfolioTypedCue(
        "journey-heading-cue",
        content.heading,
        0.95,
        0.04
      ),
    [content.heading]
  );

  const activeTitleCue = useMemo<TypedCueSpec>(
    () =>
      createPortfolioTypedCue(
        `journey-title-${activeMilestone.slug}`,
        activeMilestone.title,
        undefined,
        0.03
      ),
    [activeMilestone.slug, activeMilestone.title]
  );

  const activeCaptionText = `${activeMilestone.indexLabel} · ${activeMilestone.sculptureCaption}`;
  const activeCaptionCue = useMemo<TypedCueSpec>(
    () =>
      createPortfolioTypedCue(
        `journey-caption-${activeMilestone.slug}`,
        activeCaptionText,
        undefined,
        0.16
      ),
    [activeCaptionText, activeMilestone.slug]
  );

  const headingClock = useTypingClock({
    active: hasEntered,
    resetKey: "journey-heading",
    durationSec: 1.05,
    reducedMotion,
  });

  const milestoneClock = useTypingClock({
    active: hasEntered,
    resetKey: `journey-${activeMilestone.slug}`,
    durationSec: Math.max(activeTitleCue.typingEndSec, activeCaptionCue.typingEndSec),
    reducedMotion,
  });

  // Passive native scroll parallax only (zero scroll hijacking or snapping)
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || reducedMotion) return;

    const updateParallax = () => {
      const rect = node.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      const p = (vh * 0.88 - rect.top) / Math.max(1, vh * 0.9 + rect.height * 0.45);
      scrollParallaxRef.current = Math.max(0, Math.min(1, p));
    };

    updateParallax();
    window.addEventListener("scroll", updateParallax, { passive: true });
    window.addEventListener("resize", updateParallax, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateParallax);
      window.removeEventListener("resize", updateParallax);
    };
  }, [reducedMotion]);

  const handlePrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + milestones.length) % milestones.length);
  }, [milestones.length]);

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % milestones.length);
  }, [milestones.length]);

  return (
    <section
      ref={sectionRef}
      id={content.id}
      className="portfolio-journey-section"
      aria-labelledby="journey-heading"
    >
      <header className="journey-section-header">
        <div className="journey-header-copy">
          <p className="journey-identifier">{content.identifier}</p>

          <div className="journey-heading-wrap">
            <CinematicTypingText
              id="journey-heading"
              cue={headingCue}
              timelineSec={headingClock}
              reducedMotion={reducedMotion}
              as="h2"
              className="journey-heading"
              reserveSpace
            />
          </div>

          <p className="journey-supporting">{content.supportingStatement}</p>
          <p className="journey-chronology-note">{content.chronologyNote}</p>
        </div>

        <div
          className="journey-step-controls"
          aria-label="Step between journey milestones"
        >
          <button
            type="button"
            className="journey-step-btn"
            onClick={handlePrev}
            aria-label="Previous milestone"
          >
            ← Previous
          </button>
          <span className="journey-step-counter" aria-live="polite">
            {activeMilestone.indexLabel} / 0{milestones.length}
          </span>
          <button
            type="button"
            className="journey-step-btn"
            onClick={handleNext}
            aria-label="Next milestone"
          >
            Next →
          </button>
        </div>
      </header>

      <nav className="journey-index-nav" aria-label="Select journey milestone">
        {milestones.map((item, idx) => {
          const selected = idx === activeIndex;
          return (
            <button
              key={item.slug}
              type="button"
              className={`journey-index-btn${selected ? " is-active" : ""}`}
              aria-pressed={selected}
              onClick={() => setActiveIndex(idx)}
            >
              <span className="journey-index-num">{item.indexLabel}</span>
              <span className="journey-index-name">{item.navLabel}</span>
            </button>
          );
        })}
      </nav>

      <div className="journey-workspace">
        <div className="journey-visual-col">
          <LazyCanvasMount className="journey-pathway-stage">
            <JourneyPathwayCanvas
              formationKind={activeMilestone.formationKind}
              sculptureLabel={`${activeMilestone.categoryLabel}: ${activeMilestone.sculptureCaption}`}
              scrollParallaxRef={scrollParallaxRef}
              reducedMotion={reducedMotion}
            />
          </LazyCanvasMount>
          <CinematicTypingText
            cue={activeCaptionCue}
            timelineSec={milestoneClock}
            reducedMotion={reducedMotion}
            as="p"
            className="journey-sculpture-caption"
            showCursor={false}
            reserveSpace
          />
        </div>

        <article
          className="journey-panel"
          aria-live="polite"
          aria-label={`Milestone details for ${activeMilestone.navLabel}`}
        >
          <div className="journey-panel-meta">
            <span className="journey-category">
              {activeMilestone.indexLabel} / {activeMilestone.categoryLabel}
            </span>
            <span
              className={`journey-date-pill${activeMilestone.isDated ? " is-dated" : " is-undated"}`}
            >
              {activeMilestone.dateLabel}
            </span>
          </div>

          <div className="journey-title-wrap">
            <CinematicTypingText
              cue={activeTitleCue}
              timelineSec={milestoneClock}
              reducedMotion={reducedMotion}
              as="h3"
              className="journey-title"
              reserveSpace
            />
          </div>

          {activeMilestone.subtitle && (
            <p className="journey-subtitle">{activeMilestone.subtitle}</p>
          )}

          <div className="journey-paragraphs">
            {activeMilestone.paragraphs.map((p) => (
              <p key={p} className="journey-body">
                {p}
              </p>
            ))}
          </div>

          {activeMilestone.facts && activeMilestone.facts.length > 0 && (
            <dl className="journey-facts-grid">
              {activeMilestone.facts.map((fact) => (
                <div key={fact.label} className="journey-fact-row">
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {activeMilestone.referencedProjects &&
            activeMilestone.referencedProjects.length > 0 && (
              <div className="journey-projects-ref">
                <p className="journey-sublabel">Documented Builds</p>
                <div className="journey-projects-chips">
                  {activeMilestone.referencedProjects.map((proj) => (
                    <a
                      key={proj.slug}
                      href="#projects"
                      className="journey-project-chip"
                      onClick={() => onNavigateToProject?.(proj.slug)}
                    >
                      <span>{proj.title}</span>
                      <span className="journey-chip-status">
                        {proj.statusLabel}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}

          {activeMilestone.certificateAssetDir && (
            <div className="journey-cert-slot">
              {activeMilestone.certificateAssetSrc ? (
                <a
                  href={activeMilestone.certificateAssetSrc}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="journey-action-link"
                >
                  View Verified Certificate →
                </a>
              ) : (
                <p className="journey-cert-note">
                  Verified score and course dates recorded. Certificate file not
                  yet attached in {activeMilestone.certificateAssetDir}.
                </p>
              )}
            </div>
          )}

          {activeMilestone.actionLink && (
            <div className="journey-actions">
              <a
                href={activeMilestone.actionLink.href}
                className="journey-action-link"
                onClick={() => {
                  if (activeMilestone.actionLink?.projectSlug) {
                    onNavigateToProject?.(activeMilestone.actionLink.projectSlug);
                  }
                }}
              >
                {activeMilestone.actionLink.label}
              </a>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
