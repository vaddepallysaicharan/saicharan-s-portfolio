"use client";

import { closureShader } from "../lib/closureShader";
import { LUMINOUS_SPOT_GLSL } from "../lib/particleShader";
import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { CinematicController } from "../lib/cinematicController";
import { HANDOFF_TIMING } from "../lib/cinematicTimeline";
import type { ParticleFormation } from "../lib/formationTypes";
import {
  samplePortfolioInterfaceTargets,
  type InterfaceSampleTargets,
} from "../lib/interfaceTargetSampler";

export interface InterfaceAssemblyCanvasProps {
  active: boolean;
  cinematicFormation: ParticleFormation;
  controller: CinematicController;
  portfolioRootRef: RefObject<HTMLDivElement | null>;
  portraitFormation?: ParticleFormation;
  reducedMotion: boolean;
  forceCanvas2d?: boolean;
  onTargetsReady?: () => void;
}

const VERTEX_SHADER = /* glsl */ `

${closureShader}
attribute vec3 aTargetPos;
attribute vec4 aMeta; // x=lum, y=size, z=seed, w=group(0..5)
attribute float aCharOrder; // 0..1 progressive character order, or -1.0

uniform float uTimeline;
uniform float uFormationStart;
uniform float uFormationSpan;
uniform float uTime;
uniform float uDpr;
uniform float uAspect;
uniform float uViewportHeight;
uniform float uReducedMotion;

varying float vAlpha;

float ss(float e0, float e1, float x) {
  float t = clamp((x - e0) / max(0.0001, e1 - e0), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

void main() {
  float lum = aMeta.x;
  float sizeScale = aMeta.y;
  float seed = aMeta.z;
  float groupId = floor(aMeta.w + 0.5);

  // Normalized 0..1 progress across shared HANDOFF_TIMING span
  float p = clamp((uTimeline - uFormationStart) / max(0.1, uFormationSpan), 0.0, 1.0);
  float entryAlpha = ss(0.14, 0.24, p);
  float exitAlpha = 1.0 - ss(0.90, 1.00, p);

  float startP = 0.20;
  float endP = 0.55;
  float fadeStart = 0.48;
  float fadeEnd = 0.62;

  float stagger = aCharOrder >= 0.0 ? seed * 0.025 : seed * 0.075;

  if (groupId < 0.5) {
    if (aCharOrder >= 0.0) {
      startP = 0.20 + aCharOrder * 0.16;
      endP = startP + 0.14;
      fadeStart = 0.42 + aCharOrder * 0.08;
      fadeEnd = fadeStart + 0.12;
    } else {
      startP = 0.22;
      endP = 0.44;
      fadeStart = 0.44;
      fadeEnd = 0.58;
    }
  } else if (groupId < 1.5) {
    if (aCharOrder >= 0.0) {
      startP = 0.24 + aCharOrder * 0.22;
      endP = startP + 0.14;
      fadeStart = 0.34 + aCharOrder * 0.22;
      fadeEnd = fadeStart + 0.12;
    } else {
      startP = 0.22;
      endP = 0.42;
      fadeStart = 0.45;
      fadeEnd = 0.60;
    }
  } else if (groupId < 2.5) {
    if (aCharOrder >= 0.0) {
      startP = 0.38 + aCharOrder * 0.24;
      endP = startP + 0.14;
      fadeStart = 0.52 + aCharOrder * 0.24;
      fadeEnd = fadeStart + 0.12;
    } else {
      startP = 0.34;
      endP = 0.58;
      fadeStart = 0.62;
      fadeEnd = 0.78;
    }
  } else if (groupId < 3.5) {
    startP = 0.30;
    endP = 0.66;
    fadeStart = 0.68;
    fadeEnd = 0.85;
  } else if (groupId < 4.5) {
    startP = 0.24;
    endP = 0.72;
    fadeStart = 0.74;
    fadeEnd = 0.92;
  } else {
    startP = 0.20;
    endP = 0.84;
    fadeStart = 0.85;
    fadeEnd = 0.99;
  }

  float travel = ss(startP + stagger * 0.45, endP + stagger * 0.35, p);
  float handoffFade = 1.0 - ss(fadeStart, fadeEnd, p);

  // Phase A (112.0..113.1): compact central spark breathing gently
  vec3 corePos = closurePosition(seed, uAspect);

  // Curved spatial sweep arc while traveling toward UI target coordinates
  float arc = sin(travel * 3.14159265) * (1.0 - uReducedMotion * 0.85);
  float arcAng = seed * 12.56637 + travel * 2.2;
  vec3 arcOffset = vec3(
    cos(arcAng) * (0.09 + 0.14 * seed) * arc / max(0.7, uAspect),
    sin(arcAng * 0.8) * (0.09 + 0.14 * seed) * arc,
    sin(seed * 27.1 + travel * 3.14) * 0.18 * arc
  );

  vec3 pos = mix(corePos, aTargetPos, travel) + arcOffset;
  // Perspective slight depth pull so foreground target settles flat into clip screen plane
  float persp = 1.0 / (1.0 - clamp(pos.z, -0.45, 0.45) * (1.0 - travel) * 0.25);
  gl_Position = vec4(pos.x * persp, pos.y * persp, 0.0, 1.0);

  float heightScale = clamp(uViewportHeight / 900.0, 0.72, 1.35);
  float lockGlow = 1.0 + 0.26 * sin(clamp((travel - 0.65) / 0.35, 0.0, 1.0) * 3.14159265);
  float ptSize = mix(1.05, 2.75, clamp(sizeScale * 0.72, 0.0, 1.2)) * uDpr * heightScale * mix(1.18, 0.96, travel);
  gl_PointSize = clamp(ptSize, 1.0, 5.2);

  float visibleAlpha = clamp(lum * entryAlpha * exitAlpha * handoffFade * lockGlow, 0.0, 1.0);
  vAlpha = visibleAlpha;
}
`;

