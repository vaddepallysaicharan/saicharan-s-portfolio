"use client";

import { memo, useEffect, useState, useRef, type MutableRefObject } from "react";
import { buildAboutSculpture, type AboutSculptureData } from "../lib/aboutSculptureBuilder";
import { LUMINOUS_SPOT_GLSL } from "../lib/particleShader";

export interface AboutCuriosityCanvasProps {
  /** Smoothly damped normalized scroll progress across the About section (0..1). */
  scrollProgressRef: MutableRefObject<number>;
  /** Optional philosophy hover target (0..3 -> mapped cleanly to stage bias, or -1 if none). */
  philosophyHoverRef: MutableRefObject<number>;
  reducedMotion: boolean;
}

const PARTICLE_VERTEX = /* glsl */ `
attribute vec3 aPos;
attribute vec4 aMeta;

uniform float uTime;
uniform float uMotionScale;
uniform float uPixelRatio;
uniform float uPointScale;
uniform float uAspect;
uniform float uProgress;
uniform float uStageBias;
uniform vec2 uTilt;
uniform vec2 uCursorWorld;
uniform float uCursorStrength;

varying float vIntensity;

vec3 rotateZAroundPivot(vec3 p, vec3 pivot, float angle) {
  vec3 rel = p - pivot;
  float c = cos(angle);
  float s = sin(angle);
  return vec3(
    rel.x * c - rel.y * s,
    rel.x * s + rel.y * c,
    rel.z
  ) + pivot;
}

void main() {
  float lum = aMeta.x;
  float sizeScale = aMeta.y;
  float role = aMeta.z; // 0.0..0.64 = concentric vortex around head, 0.68..1.0 = steady bust anatomy
  float seed = aMeta.w;

  float effectiveP = mix(uProgress, clamp(uStageBias, 0.0, 1.0), step(0.0, uStageBias) * 0.65);
  float isVortex = 1.0 - step(0.65, role);
  float isBust = step(0.65, role);

  // Coordinated layered circular vortex motion centered around cranium (0.0, 0.35, -0.04)
  float vortexTier = clamp(role / 0.64, 0.0, 1.0);
  float orbitDir = (mod(floor(seed * 7.0), 2.0) < 0.5) ? 1.0 : -0.82;
  float angSpeed = (0.09 + 0.16 * (1.0 - vortexTier)) * orbitDir;
  float orbitAngle = uTime * angSpeed * uMotionScale * isVortex;

  vec3 pos = rotateZAroundPivot(aPos, vec3(0.0, 0.35, -0.04), orbitAngle);

  // Subtle concentric depth breathing along tunnel + serene micro-life on bust contour
  float tunnelWave = sin(uTime * 0.45 + vortexTier * 6.283 + seed * 9.0) * 0.018 * isVortex * uMotionScale;
  float bustBreath = sin(uTime * 0.48 + seed * 12.566 + aPos.y * 1.8) * 0.0022 * isBust * uMotionScale;
  pos.z += tunnelWave + bustBreath;
  pos.y += bustBreath * 0.5 - 0.04;

  // Restrained cursor resonance highlight (without tearing the bust face apart)
  vec2 delta = pos.xy - uCursorWorld;
  float d2 = dot(delta, delta);
  float prox = exp(-d2 * 7.2) * uCursorStrength;
  vec2 pushDir = normalize(delta + vec2(0.0001, 0.0002));
  pos.xy += pushDir * (0.036 * prox * (isVortex + isBust * 0.14));
  pos.z += 0.018 * prox;

  // Gentle depth parallax tilt (human silhouette remains poised and recognizable)
  float cy = cos(uTilt.x);
  float sy = sin(uTilt.x);
  vec3 r1 = vec3(pos.x * cy + pos.z * sy, pos.y, -pos.x * sy + pos.z * cy);
  float cx = cos(uTilt.y);
  float sx = sin(uTilt.y);
  vec3 r2 = vec3(r1.x, r1.y * cx - r1.z * sx, r1.y * sx + r1.z * cx);

  float camZ = uAspect < 1.0 ? 3.85 : 3.28;
  float dist = max(1.0, camZ - r2.z);
  float focal = 2.55;
  gl_Position = vec4(
    (r2.x * focal) / (dist * max(0.45, uAspect)),
    (r2.y * focal) / dist,
    0.0,
    1.0
  );

  float focalAccent = smoothstep(0.92, 0.995, fract(seed * 19.31));
  float refinedSize = pow(clamp(sizeScale, 0.25, 1.5), 1.18) * (1.0 + 0.14 * focalAccent);
  float basePx = mix(1.4, 3.25, clamp(refinedSize * 0.60, 0.0, 1.2)) * uPixelRatio * uPointScale;
  gl_PointSize = clamp(basePx * (camZ / dist), 0.85, 4.9);

  float vortexPulse = 1.0 + 0.14 * sin(uTime * 1.15 - vortexTier * 8.0 + seed * 18.85) * isVortex * uMotionScale;
  float bustShimmer = 1.0 + 0.07 * sin(uTime * 0.78 + seed * 15.7 + aPos.y * 2.0) * isBust * uMotionScale;
  float scrollFocus = 0.88 + 0.12 * smoothstep(0.05, 0.55, effectiveP);
  float cursorGlow = prox * 0.18;
  float depthCue = clamp(0.82 + r2.z * 0.44, 0.62, 1.08);
  vIntensity = clamp((lum * vortexPulse * bustShimmer * scrollFocus + cursorGlow) * depthCue, 0.0, 1.0);
}
`;

