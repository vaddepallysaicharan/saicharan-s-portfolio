"use client";

import { useEffect, useRef } from "react";
import type { ParticleFormation, SceneFormationsBundle } from "../lib/formationTypes";
import { introPhaseAtTime, phaseAtProgress } from "./PortraitScene";

export interface WebGLFallbackProps {
  voidFormation: ParticleFormation;
  bundle: SceneFormationsBundle | null;
  reducedMotion: boolean;
  introCompleted: boolean;
  introTimeSharedRef: React.RefObject<number>;
  skipRequestedRef: React.RefObject<boolean>;
  targetProgressRef: React.RefObject<number>;
  introOverlayRef: React.RefObject<HTMLDivElement | null>;
  typographyRef: React.RefObject<HTMLDivElement | null>;
  onIntroComplete: () => void;
}

const INTRO_DURATION = 12.0;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Graceful Canvas2D fallback supporting Void -> Convergence -> Portrait -> Scene 2 Mind,
 * reversible scrubbing, reduced motion, and pure #000000 silver-white aesthetics.
 */
export function WebGLFallback({
  voidFormation,
  bundle,
  reducedMotion,
  introCompleted,
  introTimeSharedRef,
  skipRequestedRef,
  targetProgressRef,
  introOverlayRef,
  typographyRef,
  onIntroComplete,
}: WebGLFallbackProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let rafId = 0;
    let lastNow = performance.now();
    let introTime =
      introCompleted || reducedMotion
        ? INTRO_DURATION
        : Math.max(0, introTimeSharedRef.current);
    let doneNotified = introCompleted || reducedMotion;
    let smoothedProgress = targetProgressRef.current;

    if (reducedMotion && !introCompleted) {
      onIntroComplete();
    }

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = window.innerWidth;
      const height = window.innerHeight;
      const targetW = Math.max(1, Math.round(width * dpr));
      const targetH = Math.max(1, Math.round(height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, targetW, targetH);

      const targetP = targetProgressRef.current;
      if (!doneNotified) {
        const fast = skipRequestedRef.current || targetP > 0.035;
        introTime = bundle
          ? Math.min(INTRO_DURATION, introTime + dt * (fast ? 18 : 1))
          : Math.min(2.8, introTime + dt);
        introTimeSharedRef.current = introTime;
        if (bundle && introTime >= INTRO_DURATION) {
          doneNotified = true;
          onIntroComplete();
        }
      }

      smoothedProgress = reducedMotion
        ? targetP
        : smoothedProgress + (targetP - smoothedProgress) * 0.16;

      if (introOverlayRef.current) {
        const scrollHide = 1 - smoothstep(0.015, 0.055, smoothedProgress);
        const dialogueOpacity = doneNotified
          ? 0
          : smoothstep(2.9, 3.65, introTime) *
            (1 - smoothstep(4.95, 6.15, introTime)) *
            scrollHide;
        const skipOpacity = doneNotified
          ? 0
          : smoothstep(0.5, 1.1, introTime) *
            (1 - smoothstep(10.2, 11.0, introTime)) *
            scrollHide;
        const cueOpacity =
          smoothstep(10.6, 11.6, introTime) * (1 - smoothstep(0.01, 0.06, smoothedProgress));

        introOverlayRef.current.style.setProperty(
          "--intro-text-opacity",
          dialogueOpacity.toFixed(3)
        );
        introOverlayRef.current.style.setProperty("--skip-opacity", skipOpacity.toFixed(3));
        introOverlayRef.current.style.setProperty("--scroll-cue-opacity", cueOpacity.toFixed(3));
      }

      if (typographyRef.current) {
        const reveal = smoothstep(0.85, 0.96, smoothedProgress);
        typographyRef.current.style.setProperty("--mind-reveal", reveal.toFixed(3));
      }

      const aspect = width / Math.max(1, height);
      const portrait = bundle?.portrait;
      const mind = bundle?.mind;
      const filaments = bundle?.filaments;

      const pWorldW = portrait?.worldWidth ?? 3.2;
      const pWorldH = portrait?.worldHeight ?? 1.8;
      const mWorldW = mind?.worldWidth ?? 1.72;
      const mWorldH = mind?.worldHeight ?? 2.04;

      const portraitScale =
        aspect < 1
          ? (targetW * 1.18) / pWorldW
          : Math.min((targetW * 0.78) / pWorldW, (targetH * 0.82) / pWorldH);
      const mindScale =
        aspect < 1
          ? Math.min((targetW * 0.82) / mWorldW, (targetH * 0.62) / mWorldH)
          : Math.min((targetW * 0.72) / mWorldW, (targetH * 0.76) / mWorldH);

      const morphT = bundle ? smoothstep(0.18, 0.85, smoothedProgress) : 0;
      const flowBell = Math.sin(morphT * Math.PI);
      const scale = portraitScale + (mindScale - portraitScale) * morphT;

      const cx = targetW * (0.5 + (aspect >= 1 ? 0.03 * morphT : 0));
      const cy = targetH * (0.5 - (aspect < 1 ? 0.07 * morphT : 0.01 * morphT));

      if (filaments && smoothedProgress > 0.56) {
        const filReveal = smoothstep(0.56, 0.86, smoothedProgress);
        ctx.lineWidth = Math.max(0.75, 0.85 * dpr);
        const fStep = Math.max(1, Math.floor(filaments.segmentCount / 1800));
        for (let s = 0; s < filaments.segmentCount; s += fStep) {
          const m0 = s * 8;
          const lum = filaments.meta[m0];
          const coreW = filaments.meta[m0 + 1];
          const alpha = lum * (0.24 + 0.18 * coreW) * filReveal;
          if (alpha < 0.02) continue;

          const v0 = s * 6;
          const x0 = cx + filaments.positions[v0] * scale;
          const y0 = cy - filaments.positions[v0 + 1] * scale;
          const x1 = cx + filaments.positions[v0 + 3] * scale;
          const y1 = cy - filaments.positions[v0 + 4] * scale;
          const v = Math.round(255 * alpha);
          ctx.strokeStyle = `rgb(${v},${v},${v})`;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
      }

      const step = Math.max(1, Math.floor(voidFormation.count / 14000));
      const tSec = now / 1000;
      for (let i = 0; i < voidFormation.count; i += step) {
        const p3 = i * 3;
        const p4 = i * 4;

        const vx = voidFormation.positions[p3];
        const vy = voidFormation.positions[p3 + 1];
        const vz = voidFormation.positions[p3 + 2];
        const vLum = voidFormation.meta[p4];
        const vSize = voidFormation.meta[p4 + 1];
        const seed = voidFormation.meta[p4 + 3];

        const hierarchy = portrait ? portrait.meta[p4 + 3] : 0.5;
        const cStart = 3.85 + hierarchy * 2.7 + (seed - 0.5) * 0.42;
        const cEnd = 6.65 + hierarchy * 3.5 + (seed - 0.5) * 0.36;
        const convT = portrait
          ? doneNotified
            ? 1
            : smoothstep(cStart, cEnd, introTime)
          : 0;

        const targetX =
          portrait && mind
            ? portrait.positions[p3] + (mind.positions[p3] - portrait.positions[p3]) * morphT
            : vx;
        const targetY =
          portrait && mind
            ? portrait.positions[p3 + 1] +
              (mind.positions[p3 + 1] - portrait.positions[p3 + 1]) * morphT
            : vy;
        const targetZ =
          portrait && mind
            ? portrait.positions[p3 + 2] +
              (mind.positions[p3 + 2] - portrait.positions[p3 + 2]) * morphT
            : vz;

        const drift = reducedMotion ? 0 : Math.sin(tSec * 0.25 + seed * 30) * 0.12;
        const x =
          (vx + drift) +
          (targetX - (vx + drift)) * convT +
          Math.sin(seed * 20 + morphT * 4) * 0.32 * flowBell;
        const y =
          (vy + drift * 0.7) +
          (targetY - (vy + drift * 0.7)) * convT +
          Math.cos(seed * 16 + morphT * 3) * 0.24 * flowBell;
        const z = vz + (targetZ - vz) * convT;

        const lumTarget =
          portrait && mind
            ? portrait.meta[p4] + (mind.meta[p4] - portrait.meta[p4]) * morphT
            : vLum;
        const lum = vLum + (lumTarget - vLum) * convT;
        const sizeTarget =
          portrait && mind
            ? portrait.meta[p4 + 1] + (mind.meta[p4 + 1] - portrait.meta[p4 + 1]) * morphT
            : vSize;
        const size = vSize + (sizeTarget - vSize) * convT;

        const depthScale = Math.max(0.35, 1 + z * 0.14);
        const sx = cx + x * scale * depthScale;
        const sy = cy - y * scale * depthScale;

        const v = Math.round(255 * Math.min(1, lum));
        if (v < 6) continue;

        const r = Math.max(0.85, size * 0.9 * dpr * depthScale);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(sx - r * 0.5, sy - r * 0.5, r, r);
      }

      window.__BTC_PERF__ = {
        backend: "canvas2d",
        tier: "fallback",
        particleCount: voidFormation.count,
        filamentSegments: filaments?.segmentCount ?? 0,
        drawCalls: 1,
        dpr,
        viewport: { width, height },
        fps: 0,
        avgFrameMs: 0,
        p95FrameMs: 0,
        framesMeasured: 1,
        introTime: Number(introTime.toFixed(2)),
        introProgress: Number((introTime / INTRO_DURATION).toFixed(3)),
        introPhase: introPhaseAtTime(introTime),
        introCompleted: doneNotified,
        scrollProgress: Number(smoothedProgress.toFixed(3)),
        phase: phaseAtProgress(smoothedProgress),
        reducedMotion,
      };

      if (
        !reducedMotion &&
        (!doneNotified || Math.abs(targetProgressRef.current - smoothedProgress) > 0.002)
      ) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const scheduleFrame = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(renderFrame);
    };

    scheduleFrame();
    window.addEventListener("resize", scheduleFrame);
    window.addEventListener("scroll", scheduleFrame, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", scheduleFrame);
      window.removeEventListener("scroll", scheduleFrame);
    };
  }, [
    bundle,
    introCompleted,
    introOverlayRef,
    introTimeSharedRef,
    onIntroComplete,
    reducedMotion,
    skipRequestedRef,
    targetProgressRef,
    typographyRef,
    voidFormation,
  ]);

  return <canvas ref={canvasRef} aria-hidden="true" className="stage-canvas" />;
}
