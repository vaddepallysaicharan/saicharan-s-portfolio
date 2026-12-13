"use client";

import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { Group } from "three";
import type {
  QualityTier,
  Scene2Phase,
  SceneFormationsBundle,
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
  emergence: number;
  scrollProgress: number;
  phase: Scene2Phase;
  reducedMotion: boolean;
}

declare global {
  interface Window {
    __BTC_PERF__?: PerfSnapshot;
  }
}

interface PortraitSceneProps {
  bundle: SceneFormationsBundle;
  tier: QualityTier;
  reducedMotion: boolean;
  targetProgressRef: React.RefObject<number>;
  typographyRef: React.RefObject<HTMLDivElement | null>;
  onWebGLFailure: () => void;
}

const FOV_DEG = 40;
const FOV_RAD = (FOV_DEG * Math.PI) / 180;
const EMERGENCE_SECONDS = 4.0;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function phaseAtProgress(p: number): Scene2Phase {
  if (p < 0.15) return "portrait-hold";
  if (p < 0.35) return "dissolution";
  if (p < 0.6) return "signal-flow";
  if (p < 0.85) return "mind-formation";
  return "mind-revealed";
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
  bundle: SceneFormationsBundle;
  tier: QualityTier;
  reducedMotion: boolean;
  targetProgressRef: React.RefObject<number>;
  typographyRef: React.RefObject<HTMLDivElement | null>;
  onContextLost: () => void;
  onContextRestored: () => void;
}

