"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  prefersReducedMotion,
  probeWebGL,
  selectQualityTier,
} from "../lib/deviceTier";
import type { QualityTier, SceneFormationsBundle } from "../lib/formationTypes";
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
  const params = new URLSearchParams(window.location.search);
  const override = params.get("progress");
  if (override !== null) {
    const parsed = Number.parseFloat(override);
    if (Number.isFinite(parsed)) {
      return Math.max(0, Math.min(1, parsed));
    }
  }
  const maxScroll = Math.max(
    1,
    document.documentElement.scrollHeight - window.innerHeight
  );
  return Math.max(0, Math.min(1, window.scrollY / maxScroll));
}

function readSkipParam(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("skipIntro") === "1" || params.has("progress");
}

export default function ClientStage({
  portraitSrc,
  mindRefSrc,
  narrationSrc,
}: ClientStageProps) {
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
  const [introCompleted, setIntroCompleted] = useState<boolean>(() =>
    readSkipParam()
  );
  const [bundle, setBundle] = useState<SceneFormationsBundle | null>(null);

  const voidFormation = useMemo(
    () => buildVoidFormation(tier.particleCount),
    [tier.particleCount]
  );

  const skipRequestedRef = useRef<boolean>(readSkipParam());
  const introTimeSharedRef = useRef<number>(readSkipParam() ? 12 : 0);
  const targetProgressRef = useRef<number>(readNormalizedScroll());
  const introOverlayRef = useRef<HTMLDivElement | null>(null);
  const typographyRef = useRef<HTMLDivElement | null>(null);

  const handleSkipIntro = useCallback(() => {
    skipRequestedRef.current = true;
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIntroCompleted(true);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => setReducedMotion(media.matches);
    media.addEventListener("change", onMotionChange);

    const onScroll = () => {
      targetProgressRef.current = readNormalizedScroll();
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !skipRequestedRef.current) {
        skipRequestedRef.current = true;
        return;
      }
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
  }, []);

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
        aria-label="Beyond the Code: Origin and The Mind"
      >
        <p className="sr-only">
          Cinematic introduction of Saicharan emerging from space particles, transitioning on scroll into The Mind.
        </p>
        {!useFallback && (
          <PortraitScene
            voidFormation={voidFormation}
            bundle={bundle}
            tier={tier}
            reducedMotion={reducedMotion}
            introCompleted={introCompleted}
            introTimeSharedRef={introTimeSharedRef}
            skipRequestedRef={skipRequestedRef}
            targetProgressRef={targetProgressRef}
            introOverlayRef={introOverlayRef}
            typographyRef={typographyRef}
            onIntroComplete={handleIntroComplete}
            onWebGLFailure={() => setUseFallback(true)}
          />
        )}
        {useFallback && (
          <WebGLFallback
            voidFormation={voidFormation}
            bundle={bundle}
            reducedMotion={reducedMotion}
            introCompleted={introCompleted}
            introTimeSharedRef={introTimeSharedRef}
            skipRequestedRef={skipRequestedRef}
            targetProgressRef={targetProgressRef}
            introOverlayRef={introOverlayRef}
            typographyRef={typographyRef}
            onIntroComplete={handleIntroComplete}
          />
        )}
        <IntroOverlay
          containerRef={introOverlayRef}
          introCompleted={introCompleted}
          narrationSrc={narrationSrc}
          onSkip={handleSkipIntro}
        />
        <MindTypography containerRef={typographyRef} />
      </main>
    </div>
  );
}
