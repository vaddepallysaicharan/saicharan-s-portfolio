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
  layer: 0 | 1 | 2;
  sizePx: number;
  alpha: number;
  vx: number;
  vy: number;
  phase: number;
}

/**
 * Generates a razor-sharp 24x24 optical white-silver point sprite once offscreen
 * so every background particle renders with crisp pinpoint peak + clean anti-aliased edge.
 */
function createOpticalSprite(): HTMLCanvasElement {
  const size = 24;
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const sCtx = sprite.getContext("2d");
  if (!sCtx) return sprite;

  const img = sCtx.createImageData(size, size);
  const half = size * 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5 - half) / half;
      const dy = (y + 0.5 - half) / half;
      const r = Math.hypot(dx, dy);
      if (r >= 1) continue;

      const core = Math.exp(-r * r * 9.5);
      const corona = Math.exp(-r * r * 2.4) * 0.24;
      const edge = r <= 0.65 ? 1 : 1 - (r - 0.65) / 0.35;
      const intensity = Math.min(1, (core + corona) * Math.max(0, edge));
      const idx = (y * size + x) * 4;
      img.data[idx] = 255;
      img.data[idx + 1] = 255;
      img.data[idx + 2] = 255;
      img.data[idx + 3] = Math.round(intensity * 255);
    }
  }
  sCtx.putImageData(img, 0, 0);
  return sprite;
}

/**
 * High-definition, multi-layered monochrome particle atmosphere behind the Hero.
 * Complements the denser particle portrait without competing with Hero typography.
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

    const sprite = createOpticalSprite();
    const isNarrow = window.innerWidth < 900;
    const count = isNarrow ? 120 : 230;
    const rand = createPrng(9041);

    const motes: AmbientMote[] = [];
    for (let i = 0; i < count; i++) {
      const roll = rand();
      const layer: 0 | 1 | 2 = roll < 0.48 ? 0 : roll < 0.84 ? 1 : 2;
      const depth =
        layer === 0
          ? 0.22 + rand() * 0.28
          : layer === 1
            ? 0.52 + rand() * 0.28
            : 0.82 + rand() * 0.18;

      const nx = rand();
      const ny = rand();

      // Keep left text reading band calmer (~38% attenuation) while framing hero & right stage richly
      const inLeftReadingZone = isNarrow
        ? ny > 0.42 && ny < 0.84
        : nx < 0.48 && ny > 0.22 && ny < 0.80;
      const textSafeFactor = inLeftReadingZone ? 0.36 : 1.0;

      const baseAlpha =
        layer === 0
          ? 0.16 + rand() * 0.14
          : layer === 1
            ? 0.32 + rand() * 0.24
            : 0.58 + rand() * 0.30;

      const sizePx =
        layer === 0
          ? 2.2 + rand() * 1.1
          : layer === 1
            ? 3.4 + rand() * 1.6
            : 4.8 + rand() * 2.2;

      motes.push({
        nx,
        ny,
        depth,
        layer,
        sizePx,
        alpha: baseAlpha * textSafeFactor,
        vx: (rand() - 0.5) * 0.0042 * depth,
        vy: (-0.0016 - rand() * 0.0032) * depth,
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
    let frameParity = 0;

    const render = (now: number) => {
      if (disposed) return;
      frameParity = (frameParity + 1) & 1;
      // When scrolled past Hero, halve redraw cadence so lower 3D stages retain full GPU budget
      if (window.scrollY > window.innerHeight * 0.85 && frameParity === 1 && now - mountNow > 1800) {
        rafId = requestAnimationFrame(render);
        return;
      }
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

      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3.2);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3.2);

      ctx.globalAlpha = 1;
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, targetW, targetH);

      const fieldReveal = reducedMotion
        ? 1
        : Math.min(1, Math.max(0.2, elapsedSec / 1.15));

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        if (!reducedMotion) {
          m.nx = (m.nx + m.vx * dt + 1) % 1;
          m.ny = (m.ny + m.vy * dt + 1) % 1;
        }
        const parX = pointer.x * 18 * dpr * m.depth;
        const parY = pointer.y * 12 * dpr * m.depth;
        const px = m.nx * targetW + parX;
        const py = m.ny * targetH + parY;

        const twinkle = reducedMotion
          ? 1
          : 0.88 + 0.12 * Math.sin(elapsedSec * 0.85 + m.phase);
        const alpha = m.alpha * twinkle * fieldReveal;
        if (alpha < 0.025) continue;

        const drawSize = m.sizePx * dpr;
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.drawImage(
          sprite,
          px - drawSize * 0.5,
          py - drawSize * 0.5,
          drawSize,
          drawSize
        );
      }

      // Bridge spark coming continuously from final Next Spark particle into the portrait atmosphere
      if (fromSparkCompletion) {
        const travel = reducedMotion ? 1 : Math.min(1, elapsedSec / 1.55);
        const ease = 1 - Math.pow(1 - travel, 3);
        const startX = targetW * 0.5;
        const startY = targetH * 0.48;
        const restX = targetW * (isNarrow ? 0.5 : 0.72);
        const restY = targetH * (isNarrow ? 0.25 : 0.42);
        const bx = startX + (restX - startX) * ease + pointer.x * 20 * dpr;
        const by = startY + (restY - startY) * ease + pointer.y * 14 * dpr;
        const settleAlpha = Math.max(0.42, 0.96 - 0.50 * ease);
        const bSize = (7.2 - 2.4 * ease) * dpr;
        ctx.globalAlpha = settleAlpha;
        ctx.drawImage(
          sprite,
          bx - bSize * 0.5,
          by - bSize * 0.5,
          bSize,
          bSize
        );
      }

      ctx.globalAlpha = 1;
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