function CinematicSimulation({
  bundle,
  tier,
  reducedMotion,
  targetProgressRef,
  typographyRef,
  onContextLost,
  onContextRestored,
}: SimulationProps) {
  const { size, gl, invalidate, setDpr } = useThree();
  const groupRef = useRef<Group>(null);
  const timeRef = useRef(0);
  const emergenceRef = useRef(reducedMotion ? 1 : 0);
  const progressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const frameWindowRef = useRef<number[]>([]);
  const frameCounterRef = useRef(0);
  const dprSteppedDownRef = useRef(false);

  const aspect = size.width / Math.max(1, size.height);
  const portraitCamZ = useMemo(
    () => computePortraitCameraDistance(aspect, bundle.portrait.worldHeight),
    [aspect, bundle.portrait.worldHeight]
  );
  const mindCamZ = useMemo(
    () =>
      computeMindCameraDistance(
        aspect,
        bundle.mind.worldWidth,
        bundle.mind.worldHeight
      ),
    [aspect, bundle.mind.worldHeight, bundle.mind.worldWidth]
  );

  const pointSizeScale = useMemo(() => {
    const visibleWidthAtZero =
      2 * portraitCamZ * Math.tan(FOV_RAD * 0.5) * Math.max(0.3, aspect);
    const renderedPortraitCssWidth =
      size.width * (bundle.portrait.worldWidth / visibleWidthAtZero);
    const screenScale = Math.max(0.68, Math.min(1.12, renderedPortraitCssWidth / 960));
    const countCompensation = Math.max(
      0.92,
      Math.min(1.22, Math.sqrt(85000 / bundle.portrait.count))
    );
    return screenScale * countCompensation;
  }, [aspect, bundle.portrait.count, bundle.portrait.worldWidth, portraitCamZ, size.width]);

  useEffect(() => {
    progressRef.current = targetProgressRef.current;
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
  }, [gl, onContextLost, onContextRestored, targetProgressRef]);

  useEffect(() => {
    if (reducedMotion) {
      emergenceRef.current = 1;
      progressRef.current = targetProgressRef.current;

      const syncStaticPose = () => {
        const p = targetProgressRef.current;
        progressRef.current = p;
        const mindBlend = smoothstep(0.25, 0.85, p);
        if (groupRef.current) {
          groupRef.current.rotation.set(0, 0, 0);
          groupRef.current.position.y = (aspect < 1 ? 0.2 : 0.03) * mindBlend;
          groupRef.current.position.x = (aspect >= 1 ? 0.08 : 0) * mindBlend;
        }
        const reveal = smoothstep(0.85, 0.95, p);
        if (typographyRef.current) {
          typographyRef.current.style.setProperty("--mind-reveal", reveal.toFixed(3));
        }
        invalidate();
        window.__BTC_PERF__ = {
          backend: gl.capabilities.isWebGL2 ? "webgl2" : "webgl",
          tier: tier.name,
          particleCount: bundle.portrait.count,
          filamentSegments: bundle.filaments.segmentCount,
          drawCalls: 2,
          dpr: gl.getPixelRatio(),
          viewport: { width: size.width, height: size.height },
          fps: 0,
          avgFrameMs: 0,
          p95FrameMs: 0,
          framesMeasured: 1,
          emergence: 1,
          scrollProgress: Number(p.toFixed(3)),
          phase: phaseAtProgress(p),
          reducedMotion: true,
        };
      };

      syncStaticPose();
      window.addEventListener("scroll", syncStaticPose, { passive: true });
      return () => window.removeEventListener("scroll", syncStaticPose);
    }

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerRef.current.x = Math.max(-1, Math.min(1, nx));
      pointerRef.current.y = Math.max(-1, Math.min(1, ny));
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, [
    aspect,
    bundle.filaments.segmentCount,
    bundle.portrait.count,
    gl,
    invalidate,
    reducedMotion,
    size.height,
    size.width,
    targetProgressRef,
    tier.name,
    typographyRef,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, Math.max(0.001, delta));
    const dtMs = delta * 1000;

    if (reducedMotion) {
      const p = targetProgressRef.current;
      progressRef.current = p;
      const mindBlend = smoothstep(0.25, 0.85, p);
      state.camera.position.z =
        portraitCamZ + (mindCamZ - portraitCamZ) * mindBlend;
      return;
    }

    timeRef.current += dt;
    if (emergenceRef.current < 1) {
      emergenceRef.current = Math.min(1, timeRef.current / EMERGENCE_SECONDS);
    }

    // Smoothly scrub scroll progress in both directions (100% reversible)
    const targetP = targetProgressRef.current;
    progressRef.current += (targetP - progressRef.current) * Math.min(1, dt * 8.5);
    if (Math.abs(targetP - progressRef.current) < 0.0004) {
      progressRef.current = targetP;
    }

    const p = progressRef.current;
    const mindBlend = smoothstep(0.25, 0.85, p);
    const flowPullback = Math.sin(smoothstep(0.16, 0.82, p) * Math.PI) * 0.58;
    const emergencePush = (1 - emergenceRef.current) * 0.48;

    state.camera.position.z =
      portraitCamZ + (mindCamZ - portraitCamZ) * mindBlend + flowPullback + emergencePush;

    // Gentle 3D parallax + orbital framing across Scene 1 -> Signal Flow -> Mind
    if (groupRef.current) {
      const settleWeight = Math.min(1, emergenceRef.current * 1.15);
      const flowArc = Math.sin(smoothstep(0.2, 0.82, p) * Math.PI) * 0.09;
      const ambientYaw = Math.sin(timeRef.current * 0.32) * (0.042 + 0.025 * mindBlend) * settleWeight;
      const ambientPitch = Math.cos(timeRef.current * 0.24) * 0.016 * settleWeight;
      const targetYaw = ambientYaw + flowArc + pointerRef.current.x * 0.062 * settleWeight;
      const targetPitch = ambientPitch + pointerRef.current.y * 0.028 * settleWeight;

      groupRef.current.rotation.y +=
        (targetYaw - groupRef.current.rotation.y) * Math.min(1, dt * 3.5);
      groupRef.current.rotation.x +=
        (targetPitch - groupRef.current.rotation.x) * Math.min(1, dt * 3.5);

      const targetOffsetY = (aspect < 1 ? 0.2 : 0.03) * mindBlend;
      const targetOffsetX = (aspect >= 1 ? 0.08 : 0) * mindBlend;
      groupRef.current.position.y +=
        (targetOffsetY - groupRef.current.position.y) * Math.min(1, dt * 6);
      groupRef.current.position.x +=
        (targetOffsetX - groupRef.current.position.x) * Math.min(1, dt * 6);
    }

    // Drive Phase E typography reveal cleanly outside React re-renders
    const reveal = smoothstep(0.85, 0.96, p);
    if (typographyRef.current) {
      typographyRef.current.style.setProperty("--mind-reveal", reveal.toFixed(3));
    }

    // Real frame telemetry & adaptive DPR guard
    const samples = frameWindowRef.current;
    samples.push(dtMs);
    if (samples.length > 90) samples.shift();

    frameCounterRef.current += 1;
    if (frameCounterRef.current % 12 === 0 && samples.length >= 16) {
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
        particleCount: bundle.portrait.count,
        filamentSegments: bundle.filaments.segmentCount,
        drawCalls: gl.info.render.calls,
        dpr: gl.getPixelRatio(),
        viewport: { width: size.width, height: size.height },
        fps: avg > 0 ? Number((1000 / avg).toFixed(1)) : 0,
        avgFrameMs: Number(avg.toFixed(2)),
        p95FrameMs: Number(p95.toFixed(2)),
        framesMeasured: frameCounterRef.current,
        emergence: Number(emergenceRef.current.toFixed(3)),
        scrollProgress: Number(p.toFixed(3)),
        phase: phaseAtProgress(p),
        reducedMotion: false,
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
        position={[0, 0.02, portraitCamZ]}
      />
      <group ref={groupRef}>
        <ParticleCloud
          formation={bundle.portrait}
          targetFormation={bundle.mind}
          emergenceRef={emergenceRef}
          progressRef={progressRef}
          timeRef={timeRef}
          referenceDistance={portraitCamZ}
          reducedMotion={reducedMotion}
          pointSizeScale={pointSizeScale}
        />
        <NeuralFilaments
          filaments={bundle.filaments}
          progressRef={progressRef}
          timeRef={timeRef}
          reducedMotion={reducedMotion}
        />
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
  bundle,
  tier,
  reducedMotion,
  targetProgressRef,
  typographyRef,
  onWebGLFailure,
}: PortraitSceneProps) {
  const [contextLost, setContextLost] = useState(false);

  return (
    <WebGLErrorBoundary onFailure={onWebGLFailure}>
      {!contextLost && (
        <Canvas
          className="stage-canvas"
          frameloop={reducedMotion ? "demand" : "always"}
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
            bundle={bundle}
            tier={tier}
            reducedMotion={reducedMotion}
            targetProgressRef={targetProgressRef}
            typographyRef={typographyRef}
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