const PARTICLE_FRAGMENT = /* glsl */ `
precision mediump float;
varying float vIntensity;
${LUMINOUS_SPOT_GLSL}
void main() {
  if (vIntensity <= 0.004) discard;
  float core = 0.0;
  float spot = luminousSpot(gl_PointCoord, core);
  if (spot <= 0.004) discard;
  float silver = min(1.0, pow(clamp(vIntensity, 0.0, 1.0), 0.78) * spot * (1.10 + core * 0.22));
  gl_FragColor = vec4(silver, silver, silver, silver);
}
`;

const FILAMENT_VERTEX = /* glsl */ `
attribute vec3 aPos;
attribute vec4 aMeta;

uniform float uTime;
uniform float uMotionScale;
uniform float uAspect;
uniform float uProgress;
uniform float uStageBias;
uniform vec2 uTilt;
uniform vec2 uCursorWorld;
uniform float uCursorStrength;

varying float vAlpha;

vec3 rotateZAroundPivot(vec3 p, vec3 pivot, float angle) {
  vec3 rel = p - pivot;
  float c = cos(angle);
  float s = sin(angle);
  return vec3(
    rel.x * c - rel.y * s,
    rel.x * s + rel.y * c,
    rel.z
  ) + pivot;
}

void main() {
  float lum = aMeta.x;
  float role = aMeta.y;
  float arcU = aMeta.z;
  float seed = aMeta.w;

  float effectiveP = mix(uProgress, clamp(uStageBias, 0.0, 1.0), step(0.0, uStageBias) * 0.65);
  float isVortex = 1.0 - step(0.65, role);
  float vortexTier = clamp(role / 0.64, 0.0, 1.0);
  float orbitDir = (mod(floor(seed * 7.0), 2.0) < 0.5) ? 1.0 : -0.82;
  float angSpeed = (0.09 + 0.16 * (1.0 - vortexTier)) * orbitDir;
  float orbitAngle = uTime * angSpeed * uMotionScale * isVortex;

  vec3 pos = rotateZAroundPivot(aPos, vec3(0.0, 0.35, -0.04), orbitAngle);
  pos.y -= 0.04;

  vec2 delta = pos.xy - uCursorWorld;
  float prox = exp(-dot(delta, delta) * 6.0) * uCursorStrength;
  pos.xy += normalize(delta + vec2(0.0001)) * 0.022 * prox * (isVortex + 0.15);

  float cy = cos(uTilt.x);
  float sy = sin(uTilt.x);
  vec3 r1 = vec3(pos.x * cy + pos.z * sy, pos.y, -pos.x * sy + pos.z * cy);
  float cx = cos(uTilt.y);
  float sx = sin(uTilt.y);
  vec3 r2 = vec3(r1.x, r1.y * cx - r1.z * sx, r1.y * sx + r1.z * cx);

  float camZ = uAspect < 1.0 ? 3.85 : 3.28;
  float dist = max(1.0, camZ - r2.z);
  float focal = 2.55;
  gl_Position = vec4(
    (r2.x * focal) / (dist * max(0.45, uAspect)),
    (r2.y * focal) / dist,
    0.0,
    1.0
  );

  float signalWave = smoothstep(0.72, 1.0, sin(arcU * 12.566 - uTime * 1.25 + seed * 21.0)) * 0.14 * uMotionScale * isVortex;
  float scrollFocus = 0.85 + 0.15 * smoothstep(0.08, 0.55, effectiveP);
  vAlpha = clamp((lum * 0.28 * scrollFocus + signalWave + prox * 0.12), 0.0, 0.48);
}
`;

