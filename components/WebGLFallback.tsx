"use client";

import { memo, useEffect, useRef } from "react";
import type { CinematicController } from "../lib/cinematicController";
import {
  dialogueCueAtTime,
  phaseAtTimelineTime,
  phaseProgressAtTime,
  TIMELINE_MARKERS,
  TIMELINE_TOTAL_DURATION,
} from "../lib/cinematicTimeline";
import type {
  ParticleFormation,
  SceneFormationsBundle,
} from "../lib/formationTypes";

export interface WebGLFallbackProps {
  voidFormation: ParticleFormation;
  bundle: SceneFormationsBundle | null;
  reducedMotion: boolean;
  controller: CinematicController;
  introOverlayRef: React.RefObject<HTMLDivElement | null>;
  onRendererReady?: () => void;
  onCanvas2DFailure?: () => void;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function fract(x: number): number {
  return x - Math.floor(x);
}

/**
 * Graceful Canvas2D fallback driven by the same single CinematicController,
 * with zero scroll interference.
 */
export const WebGLFallback = memo(function WebGLFallback({
  voidFormation,
  bundle,
  reducedMotion,
  controller,
  introOverlayRef,
  onRendererReady,
  onCanvas2DFailure,
}: WebGLFallbackProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      onCanvas2DFailure?.();
      return;
    }
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) {
      onCanvas2DFailure?.();
      return;
    }

    let rafId = 0;
    let lastNow = performance.now();
    let notifiedReady = false;

    const syncChromeVars = (t: number, introDone: boolean) => {
      if (!introOverlayRef.current) return;
      const blackoutMask =
        (1 - smoothstep(TIMELINE_MARKERS.voidFadeStart, TIMELINE_MARKERS.voidFadeEnd, t)) +
        smoothstep(TIMELINE_MARKERS.blackoutControlsEnd, TIMELINE_MARKERS.blackoutControlsEnd + 0.55, t);
      const skipOpacity = introDone
        ? 0
        : (0.68 + 0.32 * smoothstep(0.4, 1.1, t)) * Math.min(1, blackoutMask);
      introOverlayRef.current.style.setProperty("--skip-opacity", skipOpacity.toFixed(3));
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const t = controller.stepFrame(dt);
      const animSec = controller.getAnimTimeSec();
      const snap = controller.getSnapshot();
      syncChromeVars(t, snap.introCompleted);

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, rect.width || window.innerWidth);
      const height = Math.max(1, rect.height || window.innerHeight);
      const targetW = Math.max(1, Math.round(width * dpr));
      const targetH = Math.max(1, Math.round(height * dpr));

