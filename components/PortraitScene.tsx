"use client";

import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { Group } from "three";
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
  QualityTier,
  SceneFormationsBundle,
  TimelinePhaseId,
} from "../lib/formationTypes";
import { NeuralFilaments } from "./NeuralFilaments";
import { ParticleCloud } from "./ParticleCloud";

export interface PerfSnapshot {
  backend: "webgl2" | "webgl" | "canvas2d";
  tier: string;
  particleCount: number;
  filamentSegments: number;
  drawCalls: number;
  dpr: number;
  viewport: { width: number; height: number };
  fps: number;
  avgFrameMs: number;
  p95FrameMs: number;
  framesMeasured: number;
  timelineSec: number;
  phase: TimelinePhaseId;
  activeCueId: string | null;
  introCompleted: boolean;
  scrollProgress: number;
  reducedMotion: boolean;
}

export interface TimelineControllerApi {
  seek: (seconds: number) => void;
  play: () => void;
  pause: () => void;
  skipIntro: () => void;
  replay: () => void;
  getState: () => { timelineSec: number; phase: TimelinePhaseId; playing: boolean };
}

declare global {
  interface Window {
    __BTC_PERF__?: PerfSnapshot;
    __BTC_TIMELINE__?: TimelineControllerApi;
  }
}

interface PortraitSceneProps {
  voidFormation: ParticleFormation;
  bundle: SceneFormationsBundle | null;
  tier: QualityTier;
  reducedMotion: boolean;
  introCompleted: boolean;
  timelineSharedRef: React.RefObject<number>;
  scrollActiveRef: React.RefObject<boolean>;
  targetProgressRef: React.RefObject<number>;
  audioRef: React.RefObject<HTMLAudioElement | null>;
  initialSeekSec: number | null;
  introOverlayRef: React.RefObject<HTMLDivElement | null>;
  typographyRef: React.RefObject<HTMLDivElement | null>;
  onIntroComplete: () => void;
  onActiveCueChange: (cue: DialogueCue | null) => void;
  onWebGLFailure: () => void;
}

const FOV_DEG = 40;
const FOV_RAD = (FOV_DEG * Math.PI) / 180;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function computePortraitCameraDistance(aspect: number, worldHeight: number): number {
  const halfTan = Math.tan(FOV_RAD * 0.5);
  const distForHeight = (worldHeight * 1.48) / (2 * halfTan);
  const targetFitWidth = aspect < 1 ? 2.24 : 3.72;
  const distForWidth = targetFitWidth / (2 * halfTan * Math.max(0.3, aspect));
  return Math.max(distForHeight, distForWidth);
}

function computeMindCameraDistance(
  aspect: number,
  worldWidth: number,
  worldHeight: number
): number {
  const halfTan = Math.tan(FOV_RAD * 0.5);
  const heightPadding = aspect < 1 ? 1.56 : 1.38;
  const widthPadding = aspect < 1 ? 1.18 : 1.48;
  const distForHeight = (worldHeight * heightPadding) / (2 * halfTan);
  const distForWidth =
    (worldWidth * widthPadding) / (2 * halfTan * Math.max(0.3, aspect));
  return Math.max(distForHeight, distForWidth);
}

