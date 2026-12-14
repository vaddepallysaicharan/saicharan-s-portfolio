"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ProjectExhibitionContent } from "../config/portfolioContent";
import { createPortfolioTypedCue, type TypedCueSpec } from "../lib/typingSync";
import {
  CinematicTypingText,
  useSectionEntry,
  useTypingClock,
} from "./CinematicTypingText";
import { LazyCanvasMount } from "./LazyCanvasMount";
import { ProjectSculptureCanvas } from "./ProjectSculptureCanvas";

export interface PortfolioProjectsProps {
  content: ProjectExhibitionContent;
  reducedMotion: boolean;
  selectedSlug?: string;
  onSelectSlug?: (slug: string) => void;
}

/**
 * 03 / SELECTED PROJECTS — Interactive digital exhibition showcasing Saicharan's
 * verified projects through a single continuous GPU morphing particle sculpture,
 * monochrome typography, and expanded project dossier view.
 */
export function PortfolioProjects({
  content,
  reducedMotion,
  selectedSlug,
  onSelectSlug,
}: PortfolioProjectsProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const exploreBtnRef = useRef<HTMLButtonElement>(null);
  const closeDetailBtnRef = useRef<HTMLButtonElement>(null);

  const hasEntered = useSectionEntry(sectionRef, reducedMotion, 0.12);
  const [internalIndex, setInternalIndex] = useState<number>(0); // 01 — Collegiax default
  const [detailOpen, setDetailOpen] = useState<boolean>(false);

  const items = content.items;
  const controlledIndex =
    selectedSlug !== undefined
      ? items.findIndex((item) => item.slug === selectedSlug)
      : -1;
  const activeIndex = controlledIndex >= 0 ? controlledIndex : internalIndex;
  const activeProject = items[activeIndex] ?? items[0];

  const headingCue = useMemo<TypedCueSpec>(
    () =>
      createPortfolioTypedCue(
        "projects-heading-cue",
        content.heading,
        1.25,
        0.04
      ),
    [content.heading]
  );

  const activeTitleCue = useMemo<TypedCueSpec>(
    () =>
      createPortfolioTypedCue(
        `project-title-${activeProject.slug}`,
        activeProject.title,
        undefined,
        0.03
      ),
    [activeProject.slug, activeProject.title]
  );

  const activeCaptionText = `${activeProject.indexLabel} · ${activeProject.sculptureCaption}`;
  const activeCaptionCue = useMemo<TypedCueSpec>(
    () =>
      createPortfolioTypedCue(
        `project-caption-${activeProject.slug}`,
        activeCaptionText,
        undefined,
        0.16
      ),
    [activeCaptionText, activeProject.slug]
  );

  const headingClock = useTypingClock({
    active: hasEntered,
    resetKey: "projects-heading",
    durationSec: 1.35,
    reducedMotion,
  });

  const projectClock = useTypingClock({
    active: hasEntered,
    resetKey: `project-${activeProject.slug}`,
    durationSec: Math.max(activeTitleCue.typingEndSec, activeCaptionCue.typingEndSec),
    reducedMotion,
  });

  const detailTitleClock = useTypingClock({
    active: detailOpen,
    resetKey: `project-detail-${activeProject.slug}-${detailOpen}`,
    durationSec: activeTitleCue.typingEndSec,
    reducedMotion,
  });

  // Modal Escape handling and focus restoration
  useEffect(() => {
    if (!detailOpen) return;
    const focusTimer = window.setTimeout(() => {
      closeDetailBtnRef.current?.focus();
    }, 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDetailOpen(false);
        exploreBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [detailOpen]);

  const handleSelectProject = useCallback(
    (idx: number) => {
      const target = items[idx];
      if (!target) return;
      if (onSelectSlug) {
        onSelectSlug(target.slug);
      } else {
        setInternalIndex(idx);
      }
    },
    [items, onSelectSlug]
  );

  const handlePrev = useCallback(() => {
    const nextIdx = (activeIndex - 1 + items.length) % items.length;
    handleSelectProject(nextIdx);
  }, [activeIndex, handleSelectProject, items.length]);

  const handleNext = useCallback(() => {
    const nextIdx = (activeIndex + 1) % items.length;
    handleSelectProject(nextIdx);
  }, [activeIndex, handleSelectProject, items.length]);

  const hasRealMedia =
    (activeProject.assets.screenshots?.length ?? 0) > 0 ||
    (activeProject.assets.videos?.length ?? 0) > 0 ||
    (activeProject.assets.diagrams?.length ?? 0) > 0;

  return (
    <section
      ref={sectionRef}
      id={content.id}
      className="portfolio-projects-section"
      aria-labelledby="projects-heading"
    >
      <header className="projects-section-header">
        <div className="projects-header-copy">
          <p className="projects-identifier">{content.identifier}</p>

          <div className="projects-heading-wrap">
            <CinematicTypingText
              id="projects-heading"
              cue={headingCue}
              timelineSec={headingClock}
              reducedMotion={reducedMotion}
              as="h2"
              className="projects-heading"
              reserveSpace
            />
          </div>

          <p className="projects-supporting">{content.supportingStatement}</p>
        </div>

        <div className="projects-step-controls" aria-label="Step between projects">
          <button
            type="button"
            className="projects-step-btn"
            onClick={handlePrev}
            aria-label="Previous project"
          >
            ← Previous
          </button>
          <span className="projects-step-counter" aria-live="polite">
            {activeProject.indexLabel} / 0{items.length}
          </span>
          <button
            type="button"
            className="projects-step-btn"
            onClick={handleNext}
            aria-label="Next project"
          >
            Next →
          </button>
        </div>
      </header>

      <nav
        className="projects-index-nav"
        aria-label="Select project"
      >
        {items.map((item, idx) => {
          const selected = idx === activeIndex;
          return (
            <button
              key={item.slug}
              type="button"
              className={`projects-index-btn${selected ? " is-active" : ""}`}
              aria-pressed={selected}
              onClick={() => handleSelectProject(idx)}
            >
              <span className="projects-index-num">{item.indexLabel}</span>
              <span className="projects-index-sep" aria-hidden="true">
                —
              </span>
              <span className="projects-index-name">{item.navLabel}</span>
            </button>
          );
        })}
      </nav>

      <div className="projects-exhibition-workspace">
        <div className="projects-sculpture-col">
          <LazyCanvasMount className="project-sculpture-stage">
            <ProjectSculptureCanvas
              projectKind={activeProject.sculptureKind}
              sculptureLabel={`${activeProject.title}: ${activeProject.sculptureCaption}`}
              reducedMotion={reducedMotion}
            />
          </LazyCanvasMount>
          <CinematicTypingText
            cue={activeCaptionCue}
            timelineSec={projectClock}
            reducedMotion={reducedMotion}
            as="p"
            className="projects-sculpture-caption"
            showCursor={false}
            reserveSpace
          />
        </div>

        <article
          className="projects-monograph"
          aria-live="polite"
          aria-label={`Project details for ${activeProject.title}`}
        >
          <div className="projects-monograph-meta">
            <span className="projects-category">
              {activeProject.indexLabel} / {activeProject.category}
            </span>
            <span
              className={`projects-status projects-status--${activeProject.status}`}
            >
              {activeProject.statusLabel}
            </span>
          </div>

          {activeProject.achievement && (
            <div className="projects-achievement-callout">
              <span className="projects-achievement-kicker">ACHIEVEMENT</span>
              <span className="projects-achievement-text">
                {activeProject.achievement}
              </span>
            </div>
          )}

          <div className="projects-title-wrap">
            <CinematicTypingText
              cue={activeTitleCue}
              timelineSec={projectClock}
              reducedMotion={reducedMotion}
              as="h3"
              className="projects-title"
              reserveSpace
            />
          </div>

          <p className="projects-summary">{activeProject.summary}</p>

          {activeProject.developmentNote && (
            <p className="projects-note">{activeProject.developmentNote}</p>
          )}

          {activeProject.representationNote && (
            <p className="projects-note">{activeProject.representationNote}</p>
          )}

          {activeProject.documentedFeatures.length > 0 && (
            <div className="projects-block">
              <p className="projects-sublabel">
                {activeProject.featuresHeading ?? "Documented Features"}
              </p>
              <ul className="projects-feature-list">
                {activeProject.documentedFeatures.map((feat) => (
                  <li key={feat}>{feat}</li>
                ))}
              </ul>
            </div>
          )}

          {activeProject.documentedTechnologies.length > 0 && (
            <div className="projects-block">
              <p className="projects-sublabel">Documented Technologies</p>
              <ul className="projects-tech-list">
                {activeProject.documentedTechnologies.map((tech) => (
                  <li key={tech} className="projects-tech-tag">
                    {tech}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="projects-actions">
            <button
              ref={exploreBtnRef}
              type="button"
              className="portfolio-btn portfolio-btn--primary projects-explore-btn"
              aria-haspopup="dialog"
              aria-expanded={detailOpen}
              onClick={() => setDetailOpen(true)}
            >
              <span>Explore Project</span>
            </button>

            {activeProject.links?.repositoryUrl && (
              <a
                href={activeProject.links.repositoryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="portfolio-btn portfolio-btn--secondary"
              >
                <span>Repository</span>
              </a>
            )}

            {activeProject.links?.liveUrl && (
              <a
                href={activeProject.links.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="portfolio-btn portfolio-btn--secondary"
              >
                <span>Live Preview</span>
              </a>
            )}
          </div>
        </article>
      </div>

      {detailOpen && (
        <div
          className="project-detail-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setDetailOpen(false);
              exploreBtnRef.current?.focus();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-detail-title"
            className="project-detail-dialog"
          >
            <div className="project-detail-header">
              <span className="projects-category">
                {activeProject.indexLabel} / {activeProject.category}
              </span>
              <button
                ref={closeDetailBtnRef}
                type="button"
                className="project-detail-close"
                onClick={() => {
                  setDetailOpen(false);
                  exploreBtnRef.current?.focus();
                }}
                aria-label="Close project details"
              >
                Close ×
              </button>
            </div>

            <div className="project-detail-title-row">
              <CinematicTypingText
                id="project-detail-title"
                cue={activeTitleCue}
                timelineSec={detailTitleClock}
                reducedMotion={reducedMotion}
                as="h3"
                className="project-detail-title"
                reserveSpace
              />
              <span
                className={`projects-status projects-status--${activeProject.status}`}
              >
                {activeProject.statusLabel}
              </span>
            </div>

            {activeProject.achievement && (
              <div className="projects-achievement-callout">
                <span className="projects-achievement-kicker">ACHIEVEMENT</span>
                <span className="projects-achievement-text">
                  {activeProject.achievement}
                </span>
              </div>
            )}

            <div className="project-detail-grid">
              <div className="project-detail-section">
                <p className="projects-sublabel">Overview</p>
                <p className="projects-summary">{activeProject.summary}</p>
              </div>

              <div className="project-detail-section">
                <p className="projects-sublabel">Problem Addressed</p>
                <p className="projects-summary">
                  {activeProject.problemAddressed}
                </p>
              </div>

              {activeProject.documentedFeatures.length > 0 && (
                <div className="project-detail-section">
                  <p className="projects-sublabel">
                    {activeProject.featuresHeading ?? "Documented Features"}
                  </p>
                  <ul className="projects-feature-list">
                    {activeProject.documentedFeatures.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}

              {activeProject.documentedTechnologies.length > 0 && (
                <div className="project-detail-section">
                  <p className="projects-sublabel">Documented Technologies</p>
                  <ul className="projects-tech-list">
                    {activeProject.documentedTechnologies.map((tech) => (
                      <li key={tech} className="projects-tech-tag">
                        {tech}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(activeProject.developmentNote ||
                activeProject.representationNote) && (
                <div className="project-detail-section">
                  <p className="projects-sublabel">Status Note</p>
                  <p className="projects-note">
                    {activeProject.developmentNote ??
                      activeProject.representationNote}
                  </p>
                </div>
              )}

              <div className="project-detail-section">
                <p className="projects-sublabel">Project Media</p>
                {hasRealMedia ? (
                  <div className="project-detail-media">
                    {activeProject.assets.screenshots?.map((shot) => (
                      <Image
                        key={shot.src}
                        src={shot.src}
                        alt={shot.alt}
                        width={960}
                        height={540}
                        unoptimized
                        className="project-detail-img"
                      />
                    ))}
                    {activeProject.assets.diagrams?.map((diag) => (
                      <Image
                        key={diag.src}
                        src={diag.src}
                        alt={diag.alt}
                        width={960}
                        height={540}
                        unoptimized
                        className="project-detail-img"
                      />
                    ))}
                    {activeProject.assets.videos?.map((vid) => (
                      <video
                        key={vid.src}
                        src={vid.src}
                        controls
                        aria-label={vid.caption}
                        className="project-detail-video"
                      />
                    ))}
                  </div>
                ) : (
                  <p className="projects-note">
                    Presented through an interactive particle formation. Direct
                    application screenshots and demo captures are not yet attached
                    in {activeProject.assets.assetDirectory}.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
