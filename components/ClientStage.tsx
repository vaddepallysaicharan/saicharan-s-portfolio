"use client";

import { useEffect, useState } from "react";
import {
  prefersReducedMotion,
  probeWebGL,
  selectQualityTier,
} from "../lib/deviceTier";
import type { ParticleFormation, QualityTier } from "../lib/formationTypes";
import { loadPortraitFormation } from "../lib/loadPortraitFormation";
import { PortraitScene } from "./PortraitScene";
import { WebGLFallback } from "./WebGLFallback";

export interface ClientStageProps {
  portraitSrc: string;
}

export default function ClientStage({ portraitSrc }: ClientStageProps) {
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
  const [formation, setFormation] = useState<ParticleFormation | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => setReducedMotion(media.matches);
    media.addEventListener("change", onMotionChange);
    return () => media.removeEventListener("change", onMotionChange);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    loadPortraitFormation(portraitSrc, tier.particleCount, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setFormation(result);
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setUseFallback(true);
      });

    return () => {
      controller.abort();
    };
  }, [portraitSrc, tier]);

  useEffect(() => {
    if (useFallback && formation) {
      window.__BTC_PERF__ = {
        backend: "canvas2d",
        tier: tier.name,
        particleCount: formation.count,
        dpr: Math.min(window.devicePixelRatio || 1, 1.5),
        viewport: { width: window.innerWidth, height: window.innerHeight },
        fps: 0,
        avgFrameMs: 0,
        p95FrameMs: 0,
        framesMeasured: 1,
        emergence: 1,
        reducedMotion,
      };
    }
  }, [useFallback, formation, tier, reducedMotion]);

  return (
    <main className="stage" aria-label="Beyond the Code: Portrait particle emergence">
      <p className="sr-only">
        Scene 1: Silver-white particles forming a portrait of Saicharan on a black background.
      </p>
      {formation && !useFallback && (
        <PortraitScene
          formation={formation}
          tier={tier}
          reducedMotion={reducedMotion}
          onWebGLFailure={() => setUseFallback(true)}
        />
      )}
      {useFallback && (
        <WebGLFallback formation={formation} reducedMotion={reducedMotion} />
      )}
    </main>
  );
}
