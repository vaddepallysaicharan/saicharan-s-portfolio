"use client";

import { useEffect, useRef, useState } from "react";
import type { ProjectSculptureKind } from "../config/portfolioContent";
import {
  buildAllProjectFormations,
  snapshotCurrentMorphState,
} from "../lib/projectSculptureBuilder";
import { LUMINOUS_SPOT_GLSL } from "../lib/particleShader";

export interface ProjectSculptureCanvasProps {
  projectKind: ProjectSculptureKind;
  sculptureLabel: string;
  reducedMotion: boolean;
}

const LINE_VERTEX_SHADER = `
  attribute vec3 aFromPos;
  attribute vec3 aToPos;
  attribute float aFromAlpha;
  attribute float aToAlpha;
  uniform mat4 uViewProj;
  uniform float uMorphT;

  varying float vAlpha;

  void main() {
    float eased = uMorphT * uMorphT * (3.0 - 2.0 * uMorphT);
    vec3 pos = mix(aFromPos, aToPos, eased);
    // Restrain filament intensity gently mid-transition while particle cloud swirls
    float bridgeDip = 1.0 - sin(eased * 3.14159265) * 0.72;
    vAlpha = mix(aFromAlpha, aToAlpha, eased) * bridgeDip;
    gl_Position = uViewProj * vec4(pos, 1.0);
  }
`;

const LINE_FRAGMENT_SHADER = `
  precision mediump float;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;
    gl_FragColor = vec4(0.86, 0.86, 0.86, clamp(vAlpha, 0.0, 0.78));
  }
`;

const PARTICLE_VERTEX_SHADER = `
  attribute vec3 aFromPos;
  attribute vec3 aToPos;
  attribute vec4 aFromMeta;
  attribute vec4 aToMeta;

  uniform mat4 uViewProj;
  uniform float uMorphT;
  uniform float uTime;
  uniform float uDpr;
  uniform float uViewportHeight;
  uniform float uReducedMotion;

  varying float vAlpha;
  varying float vTone;

  void main() {
    float seed = aFromMeta.z;
    float delay = seed * 0.22;
    float span = 1.0 - delay;
    float raw = clamp((uMorphT - delay) / max(0.01, span), 0.0, 1.0);
    float eased = raw * raw * (3.0 - 2.0 * raw);

    vec3 d = aToPos - aFromPos;
    float arc = sin(eased * 3.14159265);
    float swirlSign = seed < 0.5 ? 1.0 : -1.0;
    float swirlAmp = (0.16 + 0.14 * seed) * arc * swirlSign;
    float radialLift = (seed - 0.5) * 0.28 * arc;

    vec3 basePos = vec3(
      aFromPos.x + d.x * eased - d.z * swirlAmp,
      aFromPos.y + d.y * eased + radialLift,
      aFromPos.z + d.z * eased + d.x * swirlAmp
    );

    float motionScale = mix(1.0, 0.0, uReducedMotion);
    float phase = seed * 6.28318;
    vec3 microDrift = vec3(
      sin(uTime * 0.85 + phase) * 0.0018,
      cos(uTime * 0.72 + phase * 1.3) * 0.0018,
      sin(uTime * 0.78 - phase) * 0.0018
    ) * motionScale;

    vec4 meta = mix(aFromMeta, aToMeta, eased);
    vec4 clip = uViewProj * vec4(basePos + microDrift, 1.0);
    gl_Position = clip;

    float invW = 1.0 / max(0.35, clip.w);
    float shimmer = mix(0.88 + 0.12 * sin(uTime * 1.45 + phase), 1.0, uReducedMotion);
    float signal = smoothstep(0.82, 1.0, sin(basePos.x * 5.1 + basePos.y * 2.3 - uTime * 1.8));
    shimmer += signal * smoothstep(0.64, 0.86, meta.w) * 0.23 * motionScale;
    float morphScale = 1.0 + 0.22 * arc;
    float ptSize = meta.y * (2.1 + 1.5 * meta.x) * morphScale * (uViewportHeight / 580.0) * sqrt(invW * 4.0) * uDpr;

    gl_PointSize = clamp(ptSize, 1.05 * uDpr, 5.4 * uDpr);
    vAlpha = clamp(meta.x * shimmer * (0.64 + 0.36 * invW * 3.8), 0.0, 1.0);
    vTone = 0.80 + 0.20 * meta.x;
  }
`;

