"use client";

import { memo, useEffect, useRef } from "react";
import { createPrng } from "../lib/prng";

export interface HeroSparkBackdropProps {
  /** True when entered continuously at completion of Scene 6; triggers incoming bridge spark. */
  fromSparkCompletion: boolean;
  reducedMotion: boolean;
}

interface AmbientMote {
  nx: number;
  ny: number;
  depth: number;
  size: number;
  alpha: number;
  vx: number;
  vy: number;
  phase: number;
}

/**
 * Lightweight HD ambient particle backdrop for the interactive portfolio Hero.
 * Bridges visually from the final Next Spark particle without running heavy WebGL pipelines.
 */
export const HeroSparkBackdrop = memo(function HeroSparkBackdrop({
  fromSparkCompletion,
  reducedMotion,
}: HeroSparkBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const isNarrow = window.innerWidth < 768;
    const count = isNarrow ? 90 : 185;
    const rand = createPrng(9041);

    const motes: AmbientMote[] = [];
    for (let i = 0; i < count; i++) {
      const depth = 0.2 + rand() * 0.8;
      // Keep reading band calm & spacious while preserving delicate depth in peripheral field
      const nx = rand();
      const ny = rand();
      const distCenter = Math.hypot((nx - 0.44) * 1.25, ny - 0.5);
      const readingQuiet = distCenter < 0.42 ? 0.24 : 0.78;

      motes.push({
        nx,
        ny,
        depth,
        size: 0.72 + depth * 1.25,
        alpha: (0.06 + 0.28 * depth * rand()) * readingQuiet,
        vx: (rand() - 0.5) * 0.004 * depth,
        vy: (-0.0018 - rand() * 0.0035) * depth,
        phase: rand() * Math.PI * 2,
      });
    }

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotion) return;
      pointer.tx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointer.ty = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    if (!reducedMotion) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
    }

    let rafId = 0;
    let lastNow = performance.now();
    const mountNow = lastNow;
    let disposed = false;

    const render = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      const elapsedSec = (now - mountNow) / 1000;
      lastNow = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = window.innerWidth;
      const cssH = window.innerHeight;
      const targetW = Math.max(1, Math.round(cssW * dpr));
      const targetH = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3.5);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3.5);

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, targetW, targetH);

      // Gently reveal ambient atmosphere after entry so transition stays calm
      const fieldReveal = reducedMotion
        ? 1
        : Math.min(1, Math.max(0.15, elapsedSec / 1.35));

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        if (!reducedMotion) {
          m.nx = (m.nx + m.vx * dt + 1) % 1;
          m.ny = (m.ny + m.vy * dt + 1) % 1;
        }
        const parX = pointer.x * 16 * dpr * m.depth;
        const parY = pointer.y * 12 * dpr * m.depth;
        const px = m.nx * targetW + parX;
        const py = m.ny * targetH + parY;

        const twinkle = reducedMotion
          ? 1
          : 0.85 + 0.15 * Math.sin(elapsedSec * 0.9 + m.phase);
        const lum = Math.round(255 * m.alpha * twinkle * fieldReveal);
        if (lum < 6) continue;

        const r = Math.max(0.85, m.size * 0.85 * dpr);
        ctx.fillStyle = `rgb(${lum},${lum},${lum})`;
        ctx.beginPath();
        ctx.arc(px, py, r * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bridge spark coming smoothly from the final luminous particle of Scene 6
      if (fromSparkCompletion) {
        const travel = reducedMotion ? 1 : Math.min(1, elapsedSec / 1.65);
        const ease = 1 - Math.pow(1 - travel, 3);
        const startX = targetW * 0.5;
        const startY = targetH * 0.48;
        const restX = targetW * (isNarrow ? 0.5 : 0.72);
        const restY = targetH * (isNarrow ? 0.22 : 0.34);
        const bx = startX + (restX - startX) * ease + pointer.x * 20 * dpr;
        const by = startY + (restY - startY) * ease + pointer.y * 14 * dpr;
        // Settles into a crisp quiet luminous point in the hero field
        const settleAlpha = 0.92 - 0.52 * ease;
        const v = Math.round(255 * Math.max(0.32, settleAlpha));
        const r = (2.6 - 1.1 * ease) * dpr;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion || elapsedSec < 0.2) {
        rafId = requestAnimationFrame(render);
      }
    };

    const onResize = () => {
      if (reducedMotion) render(performance.now());
    };
    rafId = requestAnimationFrame(render);
    window.addEventListener("resize", onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      if (!reducedMotion) {
        window.removeEventListener("pointermove", onPointerMove);
      }
    };
  }, [fromSparkCompletion, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="hero-spark-backdrop"
      aria-hidden="true"
    />
  );
});