      if (!notifiedReady) {
        notifiedReady = true;
        onRendererReady?.();
      }

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, targetW, targetH);

      const aspect = width / Math.max(1, height);
      const portrait = bundle?.portrait;
      const mind = bundle?.mind;
      const exploration = bundle?.exploration;
      const connection = bundle?.connection;
      const creation = bundle?.creation;
      const filaments = bundle?.filaments;
      const connFilaments = bundle?.connectionFilaments;
      const createFilaments = bundle?.creationFilaments;

      const pWorldW = portrait?.worldWidth ?? 3.2;
      const pWorldH = portrait?.worldHeight ?? 1.8;
      const mWorldW = mind?.worldWidth ?? 1.72;
      const mWorldH = mind?.worldHeight ?? 2.04;
      const eWorldW = exploration?.worldWidth ?? 5.4;
      const eWorldH = exploration?.worldHeight ?? 3.2;
      const cWorldW = connection?.worldWidth ?? 3.6;
      const cWorldH = connection?.worldHeight ?? 2.2;
      const crWorldW = creation?.worldWidth ?? 3.4;
      const crWorldH = creation?.worldHeight ?? 2.2;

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
          ? Math.min((targetW * 0.92) / 3.55, (targetH * 0.65) / eWorldH)
          : Math.min((targetW * 0.88) / eWorldW, (targetH * 0.84) / eWorldH);
      const connectScale =
        aspect < 1
          ? Math.min((targetW * 0.92) / 3.45, (targetH * 0.65) / cWorldH)
          : Math.min((targetW * 0.88) / cWorldW, (targetH * 0.84) / cWorldH);
      const createScale =
        aspect < 1
          ? Math.min((targetW * 0.92) / 3.25, (targetH * 0.65) / crWorldH)
          : Math.min((targetW * 0.88) / crWorldW, (targetH * 0.84) / crWorldH);

      const M = TIMELINE_MARKERS;
      const mindT = bundle ? smoothstep(M.mindFormStart, M.mindHoldStart, t) : 0;
      const exploreCamT = bundle && exploration ? smoothstep(M.neuralExpansionStart, M.explorationDiscoveryStart, t) : 0;
      const connectCamT = bundle && connection ? smoothstep(M.connectionRealizationStart + 0.2, M.connectionPurposeStart + 2.2, t) : 0;
      const createCamT = bundle && creation ? smoothstep(M.creationExperimentsStart + 0.2, M.creationLearnIterateStart + 3.2, t) : 0;
      const sparkFocusCamT = bundle && creation ? smoothstep(M.sparkTomorrowStart + 2.6, M.sparkIdentityStart + 0.8, t) : 0;
      const mindOrPortraitScale = portraitScale + (mindScale - portraitScale) * mindT;
      const preConnectScale =
        mindOrPortraitScale + (exploreScale - mindOrPortraitScale) * exploreCamT;
      const preCreateScale =
        preConnectScale + (connectScale - preConnectScale) * connectCamT;
      const preSparkScale = preCreateScale + (createScale - preCreateScale) * createCamT;
      const scale = preSparkScale + (portraitScale - preSparkScale) * sparkFocusCamT;
      const cx = targetW * (0.5 + (aspect >= 1 ? 0.03 * mindT * (1 - sparkFocusCamT) : 0));
      const cy =
        targetH *
        (0.5 - (aspect < 1 ? (0.07 * mindT + 0.06 * exploreCamT) * (1 - sparkFocusCamT) : 0.01 * mindT * (1 - sparkFocusCamT)));

      if (filaments && t > M.fragmentUnravelStart + 0.3 && t < M.infiniteExplorationStart + 4.0) {
        const filReveal = smoothstep(M.fragmentUnravelStart + 0.3, M.mindHoldStart - 0.1, t);
        const filFade = 1 - smoothstep(M.neuralExpansionStart + 1.2, M.infiniteExplorationStart + 3.2, t);
        const filExpand = smoothstep(M.neuralExpansionStart, M.infiniteExplorationStart + 0.7, t);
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

      if (connFilaments && t >= M.connectionRealizationStart + 0.2 && t < M.creationLearnIterateStart + 2.0) {
        const fadeToCreate = 1 - smoothstep(M.creationExperimentsStart + 0.7, M.creationLearnIterateStart + 1.4, t);
        ctx.lineWidth = Math.max(0.75, 0.85 * dpr);
        const cStep = Math.max(1, Math.floor(connFilaments.segmentCount / 1600));
        for (let s = 0; s < connFilaments.segmentCount; s += cStep) {
          const m0 = s * 8;
          const lum = connFilaments.meta[m0];
          const revOrder = connFilaments.meta[m0 + 1];
          const flowU = connFilaments.meta[m0 + 2];
          const grow = smoothstep(M.connectionRealizationStart + 0.35 + revOrder * 7.5, M.connectionRealizationStart + 2.3 + revOrder * 7.5, t);
          if (grow <= 0.02 || flowU > grow) continue;
          const alpha = lum * (0.32 + 0.14 * revOrder) * grow * fadeToCreate;
          if (alpha < 0.015) continue;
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

      if (createFilaments && t >= M.creationExperimentsStart + 0.2 && t < M.sparkCuriosityStart + 2.5) {
        const sparkFade = 1 - smoothstep(M.sparkLearningStart + 1.5, M.sparkCuriosityStart + 1.8, t);
        ctx.lineWidth = Math.max(0.75, 0.85 * dpr);
        const crStep = Math.max(1, Math.floor(createFilaments.segmentCount / 1600));
        for (let s = 0; s < createFilaments.segmentCount; s += crStep) {
          const m0 = s * 8;
          const lum = createFilaments.meta[m0];
          const buildOrder = createFilaments.meta[m0 + 1];
          const reveal =
            smoothstep(M.creationExperimentsStart + 0.3 + buildOrder * 5.7, M.creationExperimentsStart + 2.6 + buildOrder * 5.7, t) * sparkFade;
          if (reveal <= 0.02) continue;
          const alpha = lum * 0.24 * reveal;
          const v0 = s * 6;
          const x0 = cx + createFilaments.positions[v0] * scale;
          const y0 = cy - createFilaments.positions[v0 + 1] * scale;
          const x1 = cx + createFilaments.positions[v0 + 3] * scale;
          const y1 = cy - createFilaments.positions[v0 + 4] * scale;
          const v = Math.round(255 * alpha);
          ctx.strokeStyle = `rgb(${v},${v},${v})`;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
      }

      if (t < M.blackoutStart || t >= M.identityFadeEnd - 0.08) {
        const step = Math.max(1, Math.floor(voidFormation.count / 14000));
        const postBlackout = t >= M.identityFadeEnd - 0.08;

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
            const voidVis = 1 - smoothstep(M.voidFadeStart + seed * 0.42, M.voidFadeEnd, t);
            if (voidVis <= 0.01) continue;
            const drift = reducedMotion ? 0 : Math.sin(animSec * 0.25 + seed * 30) * 0.12;
            px = voidFormation.positions[p3] + drift;
            py = voidFormation.positions[p3 + 1] + drift * 0.7;
            pz = voidFormation.positions[p3 + 2];
            lum = voidFormation.meta[p4] * voidVis;
            size = voidFormation.meta[p4 + 1];
          } else if (portrait && mind) {
            const hierarchy = portrait.meta[p4 + 3];
            const eStart = Math.max(M.edgeEntryStart + 0.05, M.edgeEntryStart + 0.1 + hierarchy * 1.45 + (seed - 0.5) * 0.42);
            const eEnd = Math.max(eStart + 1.75, M.portraitFormStart + hierarchy * 3.6 + (seed - 0.5) * 0.35);
            const entryT = smoothstep(eStart, eEnd, t);
            const entryVis = smoothstep(eStart - 0.04, eStart + 0.25, t);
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
            const fracT = smoothstep(M.portraitFractureStart + shardDelay * 0.98, M.fragmentUnravelStart - 0.05, t);
            const sepLen = Math.hypot(shardPivotX, shardPivotY) + 0.001;
            const fx = baseX + (shardPivotX / sepLen) * 0.55 * fracT;
            const fy = baseY + (shardPivotY / sepLen) * 0.55 * fracT;

            const pMindT = smoothstep(
              M.mindFormStart - mind.meta[p4 + 2] * 0.7,
              M.mindHoldStart - mind.meta[p4 + 2] * 0.9,
              t
            );
            const threadBell = Math.sin(smoothstep(M.fragmentUnravelStart - 0.1, M.mindHoldStart, t) * Math.PI);
            const mx =
              fx +
              (mind.positions[p3] - fx) * pMindT +
              Math.sin(seed * 20 + pMindT * 4) * 0.32 * threadBell;
            const my =
              fy +
              (mind.positions[p3 + 1] - fy) * pMindT +
              Math.cos(seed * 16 + pMindT * 3) * 0.24 * threadBell;
            const mz = baseZ + (mind.positions[p3 + 2] - baseZ) * pMindT;

            if (exploration && t >= M.neuralExpansionStart) {
              const coreW = mind.meta[p4 + 2];
              const clusterId = exploration.meta[p4 + 2];
              const layerD = exploration.meta[p4 + 3];
              const relStart = Math.max(M.neuralExpansionStart, M.neuralExpansionStart + 0.15 + (1 - coreW) * 1.0 + (seed - 0.5) * 0.36);
              const expT = smoothstep(relStart, M.infiniteExplorationStart + 0.7, t);
              const clStart =
                clusterId < 0.1
                  ? M.explorationDiscoveryStart - 1.1 + seed * 1.3
                  : M.explorationDiscoveryStart - 0.2 + ((clusterId - 0.25) / 0.75) * 3.4 + seed * 0.6;
              const clT = smoothstep(clStart, clStart + 3.0, t);
              const streamAngle = seed * 12.566 + layerD * 6.283;
              const ux = mx + (Math.cos(streamAngle) * (1.85 + layerD) - mx) * expT;
              const uy = my + (Math.sin(streamAngle * 0.85) * 1.1 - my) * expT;
              const uz = mz + ((layerD - 0.5) * 3.4 - mz) * expT;

              // Solar inclination transform matching WebGL Technology Solar System
              const ex = exploration.positions[p3];
              const ey = exploration.positions[p3 + 1];
              const ez = exploration.positions[p3 + 2];
              const orbSpd = clusterId < 0.18 ? 0.018 : clusterId < 0.32 ? 0.042 : 0.16 - clusterId * 0.11;
              const orbA = (reducedMotion ? 0 : animSec * 0.52 * orbSpd) * (1 - smoothstep(M.connectionRealizationStart - 0.65, M.connectionRealizationStart + 2.2, t));
              const sx = ex * Math.cos(orbA) - ez * Math.sin(orbA);
              const sz = ex * Math.sin(orbA) + ez * Math.cos(orbA);
              const txY = ey * 0.8473 - sz * 0.5312;
              const txZ = ey * 0.5312 + sz * 0.8473;
              const solX = sx * 0.9902 - txY * -0.1395 + 0.04;
              const solY = sx * -0.1395 + txY * 0.9902 + 0.03;
              const solZ = txZ;

              px = ux + (solX - ux) * clT;
              py = uy + (solY - uy) * clT;
              pz = uz + (solZ - uz) * clT;
              const uLum = 0.28 + 0.38 * layerD;
              lum =
                mind.meta[p4] +
                (uLum + (exploration.meta[p4] - uLum) * clT - mind.meta[p4]) * expT;
              size =
                mind.meta[p4 + 1] +
                (exploration.meta[p4 + 1] - mind.meta[p4 + 1]) * expT;

              if (connection && t >= M.connectionRealizationStart) {
                const rev = connection.meta[p4 + 2];
                const cStart = Math.max(M.connectionRealizationStart + 0.15, M.connectionRealizationStart + 0.4 + rev * 6.5 + (seed - 0.5) * 0.55);
                const connT = smoothstep(cStart, cStart + 2.6, t);
                px = px + (connection.positions[p3] - px) * connT;
                py = py + (connection.positions[p3 + 1] - py) * connT;
                pz = pz + (connection.positions[p3 + 2] - pz) * connT;
                lum = lum + (connection.meta[p4] - lum) * connT;
                size = size + (connection.meta[p4 + 1] - size) * connT;

                if (creation && t >= M.creationExperimentsStart) {
                  const buildOrd = creation.meta[p4 + 3];
                  const crStart = Math.max(M.creationExperimentsStart + 0.15, M.creationExperimentsStart + 0.3 + buildOrd * 5.0 + (seed - 0.5) * 0.45);
                  const createT = smoothstep(crStart, crStart + 2.5, t);
                  px = px + (creation.positions[p3] - px) * createT;
                  py = py + (creation.positions[p3 + 1] - py) * createT;
                  pz = pz + (creation.positions[p3 + 2] - pz) * createT;
                  lum = lum + (creation.meta[p4] - lum) * createT;
                  size = size + (creation.meta[p4 + 1] - size) * createT;

                  if (t >= M.sparkLearningStart) {
                    const isFinalSpark = seed < 0.0001;
                    const spRelStart = Math.max(M.sparkLearningStart + 0.1, M.sparkLearningStart + 0.45 + (1 - buildOrd) * 4.5);
                    const spRelT = smoothstep(spRelStart, spRelStart + 3.4, t);
                    const rx =
                      px * (1.48 + seed * 0.42) + (fract(seed * 17.31) - 0.5) * 1.45;
                    const ry =
                      py * (1.28 + (seed - 0.35) * 0.48) + (fract(seed * 23.79) - 0.38) * 0.95;
                    const rz = pz * 1.35 + (seed - 0.5) * 1.65;
                    const lx = px + (rx - px) * spRelT;
                    const ly = py + (ry - py) * spRelT;
                    const lz = pz + (rz - pz) * spRelT;

                    const convStart = M.sparkTomorrowStart + 1.4 + seed * 7.2;
                    const convT = smoothstep(convStart, convStart + 5.6, t);
                    px = lx + (0 - lx) * convT;
                    py = ly + (0.06 - ly) * convT;
                    pz = lz + (0 - lz) * convT;

                    const nonSparkFade = 1 - smoothstep(M.sparkJourneyStart + 2.6 + seed * 2.4, M.sparkIdentityStart + 0.8, t);
                    const holdT = smoothstep(M.sparkIdentityStart - 0.75, M.sparkIdentityStart + 1.85, t);
                    if (isFinalSpark) {
                      lum = lum + (0.94 - lum) * holdT;
                      size = size + (2.4 - size) * holdT;
                    } else {
                      lum = (lum + (0.35 - lum) * spRelT * 0.65) * nonSparkFade;
                    }

                    if (t >= M.pageFormationStart) {
                      const pageFormT = smoothstep(M.pageFormationStart + 0.9 + seed * 0.8, M.totalDuration - 0.15, t);
                      const isHeroBg = seed >= 0.86;
                      const hScale = aspect >= 1 ? 0.72 : 0.66;
                      const hShiftX = aspect >= 1 ? 0.88 : 0.0;
                      const hShiftY = aspect >= 1 ? -0.02 : 0.56;
                      const hx = isHeroBg
                        ? voidFormation.positions[p3] * 1.18
                        : portrait.positions[p3] * hScale + hShiftX;
                      const hy = isHeroBg
                        ? voidFormation.positions[p3 + 1] * 0.96
                        : portrait.positions[p3 + 1] * hScale + hShiftY;
                      const hz = isHeroBg
                        ? voidFormation.positions[p3 + 2] * 0.45
                        : portrait.positions[p3 + 2] * hScale;
                      px = px + (hx - px) * pageFormT;
                      py = py + (hy - py) * pageFormT;
                      pz = pz + (hz - pz) * pageFormT;
                      const hLum = isHeroBg ? 0.16 : portrait.meta[p4] * 0.92;
                      lum = lum + (hLum - lum) * pageFormT;
                      size = size + ((isHeroBg ? 0.56 : portrait.meta[p4 + 1] * 0.92) - size) * pageFormT;
                    }
                  }
                }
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
      const debugAllowed =
        process.env.NODE_ENV !== "production" ||
        new URLSearchParams(window.location.search).get("debug") === "1";
      if (debugAllowed) {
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
        medianFrameMs: 0,
        p95FrameMs: 0,
        p99FrameMs: 0,
        framesMeasured: 1,
        timelineSec: Number(t.toFixed(2)),
        targetTimelineSec: snap.targetTimelineSec,
        mode: snap.mode,
        phase: phaseAtTimelineTime(t),
        activeCueId: cue?.id ?? null,
        introCompleted: snap.introCompleted,
        playing: snap.playing,
        pausedManual: snap.pausedManual,
        portfolioUnlocked: snap.portfolioUnlocked,
        sceneProgress: Number(phaseProgressAtTime(t).toFixed(3)),
        totalProgress: Number((t / Math.max(0.001, TIMELINE_TOTAL_DURATION)).toFixed(3)),
        scrollLocked: !snap.portfolioUnlocked,
        reducedMotion,
      };
      }

      if (
        snap.playing ||
        (snap.pausedManual && Math.abs(snap.timelineSec - snap.targetTimelineSec) > 0.002)
      ) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const scheduleFrame = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(renderFrame);
    };

    const unsub = controller.subscribe(scheduleFrame);
    scheduleFrame();
    window.addEventListener("resize", scheduleFrame);

    return () => {
      unsub();
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", scheduleFrame);
    };
  }, [
    bundle,
    controller,
    introOverlayRef,
    onCanvas2DFailure,
    onRendererReady,
    reducedMotion,
    voidFormation,
  ]);

  return <canvas ref={canvasRef} aria-hidden="true" className="stage-canvas" />;
});
