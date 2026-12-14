"use client";

import { useState, type RefObject } from "react";
import { PORTFOLIO_CONTENT } from "../config/portfolioContent";
import type { ParticleFormation } from "../lib/formationTypes";
import { HeroSparkBackdrop } from "./HeroSparkBackdrop";
import { PortfolioAbout } from "./PortfolioAbout";
import { PortfolioContact } from "./PortfolioContact";
import { PortfolioHero } from "./PortfolioHero";
import { PortfolioJourney } from "./PortfolioJourney";
import { PortfolioNav } from "./PortfolioNav";
import { PortfolioProjects } from "./PortfolioProjects";
import { PortfolioTechnologies } from "./PortfolioTechnologies";
import { StageErrorBoundary } from "./StageErrorBoundary";

export type PortfolioAssemblyState = "prestaging" | "assembling" | "ready";

export interface PortfolioShellProps {
  fromSparkCompletion: boolean;
  assemblyState?: PortfolioAssemblyState;
  assemblyTimelineSec?: number;
  deferBelowFold?: boolean;
  shellRef?: RefObject<HTMLDivElement | null>;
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
  assemblyState = "ready",
  assemblyTimelineSec,
  deferBelowFold = false,
  shellRef,
  portraitFormation,
  portraitSrc,
  reducedMotion,
  onReplayIntro,
}: PortfolioShellProps) {
  const [selectedProjectSlug, setSelectedProjectSlug] =
    useState<string>("collegiax");

  const currentYear = new Date().getFullYear();
  const contactMeta = PORTFOLIO_CONTENT.contactSection;

  const handleBackToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "instant" : "smooth",
    });
  };

  const stateClass =
    assemblyState === "prestaging"
      ? " portfolio-shell--prestaging"
      : assemblyState === "assembling"
        ? " portfolio-shell--assembling"
        : "";

  return (
    <div
      ref={shellRef}
      id="portfolio-entry"
      className={`portfolio-shell${stateClass}`}
      data-entry-origin={fromSparkCompletion ? "completed" : "skipped"}
      data-assembly-state={assemblyState}
      inert={assemblyState !== "ready"}
      aria-hidden={assemblyState !== "ready" ? true : undefined}
    >
      {assemblyState !== "prestaging" && (
        <StageErrorBoundary name="HeroSparkBackdrop">
          <HeroSparkBackdrop
            fromSparkCompletion={fromSparkCompletion}
            reducedMotion={reducedMotion}
          />
        </StageErrorBoundary>
      )}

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
          assemblyState={assemblyState}
          assemblyTimelineSec={assemblyTimelineSec}
          assemblyGuided={fromSparkCompletion || assemblyState !== "ready"}
        />

        {!deferBelowFold && (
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

            <PortfolioContact
              content={contactMeta}
              reducedMotion={reducedMotion}
            />
          </div>
        )}
      </main>

      {!deferBelowFold && (
        <footer className="portfolio-footer">
        <div className="portfolio-footer-inner">
          <div className="portfolio-footer-identity">
            <p className="portfolio-footer-name">{contactMeta.copyrightName}</p>
            <p className="portfolio-footer-tagline">
              {contactMeta.closingStatement}
            </p>
            <p className="portfolio-footer-copyright">
              © {currentYear} {contactMeta.copyrightName}.
            </p>
          </div>

          <div className="portfolio-footer-actions">
            <a
              href={`mailto:${contactMeta.email}`}
              className="portfolio-footer-link"
            >
              {contactMeta.email}
            </a>

            <a
              href={contactMeta.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="portfolio-footer-link"
              aria-label="LinkedIn profile (opens in new tab)"
            >
              LinkedIn
            </a>

            <a
              href={contactMeta.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="portfolio-footer-link"
              aria-label="GitHub profile (opens in new tab)"
            >
              GitHub
            </a>

            <button
              type="button"
              className="portfolio-footer-action"
              onClick={handleBackToTop}
            >
              Back to Top ↑
            </button>

            <button
              type="button"
              className="portfolio-footer-replay"
              onClick={onReplayIntro}
            >
              Replay Intro
            </button>
          </div>
        </div>
      </footer>
      )}
    </div>
  );
}