const PARTICLE_FRAGMENT_SHADER = `
  precision mediump float;
  varying float vAlpha;
  varying float vTone;
  ${LUMINOUS_SPOT_GLSL}
  void main() {
    float core = 0.0;
    float spot = luminousSpot(gl_PointCoord, core);
    float a = min(1.0, spot * pow(clamp(vAlpha, 0.0, 1.0), 0.78) * 1.14);
    if (a < 0.01) discard;
    float c = min(1.0, vTone + core * 0.26);
    gl_FragColor = vec4(c, c, c, min(1.0, a));
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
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
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function buildViewProj(
  eyeX: number,
  eyeY: number,
  eyeZ: number,
  aspect: number,
  out: Float32Array
) {
  let fx = -eyeX;
  let fy = -eyeY;
  let fz = -eyeZ;
  const fLen = Math.hypot(fx, fy, fz) || 1;
  fx /= fLen;
  fy /= fLen;
  fz /= fLen;

  let sx = -fz;
  let sz = fx;
  const sLen = Math.hypot(sx, sz) || 1;
  sx /= sLen;
  sz /= sLen;

  const ux = -sz * fy;
  const uy = sz * fx - sx * fz;
  const uz = sx * fy;

  const tx = -(sx * eyeX + sz * eyeZ);
  const ty = -(ux * eyeX + uy * eyeY + uz * eyeZ);
  const tz = fx * eyeX + fy * eyeY + fz * eyeZ;

  const fScale = 1.0 / Math.tan(0.62 * 0.5);
  const p0 = fScale / Math.max(0.25, aspect);
  const p5 = fScale;
  const near = 0.2;
  const far = 20.0;
  const nf = 1.0 / (near - far);
  const p10 = (far + near) * nf;
  const p14 = 2 * far * near * nf;

  out[0] = p0 * sx;
  out[1] = p5 * ux;
  out[2] = -p10 * fx;
  out[3] = fx;

  out[4] = 0;
  out[5] = p5 * uy;
  out[6] = -p10 * fy;
  out[7] = fy;

  out[8] = p0 * sz;
  out[9] = p5 * uz;
  out[10] = -p10 * fz;
  out[11] = fz;

  out[12] = p0 * tx;
  out[13] = p5 * ty;
  out[14] = p10 * tz + p14;
  out[15] = -tz;
}

function projectToScreen(
  m: Float32Array,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number
) {
  const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
  const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
  const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
  if (cw <= 0.1) return { x: 0, y: 0, visible: false };
  return {
    x: ((cx / cw) * 0.5 + 0.5) * width,
    y: (-(cy / cw) * 0.5 + 0.5) * height,
    visible: true,
  };
}

/**
 * Shared persistent WebGL particle renderer (with monochrome Canvas2D & reduced-motion fallback)
 * that continuously morphs one particle pool across all five verified projects.
 * Interrupting an active transition snapshots the current GPU-equivalent positions into aFrom.
 */
export function ProjectSculptureCanvas({
  projectKind,
  sculptureLabel,
  reducedMotion,
}: ProjectSculptureCanvasProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [forceCanvasFallback, setForceCanvasFallback] = useState(false);

  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [renderMode, setRenderMode] = useState<"webgl" | "canvas2d">("webgl");
  const [visibleInViewport, setVisibleInViewport] = useState(true);

  useEffect(() => {
    const checkSize = () => setIsMobileViewport(window.innerWidth < 768);
    checkSize();
    window.addEventListener("resize", checkSize, { passive: true });
    return () => window.removeEventListener("resize", checkSize);
  }, []);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (entries) => setVisibleInViewport(entries[0]?.isIntersecting ?? true),
      { rootMargin: "140px 0px" }
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  const [formations, setFormations] = useState<ReturnType<typeof buildAllProjectFormations> | null>(null);
  useEffect(() => {
    const mobile = window.innerWidth < 768;
    if (mobile !== isMobileViewport) return;
    const fallback = () => setFormations(buildAllProjectFormations(mobile));
    try {
      const worker = new Worker(new URL("../lib/projectSculptureWorker.ts", import.meta.url));
      worker.onmessage = ({ data }) => { setFormations(data); worker.terminate(); };
      worker.onerror = () => { worker.terminate(); fallback(); };
      worker.postMessage(mobile);
      return () => worker.terminate();
    } catch {
      fallback();
    }
  }, [isMobileViewport]);

  const transitionTriggerRef = useRef<
    ((nextKind: ProjectSculptureKind) => void) | null
  >(null);
  const stateRef = useRef({
    projectKind,
    reducedMotion,
    visibleInViewport: true,
  });
  const wakeLoopRef = useRef<(() => void) | null>(null);
  const staticRedrawRef = useRef<(() => void) | null>(null);

  // Notify transition handler when projectKind changes without tearing down WebGL context
  useEffect(() => {
    const prevKind = stateRef.current.projectKind;
    stateRef.current = { projectKind, reducedMotion, visibleInViewport };
    if (prevKind !== projectKind) {
      transitionTriggerRef.current?.(projectKind);
    }
    if (visibleInViewport && !reducedMotion) {
      wakeLoopRef.current?.();
    } else {
      staticRedrawRef.current?.();
    }
  }, [projectKind, reducedMotion, visibleInViewport]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage || !formations) return;

    const forceFallback = forceCanvasFallback || new URLSearchParams(window.location.search).get("fallback") === "canvas2d";

    let gl: WebGLRenderingContext | null = null;
    if (!forceFallback) {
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
    }

    const useWebGL = gl !== null;
    const modeTimeout = window.setTimeout(() => {
      setRenderMode(useWebGL ? "webgl" : "canvas2d");
    }, 0);

    const startFormation = formations[stateRef.current.projectKind];
    const pCount = startFormation.particleCount;
    const lCount = startFormation.lineVertexCount;

    // Persistent mutable CPU staging buffers (allocated once per viewport tier)
    const fromPos = new Float32Array(startFormation.positions);
    const fromMeta = new Float32Array(startFormation.meta);
    const toPos = new Float32Array(startFormation.positions);
    const toMeta = new Float32Array(startFormation.meta);
    const snapPos = new Float32Array(pCount * 3);
    const snapMeta = new Float32Array(pCount * 4);

    const fromLinePos = new Float32Array(startFormation.linePositions);
    const fromLineAlpha = new Float32Array(startFormation.lineAlphas);
    const toLinePos = new Float32Array(startFormation.linePositions);
    const toLineAlpha = new Float32Array(startFormation.lineAlphas);

    let morphT = 1.0;
    const MORPH_DURATION_SEC = 0.92;
    let simTime = 0;

    let ctx2d: CanvasRenderingContext2D | null = null;
    let lineProg: WebGLProgram | null = null;
    let partProg: WebGLProgram | null = null;

    let fromPosBuf: WebGLBuffer | null = null;
    let toPosBuf: WebGLBuffer | null = null;
    let fromMetaBuf: WebGLBuffer | null = null;
    let toMetaBuf: WebGLBuffer | null = null;
    let lineFromPosBuf: WebGLBuffer | null = null;
    let lineToPosBuf: WebGLBuffer | null = null;
    let lineFromAlphaBuf: WebGLBuffer | null = null;
    let lineToAlphaBuf: WebGLBuffer | null = null;

    if (useWebGL && gl) {
      lineProg = linkProgram(gl, LINE_VERTEX_SHADER, LINE_FRAGMENT_SHADER);
      partProg = linkProgram(
        gl,
        PARTICLE_VERTEX_SHADER,
        PARTICLE_FRAGMENT_SHADER
      );
      if (!lineProg || !partProg) { if (lineProg) gl.deleteProgram(lineProg); if (partProg) gl.deleteProgram(partProg); window.clearTimeout(modeTimeout); setForceCanvasFallback(true); return; }


      fromPosBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, fromPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, fromPos, gl.DYNAMIC_DRAW);

      toPosBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, toPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, toPos, gl.DYNAMIC_DRAW);

      fromMetaBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, fromMetaBuf);
      gl.bufferData(gl.ARRAY_BUFFER, fromMeta, gl.DYNAMIC_DRAW);

      toMetaBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, toMetaBuf);
      gl.bufferData(gl.ARRAY_BUFFER, toMeta, gl.DYNAMIC_DRAW);

      lineFromPosBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lineFromPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, fromLinePos, gl.DYNAMIC_DRAW);

      lineToPosBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lineToPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, toLinePos, gl.DYNAMIC_DRAW);

      lineFromAlphaBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lineFromAlphaBuf);
      gl.bufferData(gl.ARRAY_BUFFER, fromLineAlpha, gl.DYNAMIC_DRAW);

      lineToAlphaBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lineToAlphaBuf);
      gl.bufferData(gl.ARRAY_BUFFER, toLineAlpha, gl.DYNAMIC_DRAW);

      gl.enable(gl.BLEND);
      const ext = gl.getExtension("EXT_blend_minmax");
      if (ext && typeof ext.MAX_EXT === "number") {
        gl.blendEquation(ext.MAX_EXT);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      } else {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }
      gl.clearColor(0, 0, 0, 0);
    } else {
      ctx2d = canvas.getContext("2d");
    }

    // Fine pointer parallax
    const finePointer =
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: fine)").matches;
    let targetPtrX = 0;
    let targetPtrY = 0;
    let curPtrX = 0;
    let curPtrY = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (!finePointer || stateRef.current.reducedMotion) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetPtrX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetPtrY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onPointerLeave = () => {
      targetPtrX = 0;
      targetPtrY = 0;
    };
    stage.addEventListener("pointermove", onPointerMove, { passive: true });
    stage.addEventListener("pointerleave", onPointerLeave, { passive: true });

    transitionTriggerRef.current = (nextKind: ProjectSculptureKind) => {
      const next = formations[nextKind];
      if (!next) return;

      // Capture exact live particle state mid-transition so switching never jumps back
      snapshotCurrentMorphState(
        fromPos,
        fromMeta,
        toPos,
        toMeta,
        morphT,
        snapPos,
        snapMeta
      );
      fromPos.set(snapPos);
      fromMeta.set(snapMeta);
      toPos.set(next.positions);
      toMeta.set(next.meta);

      // Snapshot line endpoints linearly
      const lEased = morphT * morphT * (3 - 2 * morphT);
      for (let i = 0; i < fromLinePos.length; i++) {
        fromLinePos[i] = fromLinePos[i] + (toLinePos[i] - fromLinePos[i]) * lEased;
      }
      for (let i = 0; i < fromLineAlpha.length; i++) {
        fromLineAlpha[i] =
          fromLineAlpha[i] + (toLineAlpha[i] - fromLineAlpha[i]) * lEased;
      }
      toLinePos.set(next.linePositions);
      toLineAlpha.set(next.lineAlphas);

      morphT = stateRef.current.reducedMotion ? 1.0 : 0.0;

      if (useWebGL && gl) {
        gl.bindBuffer(gl.ARRAY_BUFFER, fromPosBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, fromPos);
        gl.bindBuffer(gl.ARRAY_BUFFER, toPosBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, toPos);
        gl.bindBuffer(gl.ARRAY_BUFFER, fromMetaBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, fromMeta);
        gl.bindBuffer(gl.ARRAY_BUFFER, toMetaBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, toMeta);

        gl.bindBuffer(gl.ARRAY_BUFFER, lineFromPosBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, fromLinePos);
        gl.bindBuffer(gl.ARRAY_BUFFER, lineToPosBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, toLinePos);
        gl.bindBuffer(gl.ARRAY_BUFFER, lineFromAlphaBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, fromLineAlpha);
        gl.bindBuffer(gl.ARRAY_BUFFER, lineToAlphaBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, toLineAlpha);
      }

      stage.setAttribute("data-project-sculpture", nextKind);
    };

    const viewProj = new Float32Array(16);
    let lastClockMs = performance.now();
    let fpsFrames = 0;
    let fpsElapsedMs = 0;
    let rafId = 0;
    let stopped = false;

    const resizeIfNeeded = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      return { cssWidth: rect.width, cssHeight: rect.height, dpr, w, h };
    };

    let cameraYaw = 0.30, cameraElevation = 0.31;
    const drawFrame = () => {
      const { cssWidth, cssHeight, dpr, w, h } = resizeIfNeeded();
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastClockMs) / 1000));
      lastClockMs = now;

      const rm = stateRef.current.reducedMotion;
      if (rm) {
        morphT = 1.0;
      } else {
        simTime += rawDt;
        if (morphT < 1.0) {
          morphT = Math.min(1.0, morphT + rawDt / MORPH_DURATION_SEC);
        }
      }

      const damp = rm ? 1.0 : Math.min(1, rawDt * 4.5);
      curPtrX += (targetPtrX - curPtrX) * damp;
      curPtrY += (targetPtrY - curPtrY) * damp;

      const kind = stateRef.current.projectKind;
      const baseYaw =
        kind === "propertyhub-villa"
          ? 0.46
          : kind === "ai-social-workflow"
            ? 0.16
            : kind === "renewable-solar-wind"
              ? 0.24
              : kind === "gbm-mri-cortex"
                ? 0.42
                : 0.26;
      const baseElev =
        kind === "collegiax-campus"
          ? 0.34
          : kind === "renewable-solar-wind"
            ? 0.28
            : kind === "ai-social-workflow"
              ? 0.44
              : kind === "gbm-mri-cortex"
                ? 0.54
                : 0.56;
      const yaw = rm
        ? baseYaw
        : baseYaw + Math.sin(simTime * 0.19) * 0.21 + curPtrX * 0.25;
      const elev = rm
        ? baseElev
        : baseElev + Math.cos(simTime * 0.14) * 0.08 + curPtrY * 0.20;
      cameraYaw += (yaw - cameraYaw) * (rm ? 1 : damp);
      cameraElevation += (elev - cameraElevation) * (rm ? 1 : damp);
      const zoom = Math.max(4.85, 7.55 / Math.max(0.65, cssWidth / cssHeight));

      const eyeX = Math.sin(cameraYaw) * zoom;
      const eyeY = Math.sin(cameraElevation) * zoom;
      const eyeZ = Math.cos(cameraYaw) * zoom;

      buildViewProj(
        eyeX,
        eyeY,
        eyeZ,
        cssWidth / Math.max(1, cssHeight),
        viewProj
      );

      stage.setAttribute("data-project-morph-progress", morphT.toFixed(3));

      if (useWebGL && gl && lineProg && partProg) {
        gl.viewport(0, 0, w, h);
        gl.clear(gl.COLOR_BUFFER_BIT);

        // Draw Call 1: Project structural filaments
        gl.useProgram(lineProg);
        const lFromPos = gl.getAttribLocation(lineProg, "aFromPos");
        const lToPos = gl.getAttribLocation(lineProg, "aToPos");
        const lFromAlpha = gl.getAttribLocation(lineProg, "aFromAlpha");
        const lToAlpha = gl.getAttribLocation(lineProg, "aToAlpha");

        gl.bindBuffer(gl.ARRAY_BUFFER, lineFromPosBuf);
        gl.enableVertexAttribArray(lFromPos);
        gl.vertexAttribPointer(lFromPos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, lineToPosBuf);
        gl.enableVertexAttribArray(lToPos);
        gl.vertexAttribPointer(lToPos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, lineFromAlphaBuf);
        gl.enableVertexAttribArray(lFromAlpha);
        gl.vertexAttribPointer(lFromAlpha, 1, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, lineToAlphaBuf);
        gl.enableVertexAttribArray(lToAlpha);
        gl.vertexAttribPointer(lToAlpha, 1, gl.FLOAT, false, 0, 0);

        gl.uniformMatrix4fv(
          gl.getUniformLocation(lineProg, "uViewProj"),
          false,
          viewProj
        );
        gl.uniform1f(gl.getUniformLocation(lineProg, "uMorphT"), morphT);
        gl.drawArrays(gl.LINES, 0, lCount);

        gl.disableVertexAttribArray(lFromPos);
        gl.disableVertexAttribArray(lToPos);
        gl.disableVertexAttribArray(lFromAlpha);
        gl.disableVertexAttribArray(lToAlpha);

        // Draw Call 2: Project sculpture GPU particles
        gl.useProgram(partProg);
        const pFromPos = gl.getAttribLocation(partProg, "aFromPos");
        const pToPos = gl.getAttribLocation(partProg, "aToPos");
        const pFromMeta = gl.getAttribLocation(partProg, "aFromMeta");
        const pToMeta = gl.getAttribLocation(partProg, "aToMeta");

        gl.bindBuffer(gl.ARRAY_BUFFER, fromPosBuf);
        gl.enableVertexAttribArray(pFromPos);
        gl.vertexAttribPointer(pFromPos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, toPosBuf);
        gl.enableVertexAttribArray(pToPos);
        gl.vertexAttribPointer(pToPos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, fromMetaBuf);
        gl.enableVertexAttribArray(pFromMeta);
        gl.vertexAttribPointer(pFromMeta, 4, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, toMetaBuf);
        gl.enableVertexAttribArray(pToMeta);
        gl.vertexAttribPointer(pToMeta, 4, gl.FLOAT, false, 0, 0);

        gl.uniformMatrix4fv(
          gl.getUniformLocation(partProg, "uViewProj"),
          false,
          viewProj
        );
        gl.uniform1f(gl.getUniformLocation(partProg, "uMorphT"), morphT);
        gl.uniform1f(gl.getUniformLocation(partProg, "uTime"), simTime);
        gl.uniform1f(gl.getUniformLocation(partProg, "uDpr"), dpr);
        gl.uniform1f(gl.getUniformLocation(partProg, "uViewportHeight"), cssHeight);
        gl.uniform1f(
          gl.getUniformLocation(partProg, "uReducedMotion"),
          rm ? 1.0 : 0.0
        );
        gl.drawArrays(gl.POINTS, 0, pCount);

        gl.disableVertexAttribArray(pFromPos);
        gl.disableVertexAttribArray(pToPos);
        gl.disableVertexAttribArray(pFromMeta);
        gl.disableVertexAttribArray(pToMeta);
      } else if (ctx2d) {
        // Monochrome Canvas2D Fallback
        ctx2d.clearRect(0, 0, w, h);
        ctx2d.save();
        ctx2d.scale(dpr, dpr);

        snapshotCurrentMorphState(fromPos, fromMeta, toPos, toMeta, morphT, snapPos, snapMeta);
        const stride = isMobileViewport ? 2 : 1;
        for (let i = 0; i < pCount; i += stride) {
          const p3 = i * 3;
          const p4 = i * 4;
          const x = snapPos[p3], y = snapPos[p3 + 1], z = snapPos[p3 + 2];
          const lum = snapMeta[p4], sc = snapMeta[p4 + 1];

          const pr = projectToScreen(viewProj, x, y, z, cssWidth, cssHeight);
          if (!pr.visible) continue;
          const a = Math.min(0.92, lum * 0.85);
          if (a < 0.03) continue;
          const r = 0.65 + sc * 0.72;
          ctx2d.fillStyle = `rgba(242,242,242,${a.toFixed(2)})`;
          ctx2d.fillRect(pr.x - r * 0.5, pr.y - r * 0.5, r, r);
        }
        ctx2d.restore();
      }

      fpsFrames++;
      fpsElapsedMs += rawDt * 1000;
      if (fpsElapsedMs >= 600) {
        const fps = (fpsFrames * 1000) / fpsElapsedMs;
        stage.setAttribute("data-project-fps", fps.toFixed(1));
        fpsFrames = 0;
        fpsElapsedMs = 0;
      }
    };

    const tick = () => {
      if (stopped) return;
      if (stateRef.current.visibleInViewport && !stateRef.current.reducedMotion) {
        drawFrame();
        rafId = requestAnimationFrame(tick);
      } else {
        drawFrame();
        rafId = 0;
      }
    };

    staticRedrawRef.current = () => {
      if (!stopped) drawFrame();
    };
    wakeLoopRef.current = () => {
      if (!stopped && rafId === 0) {
        lastClockMs = performance.now();
        tick();
      }
    };

    const onContextLost = (event: Event) => { event.preventDefault(); setForceCanvasFallback(true); };
    canvas.addEventListener("webglcontextlost", onContextLost);
    tick();

    return () => {
      canvas.removeEventListener("webglcontextlost", onContextLost);
      stopped = true;
      transitionTriggerRef.current = null;
      staticRedrawRef.current = null;
      wakeLoopRef.current = null;
      window.clearTimeout(modeTimeout);
      cancelAnimationFrame(rafId);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerleave", onPointerLeave);

      if (gl) {
        if (fromPosBuf) gl.deleteBuffer(fromPosBuf);
        if (toPosBuf) gl.deleteBuffer(toPosBuf);
        if (fromMetaBuf) gl.deleteBuffer(fromMetaBuf);
        if (toMetaBuf) gl.deleteBuffer(toMetaBuf);
        if (lineFromPosBuf) gl.deleteBuffer(lineFromPosBuf);
        if (lineToPosBuf) gl.deleteBuffer(lineToPosBuf);
        if (lineFromAlphaBuf) gl.deleteBuffer(lineFromAlphaBuf);
        if (lineToAlphaBuf) gl.deleteBuffer(lineToAlphaBuf);
        if (lineProg) gl.deleteProgram(lineProg);
        if (partProg) gl.deleteProgram(partProg);
      }
    };
  }, [forceCanvasFallback, formations, isMobileViewport]);

  return (
    <div
      ref={stageRef}
      className="project-sculpture-stage"
      data-project-sculpture={projectKind}
      data-project-particles={formations?.[projectKind].particleCount ?? 0}
      data-project-draw-calls={renderMode === "webgl" ? "2" : "1"}
      data-project-renderer={renderMode}
    >
      <canvas
        key={forceCanvasFallback ? "2d" : "gpu"}
        ref={canvasRef}
        className="project-sculpture-canvas"
        role="img"
        aria-label={sculptureLabel}
      />
    </div>
  );
}
