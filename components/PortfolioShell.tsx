"use client";

import { useState } from "react";
import { PORTFOLIO_CONTENT } from "../config/portfolioContent";
import type { ParticleFormation } from "../lib/formationTypes";
import { HeroSparkBackdrop } from "./HeroSparkBackdrop";
import { PortfolioAbout } from "./PortfolioAbout";
import { PortfolioHero } from "./PortfolioHero";
import { PortfolioJourney } from "./PortfolioJourney";
import { PortfolioNav } from "./PortfolioNav";
import { PortfolioProjects } from "./PortfolioProjects";
import { PortfolioTechnologies } from "./PortfolioTechnologies";
import { SectionFoundation } from "./SectionFoundation";

export interface PortfolioShellProps {
  fromSparkCompletion: boolean;
  portraitFormation?: ParticleFormation;
  portraitSrc: string;
  reducedMotion: boolean;
  onReplayIntro: () => void;
}

/**
 * Interactive developer portfolio entered seamlessly when the cinematic intro completes
 * or is skipped. Runs independently of the cinematic timeline with native scrolling enabled.
 */
export function PortfolioShell({
  fromSparkCompletion,
  portraitFormation,
  portraitSrc,
  reducedMotion,
  onReplayIntro,
}: PortfolioShellProps) {
  const [selectedProjectSlug, setSelectedProjectSlug] =
    useState<string>("collegiax");

  return (
    <div
      id="portfolio-entry"
      className="portfolio-shell"
      data-entry-origin={fromSparkCompletion ? "completed" : "skipped"}
    >
      <HeroSparkBackdrop
        fromSparkCompletion={fromSparkCompletion}
        reducedMotion={reducedMotion}
      />

      <PortfolioNav
        mark={PORTFOLIO_CONTENT.personal.projectMark}
        items={PORTFOLIO_CONTENT.navigation}
        onReplayIntro={onReplayIntro}
        visible={true}
      />

      <main className="portfolio-main" aria-label="Portfolio main content">
        <PortfolioHero
          content={PORTFOLIO_CONTENT.hero}
          portraitFormation={portraitFormation}
          portraitSrc={portraitSrc}
          reducedMotion={reducedMotion}
        />

        <div className="portfolio-sections-stack">
          <PortfolioAbout
            content={PORTFOLIO_CONTENT.about}
            reducedMotion={reducedMotion}
          />

          <PortfolioTechnologies
            content={PORTFOLIO_CONTENT.technologyUniverse}
            reducedMotion={reducedMotion}
          />

          <PortfolioProjects
            content={PORTFOLIO_CONTENT.projectExhibition}
            reducedMotion={reducedMotion}
            selectedSlug={selectedProjectSlug}
            onSelectSlug={setSelectedProjectSlug}
          />

          <PortfolioJourney
            content={PORTFOLIO_CONTENT.journeySection}
            reducedMotion={reducedMotion}
            onNavigateToProject={(slug) => setSelectedProjectSlug(slug)}
          />

          {PORTFOLIO_CONTENT.sectionFoundations.map((sec) => (
            <SectionFoundation key={sec.id} section={sec} />
          ))}
        </div>
      </main>

      <footer className="portfolio-footer">
        <div className="portfolio-footer-inner">
          <span className="portfolio-footer-mark">
            {PORTFOLIO_CONTENT.personal.projectMark}
          </span>
          <button
            type="button"
            className="portfolio-footer-replay"
            onClick={onReplayIntro}
          >
            Replay Cinematic Intro
          </button>
        </div>
      </footer>
    </div>
  );
}
