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
  onIntroComplete: () => void;
  onTimelineUiTick: (seconds: number) => void;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function fract(x: number): number {
  return x - Math.floor(x);
}

/**
 * Graceful Canvas2D fallback supporting the complete 13-phase narrative timeline
 * and synchronized typing UI ticks.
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
  onIntroComplete,
  onTimelineUiTick,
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
    let lastUiTick = -1;
    const playing = initialSeekSec === null;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      if (scrollActiveRef.current && timelineSharedRef.current >= INTRO_COMPLETION_SEC) {
        const desired = scrollProgressToTimelineTime(targetProgressRef.current);
        timelineSharedRef.current = reducedMotion
          ? desired
          : timelineSharedRef.current + (desired - timelineSharedRef.current) * 0.16;
        timelineSharedRef.current = Math.max(SCROLL_START_SEC, timelineSharedRef.current);
      } else if (playing) {
        const rate = reducedMotion ? 1.8 : 1.0;
        const nextT = timelineSharedRef.current + dt * rate;
        timelineSharedRef.current = bundle
          ? Math.min(TIMELINE_TOTAL_DURATION, nextT)
          : Math.min(7.5, nextT);
      }

      const t = timelineSharedRef.current;
      if (bundle && t >= INTRO_COMPLETION_SEC && !doneNotified) {
        doneNotified = true;
        onIntroComplete();
      }

      if (Math.abs(t - lastUiTick) >= 0.03) {
        lastUiTick = t;
        onTimelineUiTick(t);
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
        const blackoutMask =
          (1 - smoothstep(7.8, 8.6, t)) + smoothstep(14.1, 14.7, t);
        const skipOpacity = doneNotified
          ? 0
          : smoothstep(0.6, 1.3, t) *
            (1 - smoothstep(20.1, 20.8, t)) *
            Math.min(1, blackoutMask);
        const cueOpacity =
          smoothstep(29.3, 29.8, t) * (1 - smoothstep(30.6, 31.4, t));
        introOverlayRef.current.style.setProperty("--skip-opacity", skipOpacity.toFixed(3));
        introOverlayRef.current.style.setProperty("--scroll-cue-opacity", cueOpacity.toFixed(3));
      }

      const aspect = width / Math.max(1, height);
      const portrait = bundle?.portrait;
      const mind = bundle?.mind;
      const exploration = bundle?.exploration;
      const connection = bundle?.connection;
      const filaments = bundle?.filaments;
      const connFilaments = bundle?.connectionFilaments;

      const pWorldW = portrait?.worldWidth ?? 3.2;
      const pWorldH = portrait?.worldHeight ?? 1.8;
      const mWorldW = mind?.worldWidth ?? 1.72;
      const mWorldH = mind?.worldHeight ?? 2.04;
      const eWorldW = exploration?.worldWidth ?? 5.4;
      const eWorldH = exploration?.worldHeight ?? 3.2;
      const cWorldW = connection?.worldWidth ?? 3.6;
      const cWorldH = connection?.worldHeight ?? 2.2;

      const portraitScale =
        aspect < 1
          ? (targetW * 1.18) / pWorldW
          : Math.min((targetW * 0.78) / pWorldW, (targetH * 0.82) / pWorldH);
      const mindScale =
        aspect < 1
          ? Math.min((targetW * 0.82) / mWorldW, (targetH * 0.62) / mWorldH)
          : Math.min((targetW * 0.72) / mWorldW, (targetH * 0.76) / mWorldH);
      const exploreScale =
        aspect < 1
          ? Math.min((targetW * 0.92) / 3.2, (targetH * 0.65) / eWorldH)
          : Math.min((targetW * 0.88) / eWorldW, (targetH * 0.84) / eWorldH);
      const connectScale =
        aspect < 1
          ? Math.min((targetW * 0.92) / 3.1, (targetH * 0.65) / cWorldH)
          : Math.min((targetW * 0.88) / cWorldW, (targetH * 0.84) / cWorldH);

      const mindT = bundle ? smoothstep(36.2, 39.8, t) : 0;
      const exploreCamT = bundle && exploration ? smoothstep(48.2, 55.2, t) : 0;
      const connectCamT = bundle && connection ? smoothstep(74.2, 85.0, t) : 0;
      const mindOrPortraitScale = portraitScale + (mindScale - portraitScale) * mindT;
      const preConnectScale =
        mindOrPortraitScale + (exploreScale - mindOrPortraitScale) * exploreCamT;
      const scale = preConnectScale + (connectScale - preConnectScale) * connectCamT;
      const cx = targetW * (0.5 + (aspect >= 1 ? 0.03 * mindT : 0));
      const cy =
        targetH *
        (0.5 - (aspect < 1 ? 0.07 * mindT + 0.06 * exploreCamT : 0.01 * mindT));

      if (filaments && t > 33.6 && t < 56.5) {
        const filReveal = smoothstep(33.6, 39.4, t);
        const filFade = 1 - smoothstep(49.5, 55.8, t);
        const filExpand = smoothstep(48.2, 54.0, t);
        ctx.lineWidth = Math.max(0.75, 0.85 * dpr);
        const fStep = Math.max(1, Math.floor(filaments.segmentCount / 1800));
        for (let s = 0; s < filaments.segmentCount; s += fStep) {
          const m0 = s * 8;
          const lum = filaments.meta[m0];
          const coreW = filaments.meta[m0 + 1];
          const alpha = lum * (0.24 + 0.18 * coreW) * filReveal * filFade;
          if (alpha < 0.02) continue;

          const v0 = s * 6;
          const stretch = 1 + filExpand * (1.2 + 0.8 * (1 - coreW));
          const x0 = cx + filaments.positions[v0] * stretch * scale;
          const y0 = cy - filaments.positions[v0 + 1] * stretch * scale;
          const x1 = cx + filaments.positions[v0 + 3] * stretch * scale;
          const y1 = cy - filaments.positions[v0 + 4] * stretch * scale;
          const v = Math.round(255 * alpha);
          ctx.strokeStyle = `rgb(${v},${v},${v})`;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
      }

      if (connFilaments && t >= 74.2) {
        ctx.lineWidth = Math.max(0.75, 0.85 * dpr);
        const cStep = Math.max(1, Math.floor(connFilaments.segmentCount / 1600));
        for (let s = 0; s < connFilaments.segmentCount; s += cStep) {
          const m0 = s * 8;
          const lum = connFilaments.meta[m0];
          const revOrder = connFilaments.meta[m0 + 1];
          const flowU = connFilaments.meta[m0 + 2];
          const grow = smoothstep(74.6 + revOrder * 13.4, 77.2 + revOrder * 13.4, t);
          if (grow <= 0.02 || flowU > grow) continue;
          const alpha = lum * (0.24 + 0.18 * revOrder) * grow;
          const v0 = s * 6;
          const x0 = cx + connFilaments.positions[v0] * scale;
          const y0 = cy - connFilaments.positions[v0 + 1] * scale;
          const x1 = cx + connFilaments.positions[v0 + 3] * scale;
          const y1 = cy - connFilaments.positions[v0 + 4] * scale;
          const v = Math.round(255 * alpha);
          ctx.strokeStyle = `rgb(${v},${v},${v})`;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
      }

      if (t < 9.1 || t >= 14.0) {
        const step = Math.max(1, Math.floor(voidFormation.count / 14000));
        const tSec = now / 1000;
        const postBlackout = t >= 14.0;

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
            const voidVis = 1 - smoothstep(7.85 + seed * 0.45, 9.05, t);
            if (voidVis <= 0.01) continue;
            const drift = reducedMotion ? 0 : Math.sin(tSec * 0.25 + seed * 30) * 0.12;
            px = voidFormation.positions[p3] + drift;
            py = voidFormation.positions[p3 + 1] + drift * 0.7;
            pz = voidFormation.positions[p3 + 2];
            lum = voidFormation.meta[p4] * voidVis;
            size = voidFormation.meta[p4 + 1];
          } else if (portrait && mind) {
            const hierarchy = portrait.meta[p4 + 3];
            const eStart = 14.1 + hierarchy * 1.45 + (seed - 0.5) * 0.42;
            const eEnd = 16.9 + hierarchy * 3.55 + (seed - 0.5) * 0.35;
            const entryT = smoothstep(eStart, eEnd, t);
            const entryVis = smoothstep(eStart - 0.05, eStart + 0.25, t);
            if (entryVis <= 0.01) continue;

            const zone = Math.floor(fract(seed * 13.71) * 8);
            const along = fract(seed * 37.39) * 2 - 1;
            const ex =
              zone < 2
                ? along * 2.65
                : zone === 2
                  ? -3.2
                  : zone === 3
                    ? 3.2
                    : (zone < 6 ? -1 : 1) * 3.0;
            const ey =
              zone === 0
                ? 2.2
                : zone === 1
                  ? -2.2
                  : zone < 4
                    ? along * 1.85
                    : (zone % 2 === 0 ? -1 : 1) * 2.1;

            const baseX = ex + (portrait.positions[p3] - ex) * entryT;
            const baseY = ey + (portrait.positions[p3 + 1] - ey) * entryT;
            const baseZ = portrait.positions[p3 + 2] * entryT;

            const shardDelay = portrait.shardMeta ? portrait.shardMeta[p4 + 2] : 0.3;
            const shardPivotX = portrait.shardPivots ? portrait.shardPivots[p3] : 0;
            const shardPivotY = portrait.shardPivots ? portrait.shardPivots[p3 + 1] : 0;
            const fracT = smoothstep(29.8 + shardDelay * 1.1, 32.95, t);
            const sepLen = Math.hypot(shardPivotX, shardPivotY) + 0.001;
            const fx = baseX + (shardPivotX / sepLen) * 0.55 * fracT;
            const fy = baseY + (shardPivotY / sepLen) * 0.55 * fracT;

            const pMindT = smoothstep(
              36.3 - mind.meta[p4 + 2] * 0.9,
              39.8 - mind.meta[p4 + 2] * 1.2,
              t
            );
            const threadBell = Math.sin(smoothstep(32.9, 39.8, t) * Math.PI);
            const mx =
              fx +
              (mind.positions[p3] - fx) * pMindT +
              Math.sin(seed * 20 + pMindT * 4) * 0.32 * threadBell;
            const my =
              fy +
              (mind.positions[p3 + 1] - fy) * pMindT +
              Math.cos(seed * 16 + pMindT * 3) * 0.24 * threadBell;
            const mz = baseZ + (mind.positions[p3 + 2] - baseZ) * pMindT;

            if (exploration && t >= 48.15) {
              const coreW = mind.meta[p4 + 2];
              const clusterId = exploration.meta[p4 + 2];
              const layerD = exploration.meta[p4 + 3];
              const expT = smoothstep(48.2 + coreW * 1.3, 53.8, t);
              const clStart =
                clusterId < 0.1
                  ? 57.6 + seed * 1.6
                  : 58.8 + ((clusterId - 0.25) / 0.75) * 4.3 + seed * 0.6;
              const clT = smoothstep(clStart, clStart + 3.6, t);
              const streamAngle = seed * 12.566 + layerD * 6.283;
              const ux =
                mx +
                (Math.cos(streamAngle) * (1.85 + layerD) - mx) * expT;
              const uy =
                my +
                (Math.sin(streamAngle * 0.85) * 1.1 - my) * expT;
              const uz = mz + ((layerD - 0.5) * 3.4 - mz) * expT;
              px = ux + (exploration.positions[p3] - ux) * clT;
              py = uy + (exploration.positions[p3 + 1] - uy) * clT;
              pz = uz + (exploration.positions[p3 + 2] - uz) * clT;
              const uLum = 0.28 + 0.38 * layerD;
              lum = mind.meta[p4] + (uLum + (exploration.meta[p4] - uLum) * clT - mind.meta[p4]) * expT;
              size = mind.meta[p4 + 1] + (exploration.meta[p4 + 1] - mind.meta[p4 + 1]) * expT;

              if (connection && t >= 73.95) {
                const rev = connection.meta[p4 + 2];
                const cStart = 74.2 + rev * 12.6;
                const connT = smoothstep(cStart, cStart + 3.6, t);
                px = px + (connection.positions[p3] - px) * connT;
                py = py + (connection.positions[p3 + 1] - py) * connT;
                pz = pz + (connection.positions[p3 + 2] - pz) * connT;
                lum = lum + (connection.meta[p4] - lum) * connT;
                size = size + (connection.meta[p4 + 1] - size) * connT;
              }
            } else {
              px = mx;
              py = my;
              pz = mz;
              lum =
                portrait.meta[p4] * entryVis +
                (mind.meta[p4] - portrait.meta[p4]) * pMindT;
              size =
                portrait.meta[p4 + 1] +
                (mind.meta[p4 + 1] - portrait.meta[p4 + 1]) * pMindT;
            }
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

      const cue = dialogueCueAtTime(t);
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
    onIntroComplete,
    onTimelineUiTick,
    reducedMotion,
    scrollActiveRef,
    targetProgressRef,
    timelineSharedRef,
    voidFormation,
  ]);

  return <canvas ref={canvasRef} aria-hidden="true" className="stage-canvas" />;
}
