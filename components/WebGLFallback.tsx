"use client";

import { useEffect, useRef } from "react";
import type { ParticleFormation } from "../lib/formationTypes";

export interface WebGLFallbackProps {
  formation: ParticleFormation | null;
  reducedMotion: boolean;
}

const EMERGENCE_DURATION = 3.8;

/**
 * Graceful Canvas2D fallback when WebGL is unavailable or context loss is unrecoverable.
 * Preserves the exact pure #000000 background and monochromatic silver-white aesthetic.
 */
export function WebGLFallback({ formation, reducedMotion }: WebGLFallbackProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let rafId = 0;
    const startTime = performance.now();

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

      if (formation) {
        const elapsed = (now - startTime) / 1000;
        const t = reducedMotion ? 1 : Math.min(1, elapsed / EMERGENCE_DURATION);
        const eased = t * t * (3 - 2 * t);

        const aspect = width / Math.max(1, height);
        const scale =
          aspect < 1
            ? (targetW * 1.18) / formation.worldWidth
            : Math.min(
                (targetW * 0.78) / formation.worldWidth,
                (targetH * 0.82) / formation.worldHeight
              );

        const cx = targetW * 0.5;
        const cy = targetH * 0.5;
        // Stride cleanly for smooth Canvas2D software compositing
        const step = Math.max(1, Math.floor(formation.count / 16000));

        for (let i = 0; i < formation.count; i += step) {
          const p3 = i * 3;
          const p4 = i * 4;
          const lum = formation.meta[p4];
          const size = formation.meta[p4 + 1];
          const seed = formation.meta[p4 + 3];

          const delay = (1 - lum) * 0.35 + seed * 0.2;
          const local = Math.max(0, Math.min(1, (eased - delay) / 0.5));
          if (local <= 0.01) continue;

          const x = formation.positions[p3];
          const y = formation.positions[p3 + 1];
          const z = formation.positions[p3 + 2];

          const depthScale = 1 + z * 0.14;
          const sx = cx + x * scale * depthScale;
          const sy = cy - y * scale * depthScale;

          const v = Math.round(255 * Math.min(1, lum * local));
          if (v < 6) continue;

          const r = Math.max(0.85, size * 0.95 * dpr * depthScale);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(sx - r * 0.5, sy - r * 0.5, r, r);
        }
      }

      if (!reducedMotion && (now - startTime) / 1000 < EMERGENCE_DURATION + 0.5) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    const onResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(renderFrame);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, [formation, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="stage-canvas"
    />
  );
}
