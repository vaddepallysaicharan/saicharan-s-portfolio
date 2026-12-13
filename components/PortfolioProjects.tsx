"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ProjectExhibitionContent } from "../config/portfolioContent";
import { buildNaturalWordSpans, type TypedCueSpec } from "../lib/typingSync";
import { CinematicTypedText } from "./CinematicTypedText";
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

  const [hasEntered, setHasEntered] = useState<boolean>(reducedMotion);
  const [headingClock, setHeadingClock] = useState<number>(() =>
    reducedMotion ? 2.0 : 0.0
  );
  const [titleClock, setTitleClock] = useState<number>(() =>
    reducedMotion ? 2.0 : 0.0
  );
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
    () => ({
      id: "projects-heading-cue",
      text: content.heading,
      startSec: 0.05,
      typingEndSec: 0.72,
      wordSpans: buildNaturalWordSpans(content.heading, 0.05, 0.72),
      placementMode: "centeredIdentity",
      provisional: false,
    }),
    [content.heading]
  );

  const activeTitleCue = useMemo<TypedCueSpec>(
    () => ({
      id: `project-title-${activeProject.slug}`,
      text: activeProject.title,
      startSec: 0.02,
      typingEndSec: 0.42,
      wordSpans: buildNaturalWordSpans(activeProject.title, 0.02, 0.42),
      placementMode: "centeredIdentity",
      provisional: false,
    }),
    [activeProject.slug, activeProject.title]
  );

  useEffect(() => {
    if (reducedMotion || hasEntered) return;
    const node = sectionRef.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHasEntered(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [hasEntered, reducedMotion]);

  useEffect(() => {
    if (!hasEntered || reducedMotion) return;
    let rafId = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const sec = (now - t0) / 1000;
      setHeadingClock(sec);
      if (sec < 1.0) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hasEntered, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const sec = (now - t0) / 1000;
      setTitleClock(sec);
      if (sec < 0.65) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeProject.slug, reducedMotion]);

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

  const activeHeadingSec = reducedMotion ? 2.0 : headingClock;
  const activeTitleSec = reducedMotion ? 2.0 : titleClock;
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
            {hasEntered ? (
              <CinematicTypedText
                cue={headingCue}
                timelineSec={activeHeadingSec}
                reducedMotion={reducedMotion}
                as="h2"
                className="projects-heading"
              />
            ) : (
              <h2 id="projects-heading" className="projects-heading typed-ghost">
                {content.heading}
              </h2>
            )}
            {hasEntered && (
              <span id="projects-heading" className="sr-only">
                {content.heading}
              </span>
            )}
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
          <ProjectSculptureCanvas
            projectKind={activeProject.sculptureKind}
            sculptureLabel={`${activeProject.title}: ${activeProject.sculptureCaption}`}
            reducedMotion={reducedMotion}
          />
          <p className="projects-sculpture-caption">
            {activeProject.indexLabel} · {activeProject.sculptureCaption}
          </p>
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
            <CinematicTypedText
              cue={activeTitleCue}
              timelineSec={activeTitleSec}
              reducedMotion={reducedMotion}
              as="h3"
              className="projects-title"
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
              <h3 id="project-detail-title" className="project-detail-title">
                {activeProject.title}
              </h3>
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