const FRAGMENT_SHADER = /* glsl */ `
precision mediump float;
varying float vAlpha;
${LUMINOUS_SPOT_GLSL}
void main() {
  if (vAlpha <= 0.008) discard;
  float core = 0.0;
  float spot = luminousSpot(gl_PointCoord, core);
  float alpha = clamp(spot * vAlpha, 0.0, 1.0);
  if (alpha <= 0.006) discard;
  gl_FragColor = vec4(vec3(min(1.0, 0.94 + core * 0.08)), alpha);
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("[InterfaceAssemblyCanvas] Shader compile error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function linkProgram(
  gl: WebGLRenderingContext,
  vsSource: string,
  fsSource: string
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const prog = gl.createProgram();
  if (!prog) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("[InterfaceAssemblyCanvas] Program link error:", gl.getProgramInfoLog(prog));
    gl.deleteProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return prog;
}

/**
 * Full-screen fixed WebGL particle assembler that takes over seamlessly during natural intro
 * completion (`112.0s -> 119.5s`), organizing converged particles into measured Comfortaa glyphs,
 * navigation chrome, action pills, and enlarged hero portrait before crossfading into live HTML.
 */
export function InterfaceAssemblyCanvas({
  active,
  cinematicFormation,
  controller,
  portfolioRootRef,
  portraitFormation,
  reducedMotion,
  forceCanvas2d = false,
  onTargetsReady,
}: InterfaceAssemblyCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [targets, setTargets] = useState<InterfaceSampleTargets | null>(null);
  const [rendererMode, setRendererMode] = useState<"webgl" | "canvas2d">(() => {
    if (forceCanvas2d) return "canvas2d";
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("fallback") === "canvas2d") {
      return "canvas2d";
    }
    return "webgl";
  });
  const timelineRef = useRef<number>(controller.getSnapshot().timelineSec);

  useEffect(() => {
    return controller.subscribe((snap) => {
      timelineRef.current = snap.timelineSec;
    });
  }, [controller]);

  // Sample measured DOM + Comfortaa typography targets as soon as fonts & layout are ready
  useEffect(() => {
    if (!active || reducedMotion) return;
    let cancelled = false;
    let timer = 0;

    const measure = async () => {
      try {
        if ("fonts" in document && document.fonts.status !== "loaded") {
          await document.fonts.ready;
        }
      } catch {
        // Ignore font readiness failure and measure immediately
      }
      if (cancelled) return;
      const runSample = () => {
        if (cancelled) return;
        const rootEl = portfolioRootRef.current;
        if (!rootEl) return;
        const isMobile = window.innerWidth < 768;
        const sampled = samplePortfolioInterfaceTargets(
          rootEl,
          cinematicFormation,
          portraitFormation,
          isMobile
        );
        if (!cancelled) {
          setTargets(sampled);
          if (!sampled.valid) {
            timer = window.setTimeout(measure, 120);
          }
        }
      };
      if (document.fonts?.status === "loaded") {
        runSample();
      } else {
        requestAnimationFrame(runSample);
      }
    };

    measure();

    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(measure, 160);
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, [active, cinematicFormation, portfolioRootRef, portraitFormation, reducedMotion]);

  // Upload sampled targets once and drive 60fps shader interpolation off controller timeline
  useEffect(() => {
    if (!active || !targets?.valid || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const formationStart = HANDOFF_TIMING.pageFormationStart;
    const formationSpan = Math.max(
      0.1,
      HANDOFF_TIMING.totalDuration - HANDOFF_TIMING.pageFormationStart
    );

    let gl: WebGLRenderingContext | null = null;
    if (rendererMode === "webgl") {
      gl =
        (canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }) as WebGLRenderingContext | null) ||
        (canvas.getContext("webgl", {
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }) as WebGLRenderingContext | null);
      if (!gl) {
        setRendererMode("canvas2d");
        return;
      }
    }

    let ctx2d: CanvasRenderingContext2D | null = null;
    let prog: WebGLProgram | null = null;

    let targetBuf: WebGLBuffer | null = null;
    let metaBuf: WebGLBuffer | null = null;
    let charOrderBuf: WebGLBuffer | null = null;

    if (gl) {
      prog = linkProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);
      if (!prog) {
        // Fresh canvas element required before acquiring a 2D context
        setRendererMode("canvas2d");
        return;
      }

      targetBuf = gl.createBuffer();
      metaBuf = gl.createBuffer();
      charOrderBuf = gl.createBuffer();

      gl.bindBuffer(gl.ARRAY_BUFFER, targetBuf);
      gl.bufferData(gl.ARRAY_BUFFER, targets.targetPositions, gl.STATIC_DRAW);

      gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
      gl.bufferData(gl.ARRAY_BUFFER, targets.meta, gl.STATIC_DRAW);

      gl.bindBuffer(gl.ARRAY_BUFFER, charOrderBuf);
      gl.bufferData(gl.ARRAY_BUFFER, targets.charOrder, gl.STATIC_DRAW);

      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
    } else {
      ctx2d = canvas.getContext("2d");
    }

    let rafId = 0;
    let stopped = false;
    let readyNotified = false;
    let slowFrames = 0;
    let lastDrawMs = performance.now();
    const onContextLost = (event: Event) => { event.preventDefault(); setRendererMode("canvas2d"); };
    canvas.addEventListener("webglcontextlost", onContextLost);
    const startMs = performance.now();

    const draw = () => {
      const nowMs = performance.now();
      const frameDeltaMs = nowMs - lastDrawMs;
      lastDrawMs = nowMs;
      if (gl && prog) {
        if (frameDeltaMs > 65) {
          slowFrames++;
          if (slowFrames >= 6) {
            stopped = true;
            setRendererMode("canvas2d");
            return;
          }
        } else {
          slowFrames = 0;
        }
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, canvas.clientWidth);
      const ch = Math.max(1, canvas.clientHeight);
      const w = Math.floor(cw * dpr);
      const h = Math.floor(ch * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const tl = timelineRef.current;
      const simTime = (performance.now() - startMs) / 1000;

      if (gl && prog) {
        gl.viewport(0, 0, w, h);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(prog);

        const aTarget = gl.getAttribLocation(prog, "aTargetPos");
        const aMetaLoc = gl.getAttribLocation(prog, "aMeta");
        const aCharLoc = gl.getAttribLocation(prog, "aCharOrder");

        gl.bindBuffer(gl.ARRAY_BUFFER, targetBuf);
        gl.enableVertexAttribArray(aTarget);
        gl.vertexAttribPointer(aTarget, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
        gl.enableVertexAttribArray(aMetaLoc);
        gl.vertexAttribPointer(aMetaLoc, 4, gl.FLOAT, false, 0, 0);

        if (aCharLoc >= 0) {
          gl.bindBuffer(gl.ARRAY_BUFFER, charOrderBuf);
          gl.enableVertexAttribArray(aCharLoc);
          gl.vertexAttribPointer(aCharLoc, 1, gl.FLOAT, false, 0, 0);
        }

        gl.uniform1f(gl.getUniformLocation(prog, "uTimeline"), tl);
        gl.uniform1f(gl.getUniformLocation(prog, "uFormationStart"), formationStart);
        gl.uniform1f(gl.getUniformLocation(prog, "uFormationSpan"), formationSpan);
        gl.uniform1f(gl.getUniformLocation(prog, "uTime"), simTime);
        gl.uniform1f(gl.getUniformLocation(prog, "uDpr"), dpr);
        gl.uniform1f(gl.getUniformLocation(prog, "uAspect"), cw / Math.max(1, ch));
        gl.uniform1f(gl.getUniformLocation(prog, "uViewportHeight"), h);
        gl.uniform1f(gl.getUniformLocation(prog, "uReducedMotion"), 0.0);

        gl.drawArrays(gl.POINTS, 0, targets.particleCount);

        gl.disableVertexAttribArray(aTarget);
        gl.disableVertexAttribArray(aMetaLoc);
        if (aCharLoc >= 0) gl.disableVertexAttribArray(aCharLoc);
      } else if (ctx2d) {
        ctx2d.clearRect(0, 0, w, h);
        ctx2d.save();
        ctx2d.scale(dpr, dpr);
        const p = Math.max(0, Math.min(1, (tl - formationStart) / formationSpan));
        const entryA = Math.max(0, Math.min(1, (p - 0.12) / 0.14));
        const exitA = Math.max(0, Math.min(1, 1 - (p - 0.88) / 0.12));
        const alphaScale = entryA * exitA;

        for (let i = 0; i < targets.particleCount; i += 2) {
          const i3 = i * 3;
          const i4 = i * 4;
          const cOrder = targets.charOrder[i];
          const startP = cOrder >= 0 ? 0.22 + cOrder * 0.22 : 0.24;
          const endP = startP + 0.36;
          const tRaw = Math.max(0, Math.min(1, (p - startP) / Math.max(0.05, endP - startP)));
          const eased = tRaw * tRaw * (3 - 2 * tRaw);
          const sx = (targets.seedPositions[i3] * 0.5 + 0.5) * cw;
          const sy = (0.5 - targets.seedPositions[i3 + 1] * 0.5) * ch;
          const tx = (targets.targetPositions[i3] * 0.5 + 0.5) * cw;
          const ty = (0.5 - targets.targetPositions[i3 + 1] * 0.5) * ch;
          const px = sx + (tx - sx) * eased;
          const py = sy + (ty - sy) * eased;
          const a = Math.min(1, targets.meta[i4] * alphaScale * 1.15);
          if (a < 0.04) continue;
          ctx2d.fillStyle = `rgba(248,250,255,${a.toFixed(2)})`;
          ctx2d.fillRect(px, py, 1.5, 1.5);
        }
        ctx2d.restore();
      }

      if (!readyNotified && (gl && prog || ctx2d)) { readyNotified = true; onTargetsReady?.(); }
      if (!stopped) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      stopped = true;
      canvas.removeEventListener("webglcontextlost", onContextLost);
      cancelAnimationFrame(rafId);
      if (gl) {
        if (targetBuf) gl.deleteBuffer(targetBuf);
        if (metaBuf) gl.deleteBuffer(metaBuf);
        if (charOrderBuf) gl.deleteBuffer(charOrderBuf);
        if (prog) gl.deleteProgram(prog);
      }
    };
  }, [active, targets, reducedMotion, rendererMode, onTargetsReady]);

  if (!active || reducedMotion) return null;

  return (
    <canvas
      key={rendererMode}
      ref={canvasRef}
      className="interface-assembly-canvas"
      aria-hidden="true"
    />
  );
}
