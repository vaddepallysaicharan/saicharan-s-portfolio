"use client";

import { useEffect, useMemo, useState } from "react";
import type { HeroContent } from "../config/portfolioContent";
import type { ParticleFormation } from "../lib/formationTypes";
import { buildNaturalWordSpans, type TypedCueSpec } from "../lib/typingSync";
import { CinematicTypedText } from "./CinematicTypedText";
import { HeroPortraitCanvas } from "./HeroPortraitCanvas";
import { MonochromeGithubIcon, MonochromeLinkedInIcon } from "./SocialIcons";

export interface PortfolioHeroProps {
  content: HeroContent;
  portraitFormation?: ParticleFormation;
  portraitSrc: string;
  reducedMotion: boolean;
}

/**
 * Full-viewport split-composition editorial Hero pairing typed monochrome identity
 * on the left with Saicharan's high-definition particle portrait on the right.
 */
export function PortfolioHero({
  content,
  portraitFormation,
  portraitSrc,
  reducedMotion,
}: PortfolioHeroProps) {
  const [entranceSec, setEntranceSec] = useState<number>(() =>
    reducedMotion ? 2.0 : 0.0
  );

  const nameCue = useMemo<TypedCueSpec>(
    () => ({
      id: "hero-name-cue",
      text: content.name,
      startSec: 0.14,
      typingEndSec: 0.88,
      wordSpans: buildNaturalWordSpans(content.name, 0.14, 0.88),
      placementMode: "centeredIdentity",
      provisional: false,
    }),
    [content.name]
  );

  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;
    const t0 = performance.now();

    const step = (now: number) => {
      const sec = (now - t0) / 1000;
      setEntranceSec(sec);
      if (sec < 1.35) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  const effectiveElapsed = reducedMotion ? 2.0 : entranceSec;
  const stageReady = reducedMotion || effectiveElapsed >= 0.72;
  const actionsReady = reducedMotion || effectiveElapsed >= 0.96;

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
            <CinematicTypedText
              cue={nameCue}
              timelineSec={effectiveElapsed}
              reducedMotion={reducedMotion}
              as="h1"
              className="portfolio-hero-name"
            />
          </div>

          <p
            className={`portfolio-hero-identity${stageReady ? " is-revealed" : ""}`}
          >
            {content.identity}
          </p>

          <p
            className={`portfolio-hero-statement${actionsReady ? " is-revealed" : ""}`}
          >
            {content.statement}
          </p>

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
          <HeroPortraitCanvas
            portraitFormation={portraitFormation}
            portraitSrc={portraitSrc}
            reducedMotion={reducedMotion}
          />
        </div>
      </div>
    </section>
  );
}
