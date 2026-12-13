"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AboutContent } from "../config/portfolioContent";
import { buildNaturalWordSpans, type TypedCueSpec } from "../lib/typingSync";
import { AboutCuriosityCanvas } from "./AboutCuriosityCanvas";
import { CinematicTypedText } from "./CinematicTypedText";

export interface PortfolioAboutProps {
  content: AboutContent;
  reducedMotion: boolean;
}

const PHILOSOPHY_THRESHOLDS = [0.12, 0.34, 0.56, 0.78] as const;

/**
 * Editorial 01 / ABOUT ME section pairing an interactive neural curiosity sculpture
 * on the left with restrained Comfortaa typography and creative philosophy on the right.
 * Driven purely by native vertical scrolling without connecting to the cinematic intro clock.
 */
export function PortfolioAbout({ content, reducedMotion }: PortfolioAboutProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const scrollProgressRef = useRef<number>(reducedMotion ? 1 : 0);
  const philosophyHoverRef = useRef<number>(-1);

  const [hasEntered, setHasEntered] = useState<boolean>(reducedMotion);
  const [headlineClock, setHeadlineClock] = useState<number>(() =>
    reducedMotion ? 2.0 : 0.0
  );
  const [scrollMilestone, setScrollMilestone] = useState<number>(() =>
    reducedMotion ? 1.0 : 0.0
  );
  const [hoveredWord, setHoveredWord] = useState<number>(-1);

  const headlineCue = useMemo<TypedCueSpec>(
    () => ({
      id: "about-headline-cue",
      text: content.headline,
      startSec: 0.06,
      typingEndSec: 0.76,
      wordSpans: buildNaturalWordSpans(content.headline, 0.06, 0.76),
      placementMode: "centeredIdentity",
      provisional: false,
    }),
    [content.headline]
  );

  // Trigger headline typing once cleanly as section enters viewport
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
      { threshold: 0.16 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [hasEntered, reducedMotion]);

  useEffect(() => {
    if (!hasEntered || reducedMotion) return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const sec = (now - start) / 1000;
      setHeadlineClock(sec);
      if (sec < 1.05) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hasEntered, reducedMotion]);

  // Continuous native scroll tracking with smooth damping (never interrupts or snaps scroll)
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;

    let targetP = reducedMotion ? 1 : 0;
    let rafId = 0;
    let lastNotified = -1;

    const computeRawProgress = () => {
      const rect = node.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      // Maps smoothly from bottom-edge entry (0.0) across the readable zone (1.0)
      const start = vh * 0.88;
      const end = vh * 0.12;
      return Math.max(0, Math.min(1, (start - rect.top) / Math.max(1, start - end)));
    };

    const stepDamp = () => {
      if (reducedMotion) {
        scrollProgressRef.current = 1;
        return;
      }
      const diff = targetP - scrollProgressRef.current;
      if (Math.abs(diff) > 0.001) {
        scrollProgressRef.current += diff * 0.14;
        if (Math.abs(scrollProgressRef.current - lastNotified) >= 0.03) {
          lastNotified = scrollProgressRef.current;
          setScrollMilestone(scrollProgressRef.current);
        }
        rafId = requestAnimationFrame(stepDamp);
      } else {
        scrollProgressRef.current = targetP;
        if (Math.abs(targetP - lastNotified) >= 0.01) {
          lastNotified = targetP;
          setScrollMilestone(targetP);
        }
        rafId = 0;
      }
    };

    const onScroll = () => {
      targetP = computeRawProgress();
      if (!reducedMotion && !rafId) {
        rafId = requestAnimationFrame(stepDamp);
      } else if (reducedMotion) {
        scrollProgressRef.current = 1;
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const activeHeadlineTime = reducedMotion ? 2.0 : headlineClock;

  return (
    <section
      ref={sectionRef}
      id={content.id}
      className="portfolio-about-section"
      aria-labelledby="about-heading"
    >
      <div className="portfolio-about-grid">
        <div className="portfolio-about-visual">
          <AboutCuriosityCanvas
            scrollProgressRef={scrollProgressRef}
            philosophyHoverRef={philosophyHoverRef}
            reducedMotion={reducedMotion}
          />
        </div>

        <div className="portfolio-about-copy">
          <p className="portfolio-about-identifier">{content.identifier}</p>

          <div className="portfolio-about-headline-wrap">
            {hasEntered ? (
              <CinematicTypedText
                cue={headlineCue}
                timelineSec={activeHeadlineTime}
                reducedMotion={reducedMotion}
                as="h2"
                className="portfolio-about-headline"
              />
            ) : (
              <h2 id="about-heading" className="portfolio-about-headline typed-ghost">
                {content.headline}
              </h2>
            )}
            {hasEntered && (
              <span id="about-heading" className="sr-only">
                {content.headline}
              </span>
            )}
          </div>

          <p className="portfolio-about-intro">{content.introduction}</p>
          <p className="portfolio-about-body portfolio-about-body--compact">
            {content.supportingParagraph}
          </p>
          <p className="portfolio-about-body">{content.approachParagraph}</p>

          <ul
            className="portfolio-about-philosophy"
            aria-label="Creative philosophy"
          >
            {content.philosophyWords.map((word, idx) => {
              const revealed =
                reducedMotion ||
                hasEntered ||
                scrollMilestone >= PHILOSOPHY_THRESHOLDS[idx];
              const isHighlighted =
                hoveredWord === idx ||
                (hoveredWord < 0 &&
                  scrollMilestone >= PHILOSOPHY_THRESHOLDS[idx] &&
                  (idx === content.philosophyWords.length - 1 ||
                    scrollMilestone < PHILOSOPHY_THRESHOLDS[idx + 1]));

              return (
                <li
                  key={word}
                  className={`philosophy-item${revealed ? " is-revealed" : ""}${isHighlighted ? " is-active" : ""}`}
                >
                  <button
                    type="button"
                    className="philosophy-btn"
                    onMouseEnter={() => {
                      philosophyHoverRef.current = idx;
                      setHoveredWord(idx);
                    }}
                    onMouseLeave={() => {
                      philosophyHoverRef.current = -1;
                      setHoveredWord(-1);
                    }}
                    onFocus={() => {
                      philosophyHoverRef.current = idx;
                      setHoveredWord(idx);
                    }}
                    onBlur={() => {
                      philosophyHoverRef.current = -1;
                      setHoveredWord(-1);
                    }}
                  >
                    {word}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
