"use client";

import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { Group } from "three";
import type {
  IntroPhase,
  ParticleFormation,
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
  introTime: number;
  introProgress: number;
  introPhase: IntroPhase;
  introCompleted: boolean;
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
  voidFormation: ParticleFormation;
  bundle: SceneFormationsBundle | null;
  tier: QualityTier;
  reducedMotion: boolean;
  introCompleted: boolean;
  introTimeSharedRef: React.RefObject<number>;
  skipRequestedRef: React.RefObject<boolean>;
  targetProgressRef: React.RefObject<number>;
  introOverlayRef: React.RefObject<HTMLDivElement | null>;
  typographyRef: React.RefObject<HTMLDivElement | null>;
  onIntroComplete: () => void;
  onWebGLFailure: () => void;
}

const FOV_DEG = 40;
const FOV_RAD = (FOV_DEG * Math.PI) / 180;
const INTRO_DURATION = 12.0;
const REDUCED_MOTION_INTRO_DURATION = 2.0;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function introPhaseAtTime(seconds: number): IntroPhase {
  if (seconds < 3.0) return "void";
  if (seconds < 4.5) return "introduction";
  if (seconds < 6.5) return "convergence";
  if (seconds < 10.0) return "formation";
  return "revealed";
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
  voidFormation: ParticleFormation;
  bundle: SceneFormationsBundle | null;
  tier: QualityTier;
  reducedMotion: boolean;
  introCompleted: boolean;
  introTimeSharedRef: React.RefObject<number>;
  skipRequestedRef: React.RefObject<boolean>;
  targetProgressRef: React.RefObject<number>;
  introOverlayRef: React.RefObject<HTMLDivElement | null>;
  typographyRef: React.RefObject<HTMLDivElement | null>;
  onIntroComplete: () => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

function CinematicSimulation({
  voidFormation,
  bundle,
  tier,
  reducedMotion,
  introCompleted,
  introTimeSharedRef,
  skipRequestedRef,
  targetProgressRef,
  introOverlayRef,
  typographyRef,
  onIntroComplete,
  onContextLost,
  onContextRestored,
}: SimulationProps) {
  const { size, gl, invalidate, setDpr } = useThree();
  const groupRef = useRef<Group>(null);
  const timeRef = useRef(0);
  const introTimeRef = introTimeSharedRef;
  const introProgressRef = useRef(0);
  const rmElapsedRef = useRef(0);
  const completedNotifiedRef = useRef(introCompleted);
  const progressRef = useRef(0);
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
    if (reducedMotion && introCompleted) {
      introTimeRef.current = INTRO_DURATION;
      introProgressRef.current = 1;

      const syncStaticPose = () => {
        const p = targetProgressRef.current;
        progressRef.current = p;
        const mindBlend = smoothstep(0.25, 0.85, p);
        if (groupRef.current) {
          groupRef.current.rotation.set(0, 0, 0);
          groupRef.current.position.y = (aspect < 1 ? 0.2 : 0.03) * mindBlend;
          groupRef.current.position.x = (aspect >= 1 ? 0.08 : 0) * mindBlend;
        }
        if (introOverlayRef.current) {
          introOverlayRef.current.style.setProperty("--intro-text-opacity", "0");
          introOverlayRef.current.style.setProperty("--skip-opacity", "0");
          introOverlayRef.current.style.setProperty(
            "--scroll-cue-opacity",
            (1 - smoothstep(0.01, 0.05, p)).toFixed(3)
          );
        }
        if (typographyRef.current) {
          const reveal = smoothstep(0.85, 0.95, p);
          typographyRef.current.style.setProperty("--mind-reveal", reveal.toFixed(3));
        }
        invalidate();
        window.__BTC_PERF__ = {
          backend: gl.capabilities.isWebGL2 ? "webgl2" : "webgl",
          tier: tier.name,
          particleCount: voidFormation.count,
          filamentSegments: bundle?.filaments.segmentCount ?? 0,
          drawCalls: bundle ? 2 : 1,
          dpr: gl.getPixelRatio(),
          viewport: { width: size.width, height: size.height },
          fps: 0,
          avgFrameMs: 0,
          p95FrameMs: 0,
          framesMeasured: 1,
          introTime: INTRO_DURATION,
          introProgress: 1,
          introPhase: "revealed",
          introCompleted: true,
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
    bundle,
    gl,
    introCompleted,
    introOverlayRef,
    introTimeRef,
    invalidate,
    reducedMotion,
    size.height,
    size.width,
    targetProgressRef,
    tier.name,
    typographyRef,
    voidFormation.count,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, Math.max(0.001, delta));
    const dtMs = delta * 1000;
    const targetP = targetProgressRef.current;

    // Gentle reduced-motion intro (short text reveal -> direct settled portrait)
    if (reducedMotion) {
      if (!completedNotifiedRef.current) {
        rmElapsedRef.current += dt;
        const shouldFinish =
          Boolean(bundle) &&
          (rmElapsedRef.current >= REDUCED_MOTION_INTRO_DURATION ||
            skipRequestedRef.current ||
            targetP > 0.035);

        if (shouldFinish) {
          introTimeRef.current = INTRO_DURATION;
          introProgressRef.current = 1;
          completedNotifiedRef.current = true;
          onIntroComplete();
        } else {
          const rmT = rmElapsedRef.current;
          // Short, gentle cross-fade directly into static portrait without prolonged floating
          introTimeRef.current = bundle ? (rmT >= 0.85 ? 11.2 : 0.2) : 0.2;
          introProgressRef.current = bundle ? smoothstep(0.85, 1.85, rmT) : 0;

          if (introOverlayRef.current) {
            const textOp =
              smoothstep(0.05, 0.35, rmT) * (1 - smoothstep(1.35, 1.85, rmT));
            introOverlayRef.current.style.setProperty(
              "--intro-text-opacity",
              textOp.toFixed(3)
            );
            introOverlayRef.current.style.setProperty("--skip-opacity", "1");
            introOverlayRef.current.style.setProperty("--scroll-cue-opacity", "0");
          }

          window.__BTC_PERF__ = {
            backend: gl.capabilities.isWebGL2 ? "webgl2" : "webgl",
            tier: tier.name,
            particleCount: voidFormation.count,
            filamentSegments: bundle?.filaments.segmentCount ?? 0,
            drawCalls: bundle ? 2 : 1,
            dpr: gl.getPixelRatio(),
            viewport: { width: size.width, height: size.height },
            fps: 0,
            avgFrameMs: 0,
            p95FrameMs: 0,
            framesMeasured: 1,
            introTime: Number(rmT.toFixed(2)),
            introProgress: Number(introProgressRef.current.toFixed(3)),
            introPhase: rmT < 0.85 ? "introduction" : "formation",
            introCompleted: false,
            scrollProgress: Number(targetP.toFixed(3)),
            phase: phaseAtProgress(targetP),
            reducedMotion: true,
          };
        }
      }

      const p = targetP;
      progressRef.current = p;
      const mindBlend = smoothstep(0.25, 0.85, p);
      state.camera.position.z =
        portraitCamZ + (mindCamZ - portraitCamZ) * mindBlend;
      return;
    }

    // Standard full-motion coordinated timeline
    timeRef.current += dt;

    if (!completedNotifiedRef.current) {
      const fastComplete = skipRequestedRef.current || targetP > 0.035;
      const rate = fastComplete ? 18.0 : 1.0;
      const nextIntro = introTimeRef.current + dt * rate;

      // Never advance into convergence until worker formation targets are ready
      if (!bundle) {
        introTimeRef.current = Math.min(2.8, nextIntro);
      } else {
        introTimeRef.current = Math.min(INTRO_DURATION, nextIntro);
      }

      introProgressRef.current = Math.min(1, introTimeRef.current / INTRO_DURATION);

      if (bundle && introTimeRef.current >= INTRO_DURATION) {
        introProgressRef.current = 1;
        completedNotifiedRef.current = true;
        onIntroComplete();
      }
    } else {
      introTimeRef.current = INTRO_DURATION;
      introProgressRef.current = 1;
    }

    // Smoothly scrub Scene 1 <-> Scene 2 scroll progress (never resets intro!)
    progressRef.current += (targetP - progressRef.current) * Math.min(1, dt * 8.5);
    if (Math.abs(targetP - progressRef.current) < 0.0004) {
      progressRef.current = targetP;
    }

    const p = progressRef.current;
    const introT = introTimeRef.current;
    const mindBlend = smoothstep(0.25, 0.85, p);
    const flowPullback = Math.sin(smoothstep(0.16, 0.82, p) * Math.PI) * 0.58;
    const voidGlide = (1 - smoothstep(1.5, 10.6, introT)) * 0.55;

    state.camera.position.z =
      portraitCamZ + (mindCamZ - portraitCamZ) * mindBlend + flowPullback + voidGlide;

    if (groupRef.current) {
      const settleWeight = smoothstep(5.5, 10.8, introT);
      const voidDriftYaw = Math.sin(timeRef.current * 0.16) * 0.035 * (1 - settleWeight);
      const flowArc = Math.sin(smoothstep(0.2, 0.82, p) * Math.PI) * 0.09;
      const ambientYaw =
        Math.sin(timeRef.current * 0.32) * (0.042 + 0.025 * mindBlend) * settleWeight;
      const ambientPitch = Math.cos(timeRef.current * 0.24) * 0.016 * settleWeight;
      const targetYaw =
        voidDriftYaw +
        ambientYaw +
        flowArc +
        pointerRef.current.x * (0.03 + 0.032 * settleWeight);
      const targetPitch =
        ambientPitch + pointerRef.current.y * (0.014 + 0.014 * settleWeight);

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

    // Drive intro dialogue ("I am Saicharan."), Skip button, and Scroll Cue cleanly outside React
    if (introOverlayRef.current) {
      const scrollHide = 1 - smoothstep(0.015, 0.055, p);
      const dialogueOpacity = completedNotifiedRef.current
        ? 0
        : smoothstep(2.9, 3.65, introT) *
          (1 - smoothstep(4.95, 6.15, introT)) *
          scrollHide;
      const skipOpacity = completedNotifiedRef.current
        ? 0
        : smoothstep(0.5, 1.1, introT) *
          (1 - smoothstep(10.2, 11.0, introT)) *
          scrollHide;
      const cueOpacity =
        smoothstep(10.6, 11.6, introT) * (1 - smoothstep(0.01, 0.06, p));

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
      const reveal = smoothstep(0.85, 0.96, p);
      typographyRef.current.style.setProperty("--mind-reveal", reveal.toFixed(3));
    }

    // Frame timing telemetry & adaptive DPR guard
    const samples = frameWindowRef.current;
    samples.push(dtMs);
    if (samples.length > 90) samples.shift();

    frameCounterRef.current += 1;
    if (frameCounterRef.current % 10 === 0 || frameCounterRef.current === 2) {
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
        fps: avg > 0 ? Number((1000 / avg).toFixed(1)) : 0,
        avgFrameMs: Number(avg.toFixed(2)),
        p95FrameMs: Number(p95.toFixed(2)),
        framesMeasured: frameCounterRef.current,
        introTime: Number(introT.toFixed(2)),
        introProgress: Number(introProgressRef.current.toFixed(3)),
        introPhase: introPhaseAtTime(introT),
        introCompleted: completedNotifiedRef.current,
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
        position={[0, 0.02, portraitCamZ + 0.55]}
      />
      <group ref={groupRef}>
        <ParticleCloud
          voidFormation={voidFormation}
          portraitFormation={bundle?.portrait}
          mindFormation={bundle?.mind}
          introTimeRef={introTimeRef}
          introProgressRef={introProgressRef}
          progressRef={progressRef}
          timeRef={timeRef}
          referenceDistance={portraitCamZ}
          reducedMotion={reducedMotion}
          pointSizeScale={pointSizeScale}
        />
        {bundle && (
          <NeuralFilaments
            filaments={bundle.filaments}
            progressRef={progressRef}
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
  introTimeSharedRef,
  skipRequestedRef,
  targetProgressRef,
  introOverlayRef,
  typographyRef,
  onIntroComplete,
  onWebGLFailure,
}: PortraitSceneProps) {
  const [contextLost, setContextLost] = useState(false);

  return (
    <WebGLErrorBoundary onFailure={onWebGLFailure}>
      {!contextLost && (
        <Canvas
          className="stage-canvas"
          frameloop={reducedMotion && introCompleted ? "demand" : "always"}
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
            introTimeSharedRef={introTimeSharedRef}
            skipRequestedRef={skipRequestedRef}
            targetProgressRef={targetProgressRef}
            introOverlayRef={introOverlayRef}
            typographyRef={typographyRef}
            onIntroComplete={onIntroComplete}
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
