"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  INTRO_COMPLETION_SEC,
  SCROLL_START_SEC,
  TIMELINE_TOTAL_DURATION,
} from "../lib/cinematicTimeline";
import {
  prefersReducedMotion,
  probeWebGL,
  selectQualityTier,
} from "../lib/deviceTier";
import type {
  DialogueCue,
  QualityTier,
  SceneFormationsBundle,
} from "../lib/formationTypes";
import { loadSceneFormations } from "../lib/loadSceneFormations";
import { buildVoidFormation } from "../lib/voidBuilder";
import { IntroOverlay } from "./IntroOverlay";
import { MindTypography } from "./MindTypography";
import { PortraitScene } from "./PortraitScene";
import { WebGLFallback } from "./WebGLFallback";

export interface ClientStageProps {
  portraitSrc: string;
  mindRefSrc: string;
  narrationSrc?: string;
}

function readNormalizedScroll(): number {
  if (typeof window === "undefined") return 0;
  const maxScroll = Math.max(
    1,
    document.documentElement.scrollHeight - window.innerHeight
  );
  return Math.max(0, Math.min(1, window.scrollY / maxScroll));
}

function readInitialSeekSec(): number | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const tRaw = params.get("t");
  if (tRaw !== null) {
    const parsed = Number.parseFloat(tRaw);
    if (Number.isFinite(parsed)) {
      return Math.max(0, Math.min(TIMELINE_TOTAL_DURATION, parsed));
    }
  }
  if (params.get("skipIntro") === "1") {
    return SCROLL_START_SEC;
  }
  return null;
}

export default function ClientStage({
  portraitSrc,
  mindRefSrc,
  narrationSrc,
}: ClientStageProps) {
  const [initialSeekSec] = useState<number | null>(() => readInitialSeekSec());
  const [tier] = useState<QualityTier>(() =>
    selectQualityTier(window.innerWidth, window.location.search)
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    prefersReducedMotion()
  );
  const [useFallback, setUseFallback] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("fallback") === "canvas2d") return true;
    return !probeWebGL().webgl;
  });
  const [introCompleted, setIntroCompleted] = useState<boolean>(() => {
    return initialSeekSec !== null && initialSeekSec >= INTRO_COMPLETION_SEC;
  });
  const [audioNeedsGesture, setAudioNeedsGesture] = useState<boolean>(
    Boolean(narrationSrc)
  );
  const [activeCue, setActiveCue] = useState<DialogueCue | null>(null);
  const [bundle, setBundle] = useState<SceneFormationsBundle | null>(null);

  const voidFormation = useMemo(
    () => buildVoidFormation(tier.particleCount),
    [tier.particleCount]
  );

  const timelineSharedRef = useRef<number>(initialSeekSec ?? 0);
  const scrollActiveRef = useRef<boolean>(false);
  const targetProgressRef = useRef<number>(readNormalizedScroll());
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const introOverlayRef = useRef<HTMLDivElement | null>(null);
  const typographyRef = useRef<HTMLDivElement | null>(null);

  const handleStartAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = timelineSharedRef.current;
    audio
      .play()
      .then(() => setAudioNeedsGesture(false))
      .catch(() => setAudioNeedsGesture(false));
  }, []);

  const handleSkipIntro = useCallback(() => {
    if (window.__BTC_TIMELINE__) {
      window.__BTC_TIMELINE__.skipIntro();
      return;
    }
    timelineSharedRef.current = SCROLL_START_SEC;
    scrollActiveRef.current = true;
    setIntroCompleted(true);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIntroCompleted(true);
  }, []);

  useEffect(() => {
    if (!narrationSrc) return;
    const audio = audioRef.current;
    if (!audio) return;
    audio
      .play()
      .then(() => setAudioNeedsGesture(false))
      .catch(() => setAudioNeedsGesture(true));
  }, [narrationSrc]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => setReducedMotion(media.matches);
    media.addEventListener("change", onMotionChange);

    const onScroll = () => {
      const nextP = readNormalizedScroll();
      targetProgressRef.current = nextP;
      // Only unlock scroll scrubbing once portrait formation completes (20.4s+)
      if (timelineSharedRef.current >= INTRO_COMPLETION_SEC) {
        scrollActiveRef.current = true;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleSkipIntro();
        return;
      }
      if (timelineSharedRef.current < INTRO_COMPLETION_SEC) return;

      const step = window.innerHeight * 0.45;
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        window.scrollBy({ top: step, behavior: "auto" });
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        window.scrollBy({ top: -step, behavior: "auto" });
      } else if (e.key === "Home") {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "auto" });
      } else if (e.key === "End") {
        e.preventDefault();
        window.scrollTo({
          top: document.documentElement.scrollHeight - window.innerHeight,
          behavior: "auto",
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      media.removeEventListener("change", onMotionChange);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [handleSkipIntro]);

  useEffect(() => {
    const controller = new AbortController();

    loadSceneFormations(
      portraitSrc,
      mindRefSrc,
      tier.particleCount,
      tier.filamentBudgetScale,
      controller.signal
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setBundle(result);
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setUseFallback(true);
      });

    return () => {
      controller.abort();
    };
  }, [portraitSrc, mindRefSrc, tier]);

  return (
    <div className="scroll-runway">
      <main
        className="stage"
        tabIndex={0}
        aria-label="Beyond the Code: Cinematic Origin and The Mind"
      >
        <p className="sr-only">
          Continuous particle film: Infinite Space, Identity Reveal, Portrait Reconstruction, Chiseled Fracture, and The Mind.
        </p>
        {!useFallback && (
          <PortraitScene
            voidFormation={voidFormation}
            bundle={bundle}
            tier={tier}
            reducedMotion={reducedMotion}
            introCompleted={introCompleted}
            timelineSharedRef={timelineSharedRef}
            scrollActiveRef={scrollActiveRef}
            targetProgressRef={targetProgressRef}
            audioRef={audioRef}
            initialSeekSec={initialSeekSec}
            introOverlayRef={introOverlayRef}
            typographyRef={typographyRef}
            onIntroComplete={handleIntroComplete}
            onActiveCueChange={setActiveCue}
            onWebGLFailure={() => setUseFallback(true)}
          />
        )}
        {useFallback && (
          <WebGLFallback
            voidFormation={voidFormation}
            bundle={bundle}
            reducedMotion={reducedMotion}
            introCompleted={introCompleted}
            timelineSharedRef={timelineSharedRef}
            scrollActiveRef={scrollActiveRef}
            targetProgressRef={targetProgressRef}
            initialSeekSec={initialSeekSec}
            introOverlayRef={introOverlayRef}
            typographyRef={typographyRef}
            onIntroComplete={handleIntroComplete}
            onActiveCueChange={setActiveCue}
          />
        )}
        <IntroOverlay
          containerRef={introOverlayRef}
          introCompleted={introCompleted}
          narrationSrc={narrationSrc}
          audioRef={audioRef}
          audioNeedsGesture={audioNeedsGesture}
          activeCue={activeCue}
          onStartAudio={handleStartAudio}
          onSkip={handleSkipIntro}
        />
        <MindTypography containerRef={typographyRef} />
      </main>
    </div>
  );
}
