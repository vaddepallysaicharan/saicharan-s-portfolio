"use client";

import { useEffect, useRef } from "react";
import type { SceneFormationsBundle } from "../lib/formationTypes";

export interface WebGLFallbackProps {
  bundle: SceneFormationsBundle | null;
  reducedMotion: boolean;
  targetProgressRef: React.RefObject<number>;
  typographyRef: React.RefObject<HTMLDivElement | null>;
}

const EMERGENCE_DURATION = 3.8;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Graceful Canvas2D fallback supporting Scene 1 -> Scene 2 scroll morphing,
 * reversible scrubbing, and pure #000000 silver-white aesthetics.
 */
export function WebGLFallback({
  bundle,
  reducedMotion,
  targetProgressRef,
  typographyRef,
}: WebGLFallbackProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let rafId = 0;
    const startTime = performance.now();
    let smoothedProgress = targetProgressRef.current;

    const renderFrame = (now: number) => {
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
      smoothedProgress = reducedMotion
        ? targetP
        : smoothedProgress + (targetP - smoothedProgress) * 0.16;

      if (typographyRef.current) {
        const reveal = smoothstep(0.85, 0.96, smoothedProgress);
        typographyRef.current.style.setProperty("--mind-reveal", reveal.toFixed(3));
      }

      if (bundle) {
        const { portrait, mind, filaments } = bundle;
        const elapsed = (now - startTime) / 1000;
        const em = reducedMotion ? 1 : Math.min(1, elapsed / EMERGENCE_DURATION);
        const easedEm = em * em * (3 - 2 * em);
        const morphT = smoothstep(0.18, 0.85, smoothedProgress);
        const flowBell = Math.sin(morphT * Math.PI);

        const aspect = width / Math.max(1, height);
        const portraitScale =
          aspect < 1
            ? (targetW * 1.18) / portrait.worldWidth
            : Math.min(
                (targetW * 0.78) / portrait.worldWidth,
                (targetH * 0.82) / portrait.worldHeight
              );
        const mindScale =
          aspect < 1
            ? Math.min((targetW * 0.82) / mind.worldWidth, (targetH * 0.62) / mind.worldHeight)
            : Math.min((targetW * 0.72) / mind.worldWidth, (targetH * 0.76) / mind.worldHeight);
        const scale = portraitScale + (mindScale - portraitScale) * morphT;

        const cx = targetW * (0.5 + (aspect >= 1 ? 0.03 * morphT : 0));
        const cy = targetH * (0.5 - (aspect < 1 ? 0.07 * morphT : 0.01 * morphT));

        // Draw subtle neural filaments in Phase D/E
        if (smoothedProgress > 0.56) {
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

        const step = Math.max(1, Math.floor(portrait.count / 14000));
        for (let i = 0; i < portrait.count; i += step) {
          const p3 = i * 3;
          const p4 = i * 4;
          const lum = portrait.meta[p4] + (mind.meta[p4] - portrait.meta[p4]) * morphT;
          const size = portrait.meta[p4 + 1] + (mind.meta[p4 + 1] - portrait.meta[p4 + 1]) * morphT;
          const seed = portrait.meta[p4 + 3];

          const delay = (1 - portrait.meta[p4]) * 0.35 + seed * 0.2;
          const local = Math.max(0, Math.min(1, (easedEm - delay) / 0.5));
          if (local <= 0.01) continue;

          const x =
            portrait.positions[p3] +
            (mind.positions[p3] - portrait.positions[p3]) * morphT +
            Math.sin(seed * 20 + morphT * 4) * 0.32 * flowBell;
          const y =
            portrait.positions[p3 + 1] +
            (mind.positions[p3 + 1] - portrait.positions[p3 + 1]) * morphT +
            Math.cos(seed * 16 + morphT * 3) * 0.24 * flowBell;
          const z =
            portrait.positions[p3 + 2] +
            (mind.positions[p3 + 2] - portrait.positions[p3 + 2]) * morphT;

          const depthScale = 1 + z * 0.14;
          const sx = cx + x * scale * depthScale;
          const sy = cy - y * scale * depthScale;

          const v = Math.round(255 * Math.min(1, lum * local));
          if (v < 6) continue;

          const r = Math.max(0.85, size * 0.9 * dpr * depthScale);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(sx - r * 0.5, sy - r * 0.5, r, r);
        }
      }

      if (
        !reducedMotion &&
        ((now - startTime) / 1000 < EMERGENCE_DURATION + 0.5 ||
          Math.abs(targetProgressRef.current - smoothedProgress) > 0.002)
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
  }, [bundle, reducedMotion, targetProgressRef, typographyRef]);

  return <canvas ref={canvasRef} aria-hidden="true" className="stage-canvas" />;
}