const FILAMENT_FRAGMENT = /* glsl */ `
precision mediump float;
varying float vAlpha;

void main() {
  if (vAlpha <= 0.004) discard;
  gl_FragColor = vec4(vAlpha, vAlpha, vAlpha, vAlpha);
}
`;

function compileShader(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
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
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  vsSrc: string,
  fsSrc: string
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    if (prog) gl.deleteProgram(prog);
    return null;
  }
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

/**
 * Interactive Mind-inspired Curiosity Particle Sculpture for About Me.
 * Combines 2 lightweight WebGL draw calls (HD particles + fine neural filaments),
 * runs ONLY when visible via IntersectionObserver, and responds smoothly to pointer & scroll.
 */
export const AboutCuriosityCanvas = memo(function AboutCuriosityCanvas({
  scrollProgressRef,
  philosophyHoverRef,
  reducedMotion,
}: AboutCuriosityCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [forceCanvasFallback, setForceCanvasFallback] = useState(false);

  const [sculpture, setSculpture] = useState<AboutSculptureData | null>(null);
  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    const fallback = () => setSculpture(buildAboutSculpture(mobile ? 9500 : 18500, mobile));
    try {
      const worker = new Worker(new URL("../lib/aboutSculptureWorker.ts", import.meta.url));
      worker.onmessage = (event: MessageEvent<AboutSculptureData>) => {
        setSculpture(event.data);
        worker.terminate();
      };
      worker.onerror = () => { worker.terminate(); fallback(); };
      worker.postMessage({ mobile, source: new URL("/028dc0d8a715ce7272ea22074220b40f.jpg", location.href).href });
      return () => worker.terminate();
    } catch {
      fallback();
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sculpture) return;

    const params = new URLSearchParams(window.location.search);
    const force2d = forceCanvasFallback || params.get("fallback") === "canvas2d";
    const finePointer =
      window.matchMedia("(pointer: fine)").matches && !reducedMotion;

    let rafId = 0;
    let disposed = false;
    let isIntersecting = true;

    const pointer = {
      tx: 0,
      ty: 0,
      x: 0,
      y: 0,
      targetStrength: 0,
      strength: 0,
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!finePointer) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointer.tx = Math.max(-1.2, Math.min(1.2, nx));
      pointer.ty = Math.max(-1.2, Math.min(1.2, ny));
      pointer.targetStrength = 1.0;
    };

    const onPointerLeave = () => {
      pointer.targetStrength = 0.0;
      pointer.tx = 0;
      pointer.ty = 0;
    };

    if (finePointer) {
      canvas.addEventListener("pointermove", onPointerMove, { passive: true });
      canvas.addEventListener("pointerleave", onPointerLeave);
    }

    const webglCtx = !force2d
      ? ((canvas.getContext("webgl2", {
          alpha: true,
          premultipliedAlpha: true,
          antialias: false,
          depth: false,
          stencil: false,
        }) ??
          canvas.getContext("webgl", {
            alpha: true,
            premultipliedAlpha: true,
            antialias: false,
            depth: false,
            stencil: false,
          })) as WebGL2RenderingContext | WebGLRenderingContext | null)
      : null;

    if (webglCtx) {
      const gl = webglCtx;
      const pProg = linkProgram(gl, PARTICLE_VERTEX, PARTICLE_FRAGMENT);
      const fProg = linkProgram(gl, FILAMENT_VERTEX, FILAMENT_FRAGMENT);

      if (pProg && fProg) {
        const isWebGL2 =
          typeof WebGL2RenderingContext !== "undefined" &&
          gl instanceof WebGL2RenderingContext;
        const blendExt = isWebGL2 ? null : gl.getExtension("EXT_blend_minmax");
        const supportsMax = isWebGL2 || Boolean(blendExt);
        const MAX_ENUM = isWebGL2
          ? (gl as WebGL2RenderingContext).MAX
          : blendExt
            ? blendExt.MAX_EXT
            : gl.FUNC_ADD;

        const pPosBuf = gl.createBuffer();
        const pMetaBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, pPosBuf);
        gl.bufferData(gl.ARRAY_BUFFER, sculpture.positions, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, pMetaBuf);
        gl.bufferData(gl.ARRAY_BUFFER, sculpture.meta, gl.STATIC_DRAW);

        const fPosBuf = gl.createBuffer();
        const fMetaBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, fPosBuf);
        gl.bufferData(gl.ARRAY_BUFFER, sculpture.filamentPositions, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, fMetaBuf);
        gl.bufferData(gl.ARRAY_BUFFER, sculpture.filamentMeta, gl.STATIC_DRAW);

        const pLocs = {
          aPos: gl.getAttribLocation(pProg, "aPos"),
          aMeta: gl.getAttribLocation(pProg, "aMeta"),
          uTime: gl.getUniformLocation(pProg, "uTime"),
          uMotion: gl.getUniformLocation(pProg, "uMotionScale"),
          uDpr: gl.getUniformLocation(pProg, "uPixelRatio"),
          uPtScale: gl.getUniformLocation(pProg, "uPointScale"),
          uAspect: gl.getUniformLocation(pProg, "uAspect"),
          uProg: gl.getUniformLocation(pProg, "uProgress"),
          uStage: gl.getUniformLocation(pProg, "uStageBias"),
          uTilt: gl.getUniformLocation(pProg, "uTilt"),
          uCursor: gl.getUniformLocation(pProg, "uCursorWorld"),
          uStr: gl.getUniformLocation(pProg, "uCursorStrength"),
        };

        const fLocs = {
          aPos: gl.getAttribLocation(fProg, "aPos"),
          aMeta: gl.getAttribLocation(fProg, "aMeta"),
          uTime: gl.getUniformLocation(fProg, "uTime"),
          uMotion: gl.getUniformLocation(fProg, "uMotionScale"),
          uAspect: gl.getUniformLocation(fProg, "uAspect"),
          uProg: gl.getUniformLocation(fProg, "uProgress"),
          uStage: gl.getUniformLocation(fProg, "uStageBias"),
          uTilt: gl.getUniformLocation(fProg, "uTilt"),
          uCursor: gl.getUniformLocation(fProg, "uCursorWorld"),
          uStr: gl.getUniformLocation(fProg, "uCursorStrength"),
        };

        const startNow = performance.now();
        let lastNow = startNow;
        let smoothedHover = -1;

        const drawFrame = (now: number) => {
          if (disposed || !isIntersecting) return;
          const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
          const elapsed = (now - startNow) / 1000;
          lastNow = now;

          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const rect = canvas.getBoundingClientRect();
          const cssW = Math.max(120, Math.round(rect.width));
          const cssH = Math.max(120, Math.round(rect.height));
          const targetW = Math.round(cssW * dpr);
          const targetH = Math.round(cssH * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }

          const smoothAlpha = 1 - Math.exp(-dt * 6.5);
          pointer.x += (pointer.tx - pointer.x) * smoothAlpha;
          pointer.y += (pointer.ty - pointer.y) * smoothAlpha;
          pointer.strength +=
            (pointer.targetStrength - pointer.strength) * smoothAlpha;

          const targetHover =
            philosophyHoverRef.current >= 0
              ? philosophyHoverRef.current / 3
              : -1;
          if (targetHover >= 0) {
            smoothedHover =
              smoothedHover < 0
                ? targetHover
                : smoothedHover + (targetHover - smoothedHover) * smoothAlpha;
          } else {
            smoothedHover = -1;
          }

          const aspect = cssW / Math.max(1, cssH);
          const pointScale = Math.max(0.72, Math.min(1.06, cssW / 500));
          const camZ = aspect < 1 ? 3.45 : 3.05;
          const cursorWorldX = pointer.x * ((camZ * aspect) / 2.45);
          const cursorWorldY = pointer.y * (camZ / 2.45);
          const progress = scrollProgressRef.current;

          gl.viewport(0, 0, targetW, targetH);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);

          gl.enable(gl.BLEND);
          if (supportsMax) {
            gl.blendEquation(MAX_ENUM);
            gl.blendFunc(gl.ONE, gl.ONE);
          } else {
            gl.blendEquation(gl.FUNC_ADD);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          }

          // Pass 1: Neural Filaments
          gl.useProgram(fProg);
          gl.bindBuffer(gl.ARRAY_BUFFER, fPosBuf);
          gl.enableVertexAttribArray(fLocs.aPos);
          gl.vertexAttribPointer(fLocs.aPos, 3, gl.FLOAT, false, 0, 0);
          gl.bindBuffer(gl.ARRAY_BUFFER, fMetaBuf);
          gl.enableVertexAttribArray(fLocs.aMeta);
          gl.vertexAttribPointer(fLocs.aMeta, 4, gl.FLOAT, false, 0, 0);
          gl.uniform1f(fLocs.uTime, reducedMotion ? 0 : elapsed);
          gl.uniform1f(fLocs.uMotion, reducedMotion ? 0 : 1);
          gl.uniform1f(fLocs.uAspect, aspect);
          gl.uniform1f(fLocs.uProg, progress);
          gl.uniform1f(fLocs.uStage, smoothedHover);
          gl.uniform2f(fLocs.uTilt, pointer.x * 0.055, pointer.y * 0.035);
          gl.uniform2f(fLocs.uCursor, cursorWorldX, cursorWorldY);
          gl.uniform1f(fLocs.uStr, pointer.strength);
          gl.drawArrays(gl.LINES, 0, sculpture.filamentSegments * 2);

          // Pass 2: High-Definition Particles
          gl.useProgram(pProg);
          gl.bindBuffer(gl.ARRAY_BUFFER, pPosBuf);
          gl.enableVertexAttribArray(pLocs.aPos);
          gl.vertexAttribPointer(pLocs.aPos, 3, gl.FLOAT, false, 0, 0);
          gl.bindBuffer(gl.ARRAY_BUFFER, pMetaBuf);
          gl.enableVertexAttribArray(pLocs.aMeta);
          gl.vertexAttribPointer(pLocs.aMeta, 4, gl.FLOAT, false, 0, 0);
          gl.uniform1f(pLocs.uTime, reducedMotion ? 0 : elapsed);
          gl.uniform1f(pLocs.uMotion, reducedMotion ? 0 : 1);
          gl.uniform1f(pLocs.uDpr, dpr);
          gl.uniform1f(pLocs.uPtScale, pointScale);
          gl.uniform1f(pLocs.uAspect, aspect);
          gl.uniform1f(pLocs.uProg, progress);
          gl.uniform1f(pLocs.uStage, smoothedHover);
          gl.uniform2f(pLocs.uTilt, pointer.x * 0.055, pointer.y * 0.035);
          gl.uniform2f(pLocs.uCursor, cursorWorldX, cursorWorldY);
          gl.uniform1f(pLocs.uStr, pointer.strength);
          gl.drawArrays(gl.POINTS, 0, sculpture.particleCount);

          if (!reducedMotion && isIntersecting) {
            rafId = requestAnimationFrame(drawFrame);
          }
        };

        const observer = new IntersectionObserver(
          (entries) => {
            const visible = Boolean(entries[0]?.isIntersecting);
            if (visible === isIntersecting) return;
            isIntersecting = visible;
            if (visible) {
              lastNow = performance.now();
              cancelAnimationFrame(rafId);
              rafId = requestAnimationFrame(drawFrame);
            } else {
              cancelAnimationFrame(rafId);
            }
          },
          { threshold: 0.01 }
        );
        observer.observe(canvas);

        const onContextLost = (event: Event) => { event.preventDefault(); setForceCanvasFallback(true); };
        canvas.addEventListener("webglcontextlost", onContextLost);
        rafId = requestAnimationFrame(drawFrame);

        return () => {
          canvas.removeEventListener("webglcontextlost", onContextLost);
          disposed = true;
          observer.disconnect();
          cancelAnimationFrame(rafId);
          if (finePointer) {
            canvas.removeEventListener("pointermove", onPointerMove);
            canvas.removeEventListener("pointerleave", onPointerLeave);
          }
          gl.deleteBuffer(pPosBuf);
          gl.deleteBuffer(pMetaBuf);
          gl.deleteBuffer(fPosBuf);
          gl.deleteBuffer(fMetaBuf);
          gl.deleteProgram(pProg);
          gl.deleteProgram(fProg);
        };
      }
      if (pProg) gl.deleteProgram(pProg);
      if (fProg) gl.deleteProgram(fProg);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      setForceCanvasFallback(true);
      return;
    }

    // Crisp Canvas2D fallback if WebGL is unavailable
    const ctx2d = canvas.getContext("2d", { alpha: true });
    if (!ctx2d) return;

    const fallbackStart = performance.now();
    const renderFallback = () => {
      if (disposed) return;
      const time = reducedMotion ? 0 : (performance.now() - fallbackStart) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx2d.clearRect(0, 0, targetW, targetH);
      const scale = Math.min(targetW, targetH) * 0.44;
      const cx = targetW * 0.5;
      const cy = targetH * 0.5;
      for (let s = 0; s < sculpture.filamentSegments; s += 2) {
        const v0 = s * 6;
        const a = sculpture.filamentMeta[s * 8] * 0.25;
        ctx2d.strokeStyle = `rgba(255,255,255,${a})`;
        ctx2d.beginPath();
        ctx2d.moveTo(cx + sculpture.filamentPositions[v0] * scale, cy - sculpture.filamentPositions[v0 + 1] * scale);
        ctx2d.lineTo(cx + sculpture.filamentPositions[v0 + 3] * scale, cy - sculpture.filamentPositions[v0 + 4] * scale);
        ctx2d.stroke();
      }
      const pStep = Math.max(1, Math.floor(sculpture.particleCount / 4000));
      for (let i = 0; i < sculpture.particleCount; i += pStep) {
        const phase = i * 2.39996;
        const px = cx + (sculpture.positions[i * 3] + Math.sin(time * 1.4 + phase) * 0.010) * scale;
        const py = cy - (sculpture.positions[i * 3 + 1] + Math.cos(time * 1.2 + phase) * 0.010) * scale;
        const v = Math.min(255, Math.round(255 * Math.pow(Math.max(0, sculpture.meta[i * 4]), 0.78) * (0.9 + 0.10 * Math.sin(time * 1.7 + phase))));
        ctx2d.fillStyle = `rgb(${v},${v},${v})`;
        ctx2d.fillRect(px, py, 1.2 * dpr, 1.2 * dpr);
      }
    };

    const fallbackTick = () => {
      if (disposed || document.hidden || !isIntersecting) { rafId = 0; return; }
      renderFallback();
      rafId = reducedMotion ? 0 : requestAnimationFrame(fallbackTick);
    };
    const wakeFallback = () => { cancelAnimationFrame(rafId); rafId = 0; if (!document.hidden && isIntersecting) fallbackTick(); };
    const fallbackObserver = new IntersectionObserver(([entry]) => { isIntersecting = entry.isIntersecting; wakeFallback(); }, {rootMargin:"100px"});
    fallbackObserver.observe(canvas);
    document.addEventListener("visibilitychange", wakeFallback);
    wakeFallback();
    window.addEventListener("resize", renderFallback);
    return () => {
      fallbackObserver.disconnect();
      document.removeEventListener("visibilitychange", wakeFallback);
      cancelAnimationFrame(rafId);
      disposed = true;
      window.removeEventListener("resize", renderFallback);
      if (finePointer) {
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerleave", onPointerLeave);
      }
    };
  }, [philosophyHoverRef, reducedMotion, scrollProgressRef, sculpture, forceCanvasFallback]);

  return (
    <div
      className="about-sculpture-stage"
      data-about-particles={sculpture?.particleCount ?? 0}
    >
      <canvas
        key={forceCanvasFallback ? "2d" : "gpu"}
        ref={canvasRef}
        className="about-sculpture-canvas"
        role="img"
        aria-label="Interactive human-consciousness vortex particle sculpture representing curiosity and connected thinking"
      />
    </div>
  );
});
