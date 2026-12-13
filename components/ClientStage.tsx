"use client";

import { useEffect, useRef, useState } from "react";
import {
  prefersReducedMotion,
  probeWebGL,
  selectQualityTier,
} from "../lib/deviceTier";
import type { QualityTier, SceneFormationsBundle } from "../lib/formationTypes";
import { loadSceneFormations } from "../lib/loadSceneFormations";
import { MindTypography } from "./MindTypography";
import { phaseAtProgress, PortraitScene } from "./PortraitScene";
import { WebGLFallback } from "./WebGLFallback";

export interface ClientStageProps {
  portraitSrc: string;
  mindRefSrc: string;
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

export default function ClientStage({
  portraitSrc,
  mindRefSrc,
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
  const [bundle, setBundle] = useState<SceneFormationsBundle | null>(null);

  const targetProgressRef = useRef<number>(readNormalizedScroll());
  const typographyRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    if (useFallback && bundle) {
      const updateFallbackPerf = () => {
        const p = targetProgressRef.current;
        window.__BTC_PERF__ = {
          backend: "canvas2d",
          tier: tier.name,
          particleCount: bundle.portrait.count,
          filamentSegments: bundle.filaments.segmentCount,
          drawCalls: 1,
          dpr: Math.min(window.devicePixelRatio || 1, 1.5),
          viewport: { width: window.innerWidth, height: window.innerHeight },
          fps: 0,
          avgFrameMs: 0,
          p95FrameMs: 0,
          framesMeasured: 1,
          emergence: 1,
          scrollProgress: Number(p.toFixed(3)),
          phase: phaseAtProgress(p),
          reducedMotion,
        };
      };
      updateFallbackPerf();
      window.addEventListener("scroll", updateFallbackPerf, { passive: true });
      return () => window.removeEventListener("scroll", updateFallbackPerf);
    }
  }, [useFallback, bundle, tier, reducedMotion]);

  return (
    <div className="scroll-runway">
      <main
        className="stage"
        tabIndex={0}
        aria-label="Beyond the Code: Portrait emergence into The Mind"
      >
        <p className="sr-only">
          Scroll to transition from Scene 1 (particle portrait of Saicharan) into Scene 2 (The Mind).
        </p>
        {bundle && !useFallback && (
          <PortraitScene
            bundle={bundle}
            tier={tier}
            reducedMotion={reducedMotion}
            targetProgressRef={targetProgressRef}
            typographyRef={typographyRef}
            onWebGLFailure={() => setUseFallback(true)}
          />
        )}
        {useFallback && (
          <WebGLFallback
            bundle={bundle}
            reducedMotion={reducedMotion}
            targetProgressRef={targetProgressRef}
            typographyRef={typographyRef}
          />
        )}
        <MindTypography containerRef={typographyRef} />
      </main>
    </div>
  );
}
