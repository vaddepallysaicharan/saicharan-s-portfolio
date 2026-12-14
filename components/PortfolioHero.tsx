"use client";

import { useMemo } from "react";
import type { HeroContent } from "../config/portfolioContent";
import { HANDOFF_TIMING } from "../lib/cinematicTimeline";
import type { ParticleFormation } from "../lib/formationTypes";
import {
  createPortfolioTypedCue,
  createTypedCue,
  type TypedCueSpec,
} from "../lib/typingSync";
import { CinematicTypingText, useTypingClock } from "./CinematicTypingText";
import { HeroPortraitCanvas } from "./HeroPortraitCanvas";
import type { PortfolioAssemblyState } from "./PortfolioShell";
import { MonochromeGithubIcon, MonochromeLinkedInIcon } from "./SocialIcons";
import { StageErrorBoundary } from "./StageErrorBoundary";

export interface PortfolioHeroProps {
  content: HeroContent;
  portraitFormation?: ParticleFormation;
  portraitSrc: string;
  reducedMotion: boolean;
  assemblyState?: PortfolioAssemblyState;
  assemblyTimelineSec?: number;
  assemblyGuided?: boolean;
}

/**
 * Full-viewport split-composition editorial Hero pairing character-by-character
 * monochrome Comfortaa typography on the left with Saicharan's high-definition
 * particle portrait on the right.
 */
export function PortfolioHero({
  content,
  portraitFormation,
  portraitSrc,
  reducedMotion,
  assemblyState = "ready",
  assemblyTimelineSec,
  assemblyGuided = false,
}: PortfolioHeroProps) {
  const localClock = useTypingClock({
    active: !assemblyGuided,
    resetKey: "hero-skip-entrance",
    durationSec: 3.4,
    reducedMotion: reducedMotion || assemblyGuided,
  });

  const nameCue = useMemo<TypedCueSpec>(() => {
    if (assemblyGuided) {
      return createTypedCue({
        id: "hero-name-cue",
        text: content.name,
        startSec: HANDOFF_TIMING.pageFormationStart + 1.48,
        typingEndSec: HANDOFF_TIMING.pageFormationStart + 2.30,
        placementMode: "centeredIdentity",
      });
    }
    return createPortfolioTypedCue("hero-name-cue", content.name, 1.15, 0.1);
  }, [assemblyGuided, content.name]);

  const identityCue = useMemo<TypedCueSpec>(() => {
    if (assemblyGuided) {
      return createTypedCue({
        id: "hero-identity-cue",
        text: content.identity,
        startSec: HANDOFF_TIMING.pageFormationStart + 1.95,
        typingEndSec: HANDOFF_TIMING.pageFormationStart + 2.85,
        placementMode: "centeredIdentity",
      });
    }
    return createPortfolioTypedCue(
      "hero-identity-cue",
      content.identity,
      2.1,
      0.85
    );
  }, [assemblyGuided, content.identity]);

  const statementCue = useMemo<TypedCueSpec>(() => {
    if (assemblyGuided) {
      return createTypedCue({
        id: "hero-statement-cue",
        text: content.statement,
        startSec: HANDOFF_TIMING.pageFormationStart + 2.05,
        typingEndSec: HANDOFF_TIMING.pageFormationStart + 3.1,
        placementMode: "centeredIdentity",
      });
    }
    return createPortfolioTypedCue(
      "hero-statement-cue",
      content.statement,
      1.85,
      1.45
    );
  }, [assemblyGuided, content.statement]);

  const effectiveTimelineSec = reducedMotion
    ? 200
    : assemblyGuided
      ? assemblyState === "prestaging"
        ? 110.2
        : assemblyState === "assembling"
          ? (assemblyTimelineSec ?? 112.0)
          : 200
      : localClock;

  const actionsReady = reducedMotion || assemblyGuided || localClock >= 0.96;

  return (
    <section
      id="home"
      className="portfolio-hero"
      aria-label="Portfolio Introduction"
    >
      <div className="portfolio-hero-inner portfolio-hero-grid">
        <div className="portfolio-hero-copy">
          <p className="portfolio-hero-eyebrow">{content.eyebrow}</p>

          <div className="portfolio-hero-name-wrap">
            <CinematicTypingText
              cue={nameCue}
              timelineSec={effectiveTimelineSec}
              reducedMotion={reducedMotion}
              as="h1"
              className="portfolio-hero-name"
              reserveSpace
            />
          </div>

          <CinematicTypingText
            cue={identityCue}
            timelineSec={effectiveTimelineSec}
            reducedMotion={reducedMotion}
            as="p"
            className="portfolio-hero-identity"
            reserveSpace
          />

          <CinematicTypingText
            cue={statementCue}
            timelineSec={effectiveTimelineSec}
            reducedMotion={reducedMotion}
            as="p"
            className="portfolio-hero-statement"
            showCursor={false}
            reserveSpace
          />

          <div
            className={`portfolio-hero-actions${actionsReady ? " is-revealed" : ""}`}
          >
            <a
              href={content.primaryAction.href}
              className="portfolio-btn portfolio-btn--primary"
            >
              <span>{content.primaryAction.label}</span>
            </a>
            <a
              href={content.secondaryAction.href}
              className="portfolio-btn portfolio-btn--secondary"
            >
              <span>{content.secondaryAction.label}</span>
              <span className="portfolio-btn-arrow" aria-hidden="true">
                →
              </span>
            </a>
          </div>

          <div
            className={`portfolio-hero-socials${actionsReady ? " is-revealed" : ""}`}
            aria-label="Developer profiles"
          >
            {content.socialProfiles.map((profile) => {
              const isLinkedIn = profile.platform.toLowerCase() === "linkedin";
              return (
                <a
                  key={profile.platform}
                  href={profile.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="portfolio-social-link"
                  aria-label={`Vaddepally Saicharan on ${profile.platform} (opens in new tab)`}
                >
                  {isLinkedIn ? (
                    <MonochromeLinkedInIcon size={14} />
                  ) : (
                    <MonochromeGithubIcon size={14} />
                  )}
                  <span>{profile.label}</span>
                </a>
              );
            })}
          </div>
        </div>

        <div className="portfolio-hero-portrait-col">
          <StageErrorBoundary
            name="HeroPortraitCanvas"
            fallback={
              <div className="hero-portrait-stage">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={portraitSrc}
                  alt="Monochrome portrait of Vaddepally Saicharan"
                  className="hero-portrait-canvas"
                  style={{ objectFit: "cover", filter: "grayscale(1) contrast(1.1)" }}
                />
              </div>
            }
          >
            {assemblyState === "prestaging" ? <div className="hero-portrait-stage" aria-hidden="true" /> : (
              <HeroPortraitCanvas portraitFormation={portraitFormation} portraitSrc={portraitSrc} reducedMotion={reducedMotion} />
            )}
          </StageErrorBoundary>
        </div>
      </div>
    </section>
  );
}
