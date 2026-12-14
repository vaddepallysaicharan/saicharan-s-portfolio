"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  TechCategoryId,
  TechnologyItem,
  TechnologyUniverseContent,
} from "../config/portfolioContent";
import { createPortfolioTypedCue, type TypedCueSpec } from "../lib/typingSync";
import {
  CinematicTypingText,
  useSectionEntry,
  useTypingClock,
} from "./CinematicTypingText";
import { LazyCanvasMount } from "./LazyCanvasMount";
import { TechUniverseCanvas } from "./TechUniverseCanvas";

export interface PortfolioTechnologiesProps {
  content: TechnologyUniverseContent;
  reducedMotion: boolean;
}

/**
 * 02 / TECHNOLOGIES — Interactive 3D Technology Universe ("solar system" of skills
 * and documented project stacks) paired with a refined monochrome editorial inspector
 * and full keyboard/touch/accessible directory support.
 */
export function PortfolioTechnologies({
  content,
  reducedMotion,
}: PortfolioTechnologiesProps) {
  const sectionRef = useRef<HTMLElement>(null);

  const hasEntered = useSectionEntry(sectionRef, reducedMotion, 0.14);
  const [activeCategory, setActiveCategory] = useState<TechCategoryId>("all");
  const [selectedTechId, setSelectedTechId] = useState<string | null>(null);
  const [hoveredTechId, setHoveredTechId] = useState<string | null>(null);

  const headingCue = useMemo<TypedCueSpec>(
    () =>
      createPortfolioTypedCue(
        "tech-universe-heading-cue",
        content.heading,
        1.25,
        0.04
      ),
    [content.heading]
  );

  const selectedTech = useMemo<TechnologyItem | null>(
    () => content.items.find((item) => item.id === selectedTechId) ?? null,
    [content.items, selectedTechId]
  );

  const activeCategoryMeta = useMemo(
    () =>
      content.categories.find((c) => c.id === activeCategory) ??
      content.categories[0],
    [content.categories, activeCategory]
  );

  const overviewTitleCue = useMemo<TypedCueSpec>(
    () =>
      createPortfolioTypedCue(
        `tech-overview-${activeCategoryMeta.id}`,
        activeCategoryMeta.title,
        undefined,
        0.04
      ),
    [activeCategoryMeta.id, activeCategoryMeta.title]
  );

  const selectedTitleCue = useMemo<TypedCueSpec | null>(() => {
    if (!selectedTech) return null;
    return createPortfolioTypedCue(
      `tech-selected-${selectedTech.id}`,
      selectedTech.name,
      undefined,
      0.03
    );
  }, [selectedTech]);

  const headingClock = useTypingClock({
    active: hasEntered,
    resetKey: "tech-heading",
    durationSec: 1.35,
    reducedMotion,
  });

  const overviewClock = useTypingClock({
    active: hasEntered && !selectedTech,
    resetKey: `tech-overview-${activeCategoryMeta.id}`,
    durationSec: overviewTitleCue.typingEndSec,
    reducedMotion,
  });

  const titleClock = useTypingClock({
    active: Boolean(selectedTech),
    resetKey: `tech-selected-${selectedTech?.id ?? "none"}`,
    durationSec: selectedTitleCue?.typingEndSec ?? 0.6,
    reducedMotion,
  });

  // Escape closes active selection gracefully
  useEffect(() => {
    if (!selectedTechId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedTechId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedTechId]);

  const handleSelectTech = useCallback((techId: string) => {
    setSelectedTechId((prev) => (prev === techId ? null : techId));
  }, []);

  const handleSelectCategory = useCallback(
    (categoryId: TechCategoryId) => {
      setActiveCategory(categoryId);
      if (categoryId !== "all" && selectedTechId) {
        const current = content.items.find((i) => i.id === selectedTechId);
        if (current && current.categoryId !== categoryId) {
          setSelectedTechId(null);
        }
      }
    },
    [content.items, selectedTechId]
  );

  const visibleDirectoryGroups = useMemo(() => {
    const groups = content.categories.filter((c) => c.id !== "all");
    return groups
      .filter((g) => activeCategory === "all" || g.id === activeCategory)
      .map((g) => ({
        category: g,
        items: content.items.filter((it) => it.categoryId === g.id),
      }));
  }, [content.categories, content.items, activeCategory]);

  return (
    <section
      ref={sectionRef}
      id={content.id}
      className="portfolio-tech-section"
      aria-labelledby="skills-heading"
    >
      <div className="tech-section-header">
        <div className="tech-header-copy">
          <p className="portfolio-tech-identifier">{content.identifier}</p>

          <div className="portfolio-tech-heading-wrap">
            <CinematicTypingText
              id="skills-heading"
              cue={headingCue}
              timelineSec={headingClock}
              reducedMotion={reducedMotion}
              as="h2"
              className="portfolio-tech-heading"
              reserveSpace
            />
          </div>

          <p className="portfolio-tech-supporting">
            {content.supportingStatement}
          </p>
        </div>

        <nav
          className="tech-filter-bar"
          aria-label="Filter technologies by category"
        >
          {content.categories.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                className={`tech-filter-btn${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => handleSelectCategory(cat.id)}
              >
                {cat.filterLabel}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="tech-universe-workspace">
        <div className="tech-universe-visual-col">
          <LazyCanvasMount className="tech-universe-stage">
            <TechUniverseCanvas
              items={content.items}
              categories={content.categories}
              connections={content.connections}
              activeCategory={activeCategory}
              selectedTechId={selectedTechId}
              hoveredTechId={hoveredTechId}
              reducedMotion={reducedMotion}
              onSelectTech={handleSelectTech}
              onHoverTech={setHoveredTechId}
            />
          </LazyCanvasMount>
        </div>

        <aside
          className="tech-inspector-panel"
          aria-live="polite"
          aria-label="Technology details"
        >
          {selectedTech ? (
            <div className="tech-inspector-detail">
              <div className="tech-inspector-topline">
                <span className="tech-inspector-category">
                  {selectedTech.categoryLabel}
                </span>
                <button
                  type="button"
                  className="tech-clear-btn"
                  onClick={() => setSelectedTechId(null)}
                >
                  Reset View
                </button>
              </div>

              <div className="tech-inspector-title-wrap">
                {selectedTitleCue && (
                  <CinematicTypingText
                    cue={selectedTitleCue}
                    timelineSec={titleClock}
                    reducedMotion={reducedMotion}
                    as="h3"
                    className="tech-inspector-title"
                    reserveSpace
                  />
                )}
              </div>

              <p className="tech-inspector-basis">
                {selectedTech.basisLabel}
              </p>

              <p className="tech-inspector-explanation">
                {selectedTech.explanation}
              </p>

              <p className="tech-inspector-morphology">
                Orbital Form: {selectedTech.visualConcept}
              </p>

              {selectedTech.relatedProjectIds.length > 0 ? (
                <div className="tech-inspector-projects">
                  <p className="tech-inspector-sublabel">
                    Documented Project Relationship
                  </p>
                  {selectedTech.relatedProjectIds.map((pId) => {
                    const rel = content.projectRelations[pId];
                    const group = content.connections.find(
                      (c) => c.projectId === pId
                    );
                    const coTechs = group
                      ? content.items.filter(
                          (it) =>
                            it.id !== selectedTech.id &&
                            group.technologyIds.includes(it.id)
                        )
                      : [];
                    return (
                      <div key={pId} className="tech-project-relation-block">
                        <div className="tech-project-header">
                          <span className="tech-project-name">
                            {rel.projectName}
                          </span>
                          <span className="tech-project-status">
                            {rel.statusLabel}
                          </span>
                        </div>
                        <p className="tech-project-desc">{rel.description}</p>
                        {coTechs.length > 0 && (
                          <div className="tech-project-siblings">
                            <span className="tech-siblings-label">
                              Connected in {rel.projectName}:
                            </span>
                            <div className="tech-siblings-list">
                              {coTechs.map((sib) => (
                                <button
                                  key={sib.id}
                                  type="button"
                                  className="tech-sibling-btn"
                                  onClick={() => setSelectedTechId(sib.id)}
                                >
                                  {sib.name}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        <a
                          href={rel.anchorHref}
                          className="tech-project-anchor"
                        >
                          Future section reference: Selected Projects →
                        </a>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="tech-inspector-unlinked">
                  Documented as a core technical skill without a specific linked
                  prototype dependency in the source profile.
                </p>
              )}
            </div>
          ) : (
            <div className="tech-inspector-overview">
              <p className="tech-inspector-category">
                {activeCategoryMeta.groupCode === "ALL"
                  ? "UNIVERSE OVERVIEW"
                  : `GROUP ${activeCategoryMeta.groupCode} — ${activeCategoryMeta.title.toUpperCase()}`}
              </p>
              <div className="tech-inspector-title-wrap">
                <CinematicTypingText
                  cue={overviewTitleCue}
                  timelineSec={overviewClock}
                  reducedMotion={reducedMotion}
                  as="h3"
                  className="tech-inspector-title"
                  reserveSpace
                />
              </div>
              <p className="tech-inspector-explanation">
                {content.overviewHint}
              </p>

              <div className="tech-basis-legend">
                <p className="tech-legend-line">
                  <strong>Core Stack & Explored Toolsets:</strong> Foundation languages, frameworks, databases, and AI/automation workflows (including Java, OpenAI Codex, Claude, Antigravity, and n8n).
                </p>
                <p className="tech-legend-line">
                  <strong>Documented Project Stacks:</strong> Connected orbital
                  paths reflect verified build usage across{" "}
                  <em>PropertyHub</em> and <em>AI Social OS</em>.
                </p>
              </div>

              <div className="tech-constellations-summary">
                <p className="tech-inspector-sublabel">
                  Documented Stack Connections
                </p>
                {content.connections.map((conn) => (
                  <div key={conn.projectId} className="tech-constellation-row">
                    <span className="tech-constellation-name">
                      {conn.projectName}
                    </span>
                    <div className="tech-siblings-list">
                      {conn.technologyIds.map((tid) => {
                        const tech = content.items.find((t) => t.id === tid);
                        if (!tech) return null;
                        return (
                          <button
                            key={tid}
                            type="button"
                            className="tech-sibling-btn"
                            onClick={() => setSelectedTechId(tid)}
                          >
                            {tech.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      <div
        className="tech-accessible-directory"
        aria-label="Complete technology directory"
      >
        <div className="tech-directory-header">
          <span className="tech-directory-kicker">INDEX BY ORBIT GROUP</span>
          <span className="tech-directory-count">
            {visibleDirectoryGroups.reduce(
              (acc, g) => acc + g.items.length,
              0
            )}{" "}
            Technologies
          </span>
        </div>

        <div className="tech-directory-groups">
          {visibleDirectoryGroups.map(({ category, items }) => (
            <div key={category.id} className="tech-directory-group">
              <div className="tech-directory-group-title">
                <span className="tech-group-code">{category.groupCode}</span>
                <span>{category.title}</span>
              </div>
              <ul className="tech-directory-items">
                {items.map((item) => {
                  const selected = selectedTechId === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`tech-directory-chip${selected ? " is-selected" : ""}`}
                        aria-pressed={selected}
                        onClick={() => handleSelectTech(item.id)}
                        onMouseEnter={() => setHoveredTechId(item.id)}
                        onMouseLeave={() => setHoveredTechId(null)}
                      >
                        <span>{item.name}</span>
                        <span className="tech-chip-tag">
                          {item.basis === "project-usage"
                            ? "Project"
                            : item.basis === "core-and-project"
                              ? "Core · Project"
                              : "Core"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