interface SimulationProps {
  voidFormation: ParticleFormation;
  bundle: SceneFormationsBundle | null;
  tier: QualityTier;
  reducedMotion: boolean;
  introCompleted: boolean;
  timelineSharedRef: React.RefObject<number>;
  scrollActiveRef: React.RefObject<boolean>;
  targetProgressRef: React.RefObject<number>;
  audioRef: React.RefObject<HTMLAudioElement | null>;
  initialSeekSec: number | null;
  introOverlayRef: React.RefObject<HTMLDivElement | null>;
  typographyRef: React.RefObject<HTMLDivElement | null>;
  onIntroComplete: () => void;
  onActiveCueChange: (cue: DialogueCue | null) => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

function CinematicSimulation({
  voidFormation,
  bundle,
  tier,
  reducedMotion,
  introCompleted,
  timelineSharedRef,
  scrollActiveRef,
  targetProgressRef,
  audioRef,
  initialSeekSec,
  introOverlayRef,
  typographyRef,
  onIntroComplete,
  onActiveCueChange,
  onContextLost,
  onContextRestored,
}: SimulationProps) {
  const { size, gl, invalidate, setDpr } = useThree();
  const groupRef = useRef<Group>(null);
  const timeRef = useRef(0);
  const timelineRef = timelineSharedRef;
  const playingRef = useRef(initialSeekSec === null);
  const completedNotifiedRef = useRef(introCompleted);
  const lastCueIdRef = useRef<string | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const frameWindowRef = useRef<number[]>([]);
  const frameCounterRef = useRef(0);
  const dprSteppedDownRef = useRef(false);

  const aspect = size.width / Math.max(1, size.height);
  const portraitWorldW = bundle?.portrait.worldWidth ?? 3.2;
  const portraitWorldH = bundle?.portrait.worldHeight ?? 1.8007;
  const mindWorldW = bundle?.mind.worldWidth ?? 1.72;
  const mindWorldH = bundle?.mind.worldHeight ?? 2.04;

  const portraitCamZ = useMemo(
    () => computePortraitCameraDistance(aspect, portraitWorldH),
    [aspect, portraitWorldH]
  );
  const mindCamZ = useMemo(
    () => computeMindCameraDistance(aspect, mindWorldW, mindWorldH),
    [aspect, mindWorldW, mindWorldH]
  );

  const pointSizeScale = useMemo(() => {
    const visibleWidthAtZero =
      2 * portraitCamZ * Math.tan(FOV_RAD * 0.5) * Math.max(0.3, aspect);
    const renderedPortraitCssWidth =
      size.width * (portraitWorldW / visibleWidthAtZero);
    const screenScale = Math.max(0.68, Math.min(1.12, renderedPortraitCssWidth / 960));
    const countCompensation = Math.max(
      0.92,
      Math.min(1.22, Math.sqrt(85000 / voidFormation.count))
    );
    return screenScale * countCompensation;
  }, [aspect, portraitCamZ, portraitWorldW, size.width, voidFormation.count]);

  useEffect(() => {
    const applyOverlays = (t: number) => {
      if (introOverlayRef.current) {
        const dialogueOpacity =
          smoothstep(10.2, 11.0, t) * (1 - smoothstep(12.8, 13.7, t));
        const blackoutMask =
          (1 - smoothstep(7.4, 8.2, t)) + smoothstep(13.8, 14.4, t);
        const skipOpacity =
          completedNotifiedRef.current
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
        introOverlayRef.current.style.setProperty(
          "--skip-opacity",
          skipOpacity.toFixed(3)
        );
        introOverlayRef.current.style.setProperty(
          "--scroll-cue-opacity",
          cueOpacity.toFixed(3)
        );
      }
      if (typographyRef.current) {
        const mindReveal = smoothstep(38.0, 39.2, t);
        typographyRef.current.style.setProperty("--mind-reveal", mindReveal.toFixed(3));
      }
    };

    window.__BTC_TIMELINE__ = {
      seek: (seconds: number) => {
        const clamped = Math.max(0, Math.min(TIMELINE_TOTAL_DURATION, seconds));
        timelineRef.current = clamped;
        playingRef.current = false;
        if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
          audioRef.current.currentTime = Math.min(clamped, audioRef.current.duration);
        }
        if (clamped >= INTRO_COMPLETION_SEC && !completedNotifiedRef.current) {
          completedNotifiedRef.current = true;
          onIntroComplete();
        }
        applyOverlays(clamped);
        invalidate();
      },
      play: () => {
        playingRef.current = true;
        audioRef.current?.play().catch(() => {});
        invalidate();
      },
      pause: () => {
        playingRef.current = false;
        audioRef.current?.pause();
        invalidate();
      },
      skipIntro: () => {
        timelineRef.current = SCROLL_START_SEC;
        scrollActiveRef.current = true;
        completedNotifiedRef.current = true;
        onIntroComplete();
        applyOverlays(SCROLL_START_SEC);
        invalidate();
      },
      replay: () => {
        timelineRef.current = 0;
        scrollActiveRef.current = false;
        completedNotifiedRef.current = false;
        playingRef.current = true;
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(() => {});
        }
        applyOverlays(0);
        invalidate();
      },
      getState: () => ({
        timelineSec: Number(timelineRef.current.toFixed(3)),
        phase: phaseAtTimelineTime(timelineRef.current),
        playing: playingRef.current,
      }),
    };

    if (initialSeekSec !== null) {
      applyOverlays(timelineRef.current);
      invalidate();
    }

    return () => {
      delete window.__BTC_TIMELINE__;
    };
  }, [
    audioRef,
    initialSeekSec,
    introOverlayRef,
    invalidate,
    onIntroComplete,
    scrollActiveRef,
    timelineRef,
    typographyRef,
  ]);

  useEffect(() => {
    const canvas = gl.domElement;
    const handleLost = (e: Event) => {
      e.preventDefault();
      onContextLost();
    };
    const handleRestored = () => {
      onContextRestored();
    };
    canvas.addEventListener("webglcontextlost", handleLost);
    canvas.addEventListener("webglcontextrestored", handleRestored);

    return () => {
      canvas.removeEventListener("webglcontextlost", handleLost);
      canvas.removeEventListener("webglcontextrestored", handleRestored);
    };
  }, [gl, onContextLost, onContextRestored]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerRef.current.x = Math.max(-1, Math.min(1, nx));
      pointerRef.current.y = Math.max(-1, Math.min(1, ny));
    };

    if (!reducedMotion) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
    }
    const onScrollInvalidate = () => {
      if (reducedMotion) invalidate();
    };
    window.addEventListener("scroll", onScrollInvalidate, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScrollInvalidate);
    };
  }, [invalidate, reducedMotion]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, Math.max(0.001, delta));
    const dtMs = delta * 1000;

    if (!reducedMotion) {
      timeRef.current += dt;
    }

    // 1. Authoritative Timeline Advancement (Audio-locked or Internal Clock or Post-Intro Scroll)
    const audioEl = audioRef.current;
    const audioPlaying = Boolean(audioEl && !audioEl.paused && !audioEl.ended);

    if (scrollActiveRef.current && timelineRef.current >= INTRO_COMPLETION_SEC) {
      const desired = scrollProgressToTimelineTime(targetProgressRef.current);
      if (reducedMotion) {
        timelineRef.current = desired;
      } else {
        timelineRef.current +=
          (desired - timelineRef.current) * Math.min(1, dt * 8.0);
        if (Math.abs(desired - timelineRef.current) < 0.004) {
          timelineRef.current = desired;
        }
      }
      timelineRef.current = Math.max(SCROLL_START_SEC, timelineRef.current);
    } else if (playingRef.current) {
      if (audioPlaying && audioEl) {
        timelineRef.current = Math.min(TIMELINE_TOTAL_DURATION, audioEl.currentTime);
      } else {
        const rate = reducedMotion ? 1.8 : 1.0;
        const nextT = timelineRef.current + dt * rate;
        // Never proceed into blackout/entry until portrait & mind worker buffers are loaded
        timelineRef.current = bundle
          ? Math.min(TIMELINE_TOTAL_DURATION, nextT)
          : Math.min(7.3, nextT);
      }
    }

    const t = timelineRef.current;

    if (bundle && t >= INTRO_COMPLETION_SEC && !completedNotifiedRef.current) {
      completedNotifiedRef.current = true;
      onIntroComplete();
    }

    // Notify accessible screen-reader narration cue on cue change only
    const activeCue = dialogueCueAtTime(t);
    const activeCueId = activeCue?.id ?? null;
    if (activeCueId !== lastCueIdRef.current) {
      lastCueIdRef.current = activeCueId;
      onActiveCueChange(activeCue);
    }

    // 2. Camera Choreography across all 13 phases
    const voidToBlackout = smoothstep(0.0, 8.8, t);
    const voidGlide = (1 - smoothstep(13.8, 20.2, t)) * (0.65 - 0.30 * voidToBlackout);
    const fracturePullback =
      Math.sin(smoothstep(28.4, 38.4, t) * Math.PI) * 0.58;
    const mindBlend = smoothstep(32.0, 38.4, t);
    const baseCamZ =
      portraitCamZ + (mindCamZ - portraitCamZ) * mindBlend + fracturePullback + voidGlide;

    state.camera.position.z = baseCamZ;

    if (groupRef.current) {
      if (reducedMotion || (t >= 8.8 && t <= 13.8)) {
        // Stable composition during blackout and identity reveal (and reduced motion)
        groupRef.current.rotation.set(0, 0, 0);
      } else {
        const inVoid = 1 - smoothstep(7.2, 8.8, t);
        const inPortrait = smoothstep(16.0, 20.4, t);
        const settleWeight = Math.max(inVoid * 0.45, inPortrait);
        const voidDriftYaw = Math.sin(timeRef.current * 0.16) * 0.032 * inVoid;
        const mindArc = Math.sin(smoothstep(29.0, 38.2, t) * Math.PI) * 0.085;
        const ambientYaw =
          Math.sin(timeRef.current * 0.30) * (0.036 + 0.024 * mindBlend) * inPortrait;
        const ambientPitch = Math.cos(timeRef.current * 0.22) * 0.015 * inPortrait;
        const targetYaw =
          voidDriftYaw +
          ambientYaw +
          mindArc +
          pointerRef.current.x * 0.055 * settleWeight;
        const targetPitch =
          ambientPitch + pointerRef.current.y * 0.025 * settleWeight;

        groupRef.current.rotation.y +=
          (targetYaw - groupRef.current.rotation.y) * Math.min(1, dt * 3.5);
        groupRef.current.rotation.x +=
          (targetPitch - groupRef.current.rotation.x) * Math.min(1, dt * 3.5);
      }

      const targetOffsetY = (aspect < 1 ? 0.2 : 0.03) * mindBlend;
      const targetOffsetX = (aspect >= 1 ? 0.08 : 0) * mindBlend;
      groupRef.current.position.y +=
        (targetOffsetY - groupRef.current.position.y) * Math.min(1, dt * 6);
      groupRef.current.position.x +=
        (targetOffsetX - groupRef.current.position.x) * Math.min(1, dt * 6);
    }

    // 3. Drive Decoupled Typography Overlays via CSS Custom Properties
    if (introOverlayRef.current) {
      const dialogueOpacity =
        smoothstep(10.2, 11.0, t) * (1 - smoothstep(12.8, 13.7, t));
      const blackoutMask =
        (1 - smoothstep(7.4, 8.2, t)) + smoothstep(13.8, 14.4, t);
      const skipOpacity =
        completedNotifiedRef.current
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
      introOverlayRef.current.style.setProperty(
        "--skip-opacity",
        skipOpacity.toFixed(3)
      );
      introOverlayRef.current.style.setProperty(
        "--scroll-cue-opacity",
        cueOpacity.toFixed(3)
      );
    }

    if (typographyRef.current) {
      const mindReveal = smoothstep(38.0, 39.2, t);
      typographyRef.current.style.setProperty("--mind-reveal", mindReveal.toFixed(3));
    }

    // 4. Real Frame Performance Telemetry & Adaptive DPR Guard
    const samples = frameWindowRef.current;
    samples.push(dtMs);
    if (samples.length > 90) samples.shift();

    frameCounterRef.current += 1;
    if (frameCounterRef.current % 10 === 0 || frameCounterRef.current === 2 || initialSeekSec !== null) {
      const sorted = [...samples].sort((a, b) => a - b);
      const avg = samples.reduce((acc, v) => acc + v, 0) / samples.length;
      const p95 =
        sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];

      if (
        !dprSteppedDownRef.current &&
        frameCounterRef.current > 60 &&
        avg > 28 &&
        gl.getPixelRatio() > 1
      ) {
        dprSteppedDownRef.current = true;
        setDpr(1);
      }

      window.__BTC_PERF__ = {
        backend: gl.capabilities.isWebGL2 ? "webgl2" : "webgl",
        tier: tier.name,
        particleCount: voidFormation.count,
        filamentSegments: bundle?.filaments.segmentCount ?? 0,
        drawCalls: gl.info.render.calls,
        dpr: gl.getPixelRatio(),
        viewport: { width: size.width, height: size.height },
        fps: reducedMotion ? 0 : avg > 0 ? Number((1000 / avg).toFixed(1)) : 0,
        avgFrameMs: reducedMotion ? 0 : Number(avg.toFixed(2)),
        p95FrameMs: reducedMotion ? 0 : Number(p95.toFixed(2)),
        framesMeasured: frameCounterRef.current,
        timelineSec: Number(t.toFixed(2)),
        phase: phaseAtTimelineTime(t),
        activeCueId,
        introCompleted: completedNotifiedRef.current,
        scrollProgress: Number(timelineTimeToScrollProgress(t).toFixed(3)),
        reducedMotion,
      };
    }
  });

  return (
    <>
      <color attach="background" args={["#000000"]} />
      <PerspectiveCamera
        makeDefault
        fov={FOV_DEG}
        near={0.1}
        far={40}
        position={[0, 0.02, portraitCamZ + 0.65]}
      />
      <group ref={groupRef}>
        <ParticleCloud
          voidFormation={voidFormation}
          portraitFormation={bundle?.portrait}
          mindFormation={bundle?.mind}
          timelineRef={timelineRef}
          timeRef={timeRef}
          referenceDistance={portraitCamZ}
          reducedMotion={reducedMotion}
          pointSizeScale={pointSizeScale}
        />
        {bundle && (
          <NeuralFilaments
            filaments={bundle.filaments}
            timelineRef={timelineRef}
            timeRef={timeRef}
            reducedMotion={reducedMotion}
          />
        )}
      </group>
    </>
  );
}

class WebGLErrorBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function PortraitScene({
  voidFormation,
  bundle,
  tier,
  reducedMotion,
  introCompleted,
  timelineSharedRef,
  scrollActiveRef,
  targetProgressRef,
  audioRef,
  initialSeekSec,
  introOverlayRef,
  typographyRef,
  onIntroComplete,
  onActiveCueChange,
  onWebGLFailure,
}: PortraitSceneProps) {
  const [contextLost, setContextLost] = useState(false);

  return (
    <WebGLErrorBoundary onFailure={onWebGLFailure}>
      {!contextLost && (
        <Canvas
          className="stage-canvas"
          frameloop={
            reducedMotion && (initialSeekSec !== null || introCompleted)
              ? "demand"
              : "always"
          }
          dpr={[1, tier.maxDpr]}
          gl={{
            alpha: false,
            antialias: false,
            depth: false,
            stencil: false,
            powerPreference: tier.isMobile ? "default" : "high-performance",
          }}
        >
          <CinematicSimulation
            voidFormation={voidFormation}
            bundle={bundle}
            tier={tier}
            reducedMotion={reducedMotion}
            introCompleted={introCompleted}
            timelineSharedRef={timelineSharedRef}
            scrollActiveRef={scrollActiveRef}
            targetProgressRef={targetProgressRef}
            audioRef={audioRef}
            initialSeekSec={initialSeekSec}
            introOverlayRef={introOverlayRef}
            typographyRef={typographyRef}
            onIntroComplete={onIntroComplete}
            onActiveCueChange={onActiveCueChange}
            onContextLost={() => {
              setContextLost(true);
              onWebGLFailure();
            }}
            onContextRestored={() => setContextLost(false)}
          />
        </Canvas>
      )}
    </WebGLErrorBoundary>
  );
}
