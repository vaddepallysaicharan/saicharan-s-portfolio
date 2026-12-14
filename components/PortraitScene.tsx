"use client";

import {
  Component,
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { Group } from "three";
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
  PlaybackMode,
  QualityTier,
  SceneFormationsBundle,
  TimelinePhaseId,
} from "../lib/formationTypes";
import { ConnectionFilaments } from "./ConnectionFilaments";
import { CreationFilaments } from "./CreationFilaments";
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
  medianFrameMs: number;
  p95FrameMs: number;
  p99FrameMs: number;
  framesMeasured: number;
  timelineSec: number;
  targetTimelineSec: number;
  mode: PlaybackMode;
  phase: TimelinePhaseId;
  activeCueId: string | null;
  introCompleted: boolean;
  playing: boolean;
  pausedManual: boolean;
  portfolioUnlocked: boolean;
  sceneProgress: number;
  totalProgress: number;
  scrollLocked: boolean;
  reducedMotion: boolean;
}

export interface TimelineControllerApi {
  seek: (seconds: number) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  addManualScrollDelta: (deltaSeconds: number) => void;
  skipIntro: () => void;
  replay: () => void;
  setMuted: (muted: boolean) => void;
  getState: () => {
    mode: PlaybackMode;
    timelineSec: number;
    targetTimelineSec: number;
    phase: TimelinePhaseId;
    playing: boolean;
    pausedManual: boolean;
    portfolioUnlocked: boolean;
    muted: boolean;
    introCompleted: boolean;
    sceneProgress: number;
    totalProgress: number;
  };
}

declare global {
  interface Window {
    __BTC_PERF__?: PerfSnapshot;
    __BTC_TIMELINE__?: TimelineControllerApi;
  }
}

