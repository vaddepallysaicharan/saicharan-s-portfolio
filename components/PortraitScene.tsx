"use client";

import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { Group } from "three";
import type { ParticleFormation, QualityTier } from "../lib/formationTypes";
import { ParticleCloud } from "./ParticleCloud";

export interface PerfSnapshot {
  backend: "webgl2" | "webgl" | "canvas2d";
  tier: string;
  particleCount: number;
  dpr: number;
  viewport: { width: number; height: number };
  fps: number;
  avgFrameMs: number;
  p95FrameMs: number;
  framesMeasured: number;
  emergence: number;
  reducedMotion: boolean;
}

declare global {
  interface Window {
    __BTC_PERF__?: PerfSnapshot;
  }
}

interface PortraitSceneProps {
  formation: ParticleFormation;
  tier: QualityTier;
  reducedMotion: boolean;
  onWebGLFailure: () => void;
}

const FOV_DEG = 40;
const FOV_RAD = (FOV_DEG * Math.PI) / 180;
const EMERGENCE_SECONDS = 4.2;

function computeCameraDistance(aspect: number, worldHeight: number): number {
  const halfTan = Math.tan(FOV_RAD * 0.5);
  const distForHeight = (worldHeight * 1.48) / (2 * halfTan);
  const targetFitWidth = aspect < 1 ? 2.24 : 3.72;
  const distForWidth = targetFitWidth / (2 * halfTan * Math.max(0.3, aspect));
  return Math.max(distForHeight, distForWidth);
}

interface SimulationProps {
  formation: ParticleFormation;
  tier: QualityTier;
  reducedMotion: boolean;
  onContextLost: () => void;
  onContextRestored: () => void;
}

function PortraitSimulation({
  formation,
  tier,
  reducedMotion,
  onContextLost,
  onContextRestored,
}: SimulationProps) {
  const { size, gl, invalidate, setDpr } = useThree();
  const groupRef = useRef<Group>(null);
  const timeRef = useRef(0);
  const emergenceRef = useRef(reducedMotion ? 1 : 0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const frameWindowRef = useRef<number[]>([]);
  const frameCounterRef = useRef(0);
  const dprSteppedDownRef = useRef(false);

  const aspect = size.width / Math.max(1, size.height);
  const cameraZ = useMemo(
    () => computeCameraDistance(aspect, formation.worldHeight),
    [aspect, formation.worldHeight]
  );

  const pointSizeScale = useMemo(() => {
    const visibleWidthAtZero = 2 * cameraZ * Math.tan(FOV_RAD * 0.5) * Math.max(0.3, aspect);
    const renderedPortraitCssWidth = size.width * (formation.worldWidth / visibleWidthAtZero);
    const screenScale = Math.max(0.68, Math.min(1.12, renderedPortraitCssWidth / 960));
    const countCompensation = Math.max(0.92, Math.min(1.22, Math.sqrt(85000 / formation.count)));
    return screenScale * countCompensation;
  }, [aspect, cameraZ, formation.count, formation.worldWidth, size.width]);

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
    if (reducedMotion) {
      emergenceRef.current = 1;
      invalidate();
      window.__BTC_PERF__ = {
        backend: gl.capabilities.isWebGL2 ? "webgl2" : "webgl",
        tier: tier.name,
        particleCount: formation.count,
        dpr: gl.getPixelRatio(),
        viewport: { width: size.width, height: size.height },
        fps: 0,
        avgFrameMs: 0,
        p95FrameMs: 0,
        framesMeasured: 1,
        emergence: 1,
        reducedMotion: true,
      };
      return;
    }

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerRef.current.x = Math.max(-1, Math.min(1, nx));
      pointerRef.current.y = Math.max(-1, Math.min(1, ny));
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, [formation.count, gl, invalidate, reducedMotion, size.height, size.width, tier.name]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, Math.max(0.001, delta));
    const dtMs = delta * 1000;

    if (!reducedMotion) {
      timeRef.current += dt;
      if (emergenceRef.current < 1) {
        emergenceRef.current = Math.min(1, timeRef.current / EMERGENCE_SECONDS);
      }

      // Gentle 3D parallax + subtle ambient orbit once emerging
      if (groupRef.current) {
        const settleWeight = Math.min(1, emergenceRef.current * 1.15);
        const ambientYaw = Math.sin(timeRef.current * 0.32) * 0.042 * settleWeight;
        const ambientPitch = Math.cos(timeRef.current * 0.24) * 0.015 * settleWeight;
        const targetYaw = ambientYaw + pointerRef.current.x * 0.055 * settleWeight;
        const targetPitch = ambientPitch + pointerRef.current.y * 0.025 * settleWeight;

        groupRef.current.rotation.y += (targetYaw - groupRef.current.rotation.y) * Math.min(1, dt * 3.5);
        groupRef.current.rotation.x += (targetPitch - groupRef.current.rotation.x) * Math.min(1, dt * 3.5);
      }

      // Subtle camera push-in during initial emergence
      const pushOffset = (1 - emergenceRef.current) * 0.48;
      state.camera.position.z = cameraZ + pushOffset;

      // Measure real frame timings and adapt DPR downward if hardware struggles
      const samples = frameWindowRef.current;
      samples.push(dtMs);
      if (samples.length > 90) samples.shift();

      frameCounterRef.current += 1;
      if (frameCounterRef.current % 15 === 0 && samples.length >= 20) {
        const sorted = [...samples].sort((a, b) => a - b);
        const avg = samples.reduce((acc, v) => acc + v, 0) / samples.length;
        const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];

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
          particleCount: formation.count,
          dpr: gl.getPixelRatio(),
          viewport: { width: size.width, height: size.height },
          fps: avg > 0 ? Number((1000 / avg).toFixed(1)) : 0,
          avgFrameMs: Number(avg.toFixed(2)),
          p95FrameMs: Number(p95.toFixed(2)),
          framesMeasured: frameCounterRef.current,
          emergence: Number(emergenceRef.current.toFixed(3)),
          reducedMotion: false,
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
        position={[0, 0.02, cameraZ]}
      />
      <group ref={groupRef}>
        <ParticleCloud
          formation={formation}
          emergenceRef={emergenceRef}
          timeRef={timeRef}
          referenceDistance={cameraZ}
          reducedMotion={reducedMotion}
          pointSizeScale={pointSizeScale}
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
  formation,
  tier,
  reducedMotion,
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
          <PortraitSimulation
            formation={formation}
            tier={tier}
            reducedMotion={reducedMotion}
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
