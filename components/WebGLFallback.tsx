"use client";

import { useEffect, useRef } from "react";
import {
  dialogueCueAtTime,
  INTRO_COMPLETION_SEC,
  phaseAtTimelineTime,
  SCROLL_START_SEC,
  scrollProgressToTimelineTime,
  TIMELINE_TOTAL_DURATION,
  timelineTimeToScrollProgress,
} from "../lib/cinematicTimeline";
import type {
  DialogueCue,
  ParticleFormation,
  SceneFormationsBundle,
} from "../lib/formationTypes";

export interface WebGLFallbackProps {
  voidFormation: ParticleFormation;
  bundle: SceneFormationsBundle | null;
  reducedMotion: boolean;
  introCompleted: boolean;
  timelineSharedRef: React.RefObject<number>;
  scrollActiveRef: React.RefObject<boolean>;
  targetProgressRef: React.RefObject<number>;
  initialSeekSec: number | null;
  introOverlayRef: React.RefObject<HTMLDivElement | null>;
  typographyRef: React.RefObject<HTMLDivElement | null>;
  onIntroComplete: () => void;
  onActiveCueChange: (cue: DialogueCue | null) => void;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function fract(x: number): number {
  return x - Math.floor(x);
}

/**
 * Graceful Canvas2D fallback supporting the complete 13-phase narrative timeline:
 * Void -> Disappearance -> Blackout -> Identity Reveal -> Edge Entry -> Portrait ->
 * Sculptural Fracture -> Neural Thread Unravel -> The Mind.
 */
export function WebGLFallback({
  voidFormation,
  bundle,
  reducedMotion,
  introCompleted,
  timelineSharedRef,
  scrollActiveRef,
  targetProgressRef,
  initialSeekSec,
  introOverlayRef,
  typographyRef,
  onIntroComplete,
  onActiveCueChange,
}: WebGLFallbackProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let rafId = 0;
    let lastNow = performance.now();
    let doneNotified = introCompleted;
    let lastCueId: string | null = null;
    const playing = initialSeekSec === null;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      if (scrollActiveRef.current && timelineSharedRef.current >= SCROLL_START_SEC - 0.5) {
        const desired = scrollProgressToTimelineTime(targetProgressRef.current);
        timelineSharedRef.current = reducedMotion
          ? desired
          : timelineSharedRef.current + (desired - timelineSharedRef.current) * 0.16;
      } else if (playing) {
        const rate = reducedMotion ? 1.8 : 1.0;
        const nextT = timelineSharedRef.current + dt * rate;
        timelineSharedRef.current = bundle
          ? Math.min(TIMELINE_TOTAL_DURATION, nextT)
          : Math.min(7.3, nextT);
      }

      const t = timelineSharedRef.current;
      if (bundle && t >= INTRO_COMPLETION_SEC && !doneNotified) {
        doneNotified = true;
        onIntroComplete();
      }

      const cue = dialogueCueAtTime(t);
      if ((cue?.id ?? null) !== lastCueId) {
        lastCueId = cue?.id ?? null;
        onActiveCueChange(cue);
      }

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

      if (introOverlayRef.current) {
        const dialogueOpacity =
          smoothstep(10.2, 11.0, t) * (1 - smoothstep(12.8, 13.7, t));
        const blackoutMask =
          (1 - smoothstep(7.4, 8.2, t)) + smoothstep(13.8, 14.4, t);
        const skipOpacity = doneNotified
          ? 0
          : smoothstep(0.6, 1.3, t) *
            (1 - smoothstep(19.8, 20.4, t)) *
            Math.min(1, blackoutMask);
        const cueOpacity =
          smoothstep(21.2, 22.2, t) * (1 - smoothstep(28.0, 29.0, t));
        introOverlayRef.current.style.setProperty(
          "--intro-text-opacity",
          dialogueOpacity.toFixed(3)
        );
        introOverlayRef.current.style.setProperty("--skip-opacity", skipOpacity.toFixed(3));
        introOverlayRef.current.style.setProperty("--scroll-cue-opacity", cueOpacity.toFixed(3));
      }

      if (typographyRef.current) {
        const mindReveal = smoothstep(38.0, 39.2, t);
        typographyRef.current.style.setProperty("--mind-reveal", mindReveal.toFixed(3));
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

      const mindT = bundle ? smoothstep(34.8, 38.4, t) : 0;
      const scale = portraitScale + (mindScale - portraitScale) * mindT;
      const cx = targetW * (0.5 + (aspect >= 1 ? 0.03 * mindT : 0));
      const cy = targetH * (0.5 - (aspect < 1 ? 0.07 * mindT : 0.01 * mindT));

      if (filaments && t > 33.4) {
        const filReveal = smoothstep(33.4, 38.4, t);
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

      // Skip particle loop completely during strict blackout & identity reveal (9.0s..13.8s)
      if (t < 9.0 || t >= 13.75) {
        const step = Math.max(1, Math.floor(voidFormation.count / 14000));
        const tSec = now / 1000;
        const postBlackout = t >= 13.75;

        for (let i = 0; i < voidFormation.count; i += step) {
          const p3 = i * 3;
          const p4 = i * 4;
          const seed = voidFormation.meta[p4 + 3];

          let px = 0;
          let py = 0;
          let pz = 0;
          let lum = 0;
          let size = 1;

          if (!postBlackout) {
            const voidVis = 1 - smoothstep(7.6 + seed * 0.48, 8.95, t);
            if (voidVis <= 0.01) continue;
            const drift = reducedMotion ? 0 : Math.sin(tSec * 0.25 + seed * 30) * 0.12;
            px = voidFormation.positions[p3] + drift;
            py = voidFormation.positions[p3 + 1] + drift * 0.7;
            pz = voidFormation.positions[p3 + 2];
            lum = voidFormation.meta[p4] * voidVis;
            size = voidFormation.meta[p4 + 1];
          } else if (portrait && mind) {
            const hierarchy = portrait.meta[p4 + 3];
            const eStart = 13.8 + hierarchy * 2.0 + (seed - 0.5) * 0.45;
            const eEnd = 16.6 + hierarchy * 3.5 + (seed - 0.5) * 0.35;
            const entryT = smoothstep(eStart, eEnd, t);
            const entryVis = smoothstep(eStart - 0.05, eStart + 0.32, t);
            if (entryVis <= 0.01) continue;

            const zone = Math.floor(fract(seed * 13.71) * 8);
            const along = fract(seed * 37.39) * 2 - 1;
            const ex =
              zone < 2
                ? along * 4.2
                : zone === 2
                  ? -4.5
                  : zone === 3
                    ? 4.5
                    : (zone < 6 ? -1 : 1) * 4.2;
            const ey =
              zone === 0
                ? 3.0
                : zone === 1
                  ? -3.0
                  : zone < 4
                    ? along * 2.6
                    : (zone % 2 === 0 ? -1 : 1) * 2.8;

            const baseX = ex + (portrait.positions[p3] - ex) * entryT;
            const baseY = ey + (portrait.positions[p3 + 1] - ey) * entryT;
            const baseZ = portrait.positions[p3 + 2] * entryT;

            const shardDelay = portrait.shardMeta ? portrait.shardMeta[p4 + 2] : 0.3;
            const shardPivotX = portrait.shardPivots ? portrait.shardPivots[p3] : 0;
            const shardPivotY = portrait.shardPivots ? portrait.shardPivots[p3 + 1] : 0;
            const fracT = smoothstep(28.4 + shardDelay * 1.1, 31.55, t);
            const sepLen = Math.hypot(shardPivotX, shardPivotY) + 0.001;
            const fx = baseX + (shardPivotX / sepLen) * 0.55 * fracT;
            const fy = baseY + (shardPivotY / sepLen) * 0.55 * fracT;

            const pMindT = smoothstep(
              34.9 - (mind.meta[p4 + 2] * 0.9),
              38.4 - (mind.meta[p4 + 2] * 1.2),
              t
            );
            const threadBell = Math.sin(smoothstep(31.5, 38.4, t) * Math.PI);
            px = fx + (mind.positions[p3] - fx) * pMindT + Math.sin(seed * 20 + pMindT * 4) * 0.32 * threadBell;
            py = fy + (mind.positions[p3 + 1] - fy) * pMindT + Math.cos(seed * 16 + pMindT * 3) * 0.24 * threadBell;
            pz = baseZ + (mind.positions[p3 + 2] - baseZ) * pMindT;

            lum = (portrait.meta[p4] * entryVis) + (mind.meta[p4] - portrait.meta[p4]) * pMindT;
            size = portrait.meta[p4 + 1] + (mind.meta[p4 + 1] - portrait.meta[p4 + 1]) * pMindT;
          }

          const depthScale = Math.max(0.35, 1 + pz * 0.14);
          const sx = cx + px * scale * depthScale;
          const sy = cy - py * scale * depthScale;
          const v = Math.round(255 * Math.min(1, lum));
          if (v < 6) continue;

          const r = Math.max(0.85, size * 0.9 * dpr * depthScale);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(sx - r * 0.5, sy - r * 0.5, r, r);
        }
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
        timelineSec: Number(t.toFixed(2)),
        phase: phaseAtTimelineTime(t),
        activeCueId: cue?.id ?? null,
        introCompleted: doneNotified,
        scrollProgress: Number(timelineTimeToScrollProgress(t).toFixed(3)),
        reducedMotion,
      };

      if (playing && t < TIMELINE_TOTAL_DURATION) {
        rafId = requestAnimationFrame(renderFrame);
      } else if (scrollActiveRef.current) {
        const desired = scrollProgressToTimelineTime(targetProgressRef.current);
        if (Math.abs(desired - timelineSharedRef.current) > 0.02) {
          rafId = requestAnimationFrame(renderFrame);
        }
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
    initialSeekSec,
    introCompleted,
    introOverlayRef,
    onActiveCueChange,
    onIntroComplete,
    reducedMotion,
    scrollActiveRef,
    targetProgressRef,
    timelineSharedRef,
    typographyRef,
    voidFormation,
  ]);

  return <canvas ref={canvasRef} aria-hidden="true" className="stage-canvas" />;
}