export interface PortraitSceneProps {
  voidFormation: ParticleFormation;
  bundle: SceneFormationsBundle | null;
  tier: QualityTier;
  reducedMotion: boolean;
  controller: CinematicController;
  introOverlayRef: React.RefObject<HTMLDivElement | null>;
  onWebGLFailure: () => void;
  onRendererReady?: () => void;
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

function computeExplorationCameraDistance(aspect: number): number {
  const halfTan = Math.tan(FOV_RAD * 0.5);
  const clusterW = aspect < 1 ? 3.95 : 4.55;
  const clusterH = aspect < 1 ? 2.65 : 3.05;
  const distForHeight = clusterH / (2 * halfTan);
  const distForWidth = clusterW / (2 * halfTan * Math.max(0.3, aspect));
  return Math.max(4.85, distForHeight, distForWidth);
}

function computeConnectionCameraDistance(aspect: number): number {
  const halfTan = Math.tan(FOV_RAD * 0.5);
  const clusterW = aspect < 1 ? 3.45 : 3.15;
  const clusterH = aspect < 1 ? 2.25 : 2.05;
  const distForHeight = clusterH / (2 * halfTan);
  const distForWidth = clusterW / (2 * halfTan * Math.max(0.3, aspect));
  return Math.max(4.2, distForHeight, distForWidth);
}

function computeCreationCameraDistance(aspect: number): number {
  const halfTan = Math.tan(FOV_RAD * 0.5);
  const structW = aspect < 1 ? 3.25 : 3.05;
  const structH = aspect < 1 ? 2.25 : 2.0;
  const distForHeight = structH / (2 * halfTan);
  const distForWidth = structW / (2 * halfTan * Math.max(0.3, aspect));
  return Math.max(4.1, distForHeight, distForWidth);
}

interface SimulationProps {
  voidFormation: ParticleFormation;
  bundle: SceneFormationsBundle | null;
  tier: QualityTier;
  reducedMotion: boolean;
  controller: CinematicController;
  introOverlayRef: React.RefObject<HTMLDivElement | null>;
  onContextLost: () => void;
  onContextRestored: () => void;
  onRendererReady?: () => void;
}

function CinematicSimulation({
  voidFormation,
  bundle,
  tier,
  reducedMotion,
  controller,
  introOverlayRef,
  onContextLost,
  onContextRestored,
  onRendererReady,
}: SimulationProps) {
  const { size, gl, invalidate, setDpr } = useThree();
  const groupRef = useRef<Group>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const readyNotifiedRef = useRef(false);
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
  const exploreCamZ = useMemo(
    () => computeExplorationCameraDistance(aspect),
    [aspect]
  );
  const connectCamZ = useMemo(
    () => computeConnectionCameraDistance(aspect),
    [aspect]
  );
  const createCamZ = useMemo(
    () => computeCreationCameraDistance(aspect),
    [aspect]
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

    const unsubscribe = controller.subscribe((snap) => {
      syncChromeVars(snap.timelineSec, snap.introCompleted);
      invalidate();
    });

    syncChromeVars(controller.getTimelineSec(), controller.getSnapshot().introCompleted);
    invalidate();

    return () => {
      unsubscribe();
    };
  }, [controller, introOverlayRef, invalidate]);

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
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [reducedMotion]);

  useFrame((state, delta) => {
    if (!readyNotifiedRef.current) {
      readyNotifiedRef.current = true;
      onRendererReady?.();
    }
    const dt = Math.min(0.05, Math.max(0.001, delta));
    const clockDt = Math.min(0.25, Math.max(0.001, delta));
    const dtMs = delta * 1000;

    // 1. Authoritative Monotonic Timeline Clock (time-based even under low-FPS software rendering)
    const t = controller.stepFrame(clockDt);
    const animSec = controller.getAnimTimeSec();
    const snap = controller.getSnapshot();

    // 2. Smooth Continuous Camera Choreography across Scenes 1-6
    const M = TIMELINE_MARKERS;
    const voidToBlackout = smoothstep(0.0, M.voidFadeEnd, t);
    const voidGlide = (1 - smoothstep(M.edgeEntryStart, M.portraitHoldStart, t)) * (0.65 - 0.30 * voidToBlackout);
    const fracturePullback =
      Math.sin(smoothstep(M.portraitFractureStart, M.mindHoldStart, t) * Math.PI) * 0.58;
    const mindBlend = smoothstep(M.fragmentUnravelStart + 0.3, M.mindHoldStart, t);
    const exploreBlend = smoothstep(M.neuralExpansionStart, M.explorationDiscoveryStart, t);
    const exploreGlideZ = reducedMotion
      ? 0
      : -0.32 * Math.sin(smoothstep(M.neuralExpansionStart + 1.1, M.explorationDiscoveryStart + 5.2, t) * Math.PI);
    const connectBlend = smoothstep(M.connectionRealizationStart + 0.2, M.connectionPurposeStart + 2.2, t);
    const purposeDollyZ = -0.34 * smoothstep(M.connectionPurposeStart - 0.2, M.creationExperimentsStart - 0.6, t) * (1 - smoothstep(M.creationExperimentsStart, M.creationProjectsStart + 2.0, t));
    const createBlend = smoothstep(M.creationExperimentsStart + 0.2, M.creationLearnIterateStart + 3.2, t);
    const createFinalDolly = -0.18 * smoothstep(M.creationLearnIterateStart + 2.0, M.sparkLearningStart - 0.8, t);
    const sparkOpenBlend = smoothstep(M.sparkLearningStart + 0.4, M.sparkCuriosityStart + 3.0, t);
    const sparkFocusBlend = smoothstep(M.sparkTomorrowStart + 2.6, M.sparkIdentityStart + 0.8, t);
    const sparkOpenPullback = 0.56 * sparkOpenBlend * (1 - sparkFocusBlend);

    const mindStageCamZ = portraitCamZ + (mindCamZ - portraitCamZ) * mindBlend;
    const exploreStageCamZ =
      mindStageCamZ + (exploreCamZ - mindStageCamZ) * exploreBlend;
    const connectStageCamZ =
      exploreStageCamZ + (connectCamZ - exploreStageCamZ) * connectBlend;
    const createStageCamZ =
      connectStageCamZ + (createCamZ - connectStageCamZ) * createBlend;
    const sparkCamZ = portraitCamZ * 0.96;
    const baseCamZ =
      createStageCamZ +
      (sparkCamZ - createStageCamZ) * sparkFocusBlend +
      fracturePullback +
      voidGlide +
      exploreGlideZ +
      purposeDollyZ +
      createFinalDolly * (1 - sparkOpenBlend) +
      sparkOpenPullback;

    state.camera.position.z = baseCamZ;

    if (groupRef.current) {
      if (reducedMotion || (t >= M.voidFadeEnd && t <= M.blackoutControlsEnd)) {
        groupRef.current.rotation.set(0, 0, 0);
      } else {
        const inVoid = 1 - smoothstep(M.voidFadeStart - 0.15, M.voidFadeEnd, t);
        const inPortrait = smoothstep(M.portraitFormStart, M.portraitHoldStart, t);
        const settleWeight = Math.max(inVoid * 0.45, inPortrait) * (1 - sparkFocusBlend * 0.75);
        const voidDriftYaw = Math.sin(animSec * 0.16) * 0.032 * inVoid;
        const mindArc = Math.sin(smoothstep(M.portraitFractureStart + 0.3, M.mindHoldStart, t) * Math.PI) * 0.085;
        const exploreArc = Math.sin(smoothstep(M.neuralExpansionStart, M.explorationCuriosityStart + 1.0, t) * Math.PI) * 0.11;
        const connectArc = Math.sin(smoothstep(M.connectionRealizationStart + 0.3, M.connectionPurposeStart + 2.6, t) * Math.PI) * 0.075;
        const createArc = Math.sin(smoothstep(M.creationExperimentsStart + 0.2, M.creationLearnIterateStart + 4.2, t) * Math.PI) * -0.095;
        const sparkArc = Math.sin(sparkOpenBlend * (1 - sparkFocusBlend) * Math.PI) * 0.07;
        const ambientYaw =
          Math.sin(animSec * 0.30) *
          (0.036 + 0.024 * mindBlend + 0.022 * exploreBlend - 0.014 * connectBlend - 0.012 * createBlend) *
          inPortrait *
          (1 - sparkFocusBlend * 0.9);
        const ambientPitch = Math.cos(animSec * 0.22) * 0.015 * inPortrait * (1 - sparkFocusBlend * 0.9);
        const targetYaw =
          voidDriftYaw +
          ambientYaw +
          mindArc +
          exploreArc +
          connectArc +
          createArc +
          sparkArc +
          pointerRef.current.x * 0.055 * settleWeight;
        const targetPitch =
          ambientPitch + pointerRef.current.y * 0.025 * settleWeight;

        groupRef.current.rotation.y +=
          (targetYaw - groupRef.current.rotation.y) * Math.min(1, dt * 3.5);
        groupRef.current.rotation.x +=
          (targetPitch - groupRef.current.rotation.x) * Math.min(1, dt * 3.5);
      }

      const mindOffY = (aspect < 1 ? 0.2 : 0.03) * mindBlend;
      const mindOffX = (aspect >= 1 ? 0.08 : 0) * mindBlend;
      const exploreOffY = aspect < 1 ? 0.36 : 0.04;
      const exploreOffX = aspect >= 1 ? 0.10 : 0;
      const connectOffY = aspect < 1 ? 0.34 : 0.02;
      const connectOffX = aspect >= 1 ? 0.06 : 0;
      const createOffY = aspect < 1 ? 0.34 : 0.02;
      const createOffX = aspect >= 1 ? 0.04 : 0;
      const preConnY = mindOffY + (exploreOffY - mindOffY) * exploreBlend;
      const preConnX = mindOffX + (exploreOffX - mindOffX) * exploreBlend;
      const preCreateY = preConnY + (connectOffY - preConnY) * connectBlend;
      const preCreateX = preConnX + (connectOffX - preConnX) * connectBlend;
      const preSparkY = preCreateY + (createOffY - preCreateY) * createBlend;
      const preSparkX = preCreateX + (createOffX - preCreateX) * createBlend;
      const targetOffsetY = preSparkY * (1 - sparkFocusBlend);
      const targetOffsetX = preSparkX * (1 - sparkFocusBlend);
      groupRef.current.position.y +=
        (targetOffsetY - groupRef.current.position.y) * Math.min(1, dt * 6);
      groupRef.current.position.x +=
        (targetOffsetX - groupRef.current.position.x) * Math.min(1, dt * 6);
    }

    // 3. Drive Skip button CSS opacity outside React
    if (introOverlayRef.current) {
      const blackoutMask =
        (1 - smoothstep(TIMELINE_MARKERS.voidFadeStart, TIMELINE_MARKERS.voidFadeEnd, t)) +
        smoothstep(TIMELINE_MARKERS.blackoutControlsEnd, TIMELINE_MARKERS.blackoutControlsEnd + 0.55, t);
      const skipOpacity = snap.introCompleted
        ? 0
        : smoothstep(0.6, 1.3, t) * Math.min(1, blackoutMask);
      introOverlayRef.current.style.setProperty("--skip-opacity", skipOpacity.toFixed(3));
    }

    // 4. Frame Timing & Pacing Telemetry + Adaptive DPR Guard
    const samples = frameWindowRef.current;
    samples.push(dtMs);
    if (samples.length > 120) samples.shift();

    frameCounterRef.current += 1;
    if (frameCounterRef.current % 8 === 0 || frameCounterRef.current === 2) {
      const sorted = [...samples].sort((a, b) => a - b);
      const avg = samples.reduce((acc, v) => acc + v, 0) / samples.length;
      const med = sorted[Math.floor(sorted.length * 0.5)] ?? 0;
      const p95 =
        sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 0;
      const p99 =
        sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))] ?? 0;

      if (
        !dprSteppedDownRef.current &&
        frameCounterRef.current > 60 &&
        avg > 28 &&
        gl.getPixelRatio() > 1
      ) {
        dprSteppedDownRef.current = true;
        setDpr(1);
      }

      const activeCue = dialogueCueAtTime(t);
      const debugAllowed =
        process.env.NODE_ENV !== "production" ||
        new URLSearchParams(window.location.search).get("debug") === "1";
      if (debugAllowed) {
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
        medianFrameMs: reducedMotion ? 0 : Number(med.toFixed(2)),
        p95FrameMs: reducedMotion ? 0 : Number(p95.toFixed(2)),
        p99FrameMs: reducedMotion ? 0 : Number(p99.toFixed(2)),
        framesMeasured: frameCounterRef.current,
        timelineSec: Number(t.toFixed(2)),
        targetTimelineSec: snap.targetTimelineSec,
        mode: snap.mode,
        phase: phaseAtTimelineTime(t),
        activeCueId: activeCue?.id ?? null,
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
          explorationFormation={bundle?.exploration}
          connectionFormation={bundle?.connection}
          creationFormation={bundle?.creation}
          controller={controller}
          referenceDistance={portraitCamZ}
          reducedMotion={reducedMotion}
          pointSizeScale={pointSizeScale}
        />
        {bundle && (
          <NeuralFilaments
            filaments={bundle.filaments}
            controller={controller}
            reducedMotion={reducedMotion}
          />
        )}
        {bundle && (
          <ConnectionFilaments
            filaments={bundle.connectionFilaments}
            controller={controller}
            reducedMotion={reducedMotion}
          />
        )}
        {bundle && (
          <CreationFilaments
            filaments={bundle.creationFilaments}
            controller={controller}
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

export const PortraitScene = memo(function PortraitScene({
  voidFormation,
  bundle,
  tier,
  reducedMotion,
  controller,
  introOverlayRef,
  onWebGLFailure,
  onRendererReady,
}: PortraitSceneProps) {
  const [contextLost, setContextLost] = useState(false);

  return (
    <WebGLErrorBoundary onFailure={onWebGLFailure}>
      {!contextLost && (
        <Canvas
          className="stage-canvas"
          frameloop="always"
          dpr={[1, tier.maxDpr]}
          gl={{
            alpha: false,
            antialias: false,
            depth: false,
            stencil: false,
            powerPreference: tier.isMobile ? "default" : "high-performance",
          }}
          onCreated={({ gl }) => {
            const el = gl.domElement;
            el.addEventListener(
              "webglcontextlost",
              (e) => {
                e.preventDefault();
                setContextLost(true);
                onWebGLFailure();
              },
              { once: true }
            );
          }}
        >
          <CinematicSimulation
            voidFormation={voidFormation}
            bundle={bundle}
            tier={tier}
            reducedMotion={reducedMotion}
            controller={controller}
            introOverlayRef={introOverlayRef}
            onContextLost={() => {
              setContextLost(true);
              onWebGLFailure();
            }}
            onContextRestored={() => setContextLost(false)}
            onRendererReady={onRendererReady}
          />
        </Canvas>
      )}
    </WebGLErrorBoundary>
  );
});
