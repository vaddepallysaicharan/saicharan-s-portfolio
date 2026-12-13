"use client";

import { memo, useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { buildAboutSculpture } from "../lib/aboutSculptureBuilder";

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

vec3 rotateY(vec3 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
}

void main() {
  float lum = aMeta.x;
  float sizeScale = aMeta.y;
  float layerRole = aMeta.z;
  float seed = aMeta.w;

  // Stage envelopes mapped continuously from About scroll progress (Explore -> Learn -> Experiment -> Create)
  float effectiveP = mix(uProgress, clamp(uStageBias, 0.0, 1.0), step(0.0, uStageBias) * 0.65);
  float exploreExpand = (1.0 - smoothstep(0.0, 0.35, effectiveP)) * 0.09 * (1.0 - layerRole);
  float experimentShift = sin(smoothstep(0.45, 0.85, effectiveP) * 3.14159265) * (1.0 - layerRole * 0.7) * 0.18 * uMotionScale;

  vec3 pos = aPos * (1.0 + exploreExpand);
  pos = rotateY(pos, experimentShift * (seed < 0.5 ? 1.0 : -0.7));

  // Calm restrained living motion inside the sculpture
  float breath = sin(uTime * 0.52 + seed * 12.566 + pos.y * 1.6) * 0.0045 * uMotionScale;
  pos.y += breath;
  pos.z += breath * 0.8;

  // Gentle cursor displacement & silver glow highlight (desktop fine-pointer only)
  vec2 delta = pos.xy - uCursorWorld;
  float d2 = dot(delta, delta);
  float prox = exp(-d2 * 7.5) * uCursorStrength;
  vec2 pushDir = normalize(delta + vec2(0.0001, 0.0002));
  pos.xy += pushDir * (0.042 * prox * (1.15 - layerRole * 0.45));
  pos.z += 0.025 * prox;

  // Subtle depth parallax tilt
  float cy = cos(uTilt.x);
  float sy = sin(uTilt.x);
  vec3 r1 = vec3(pos.x * cy + pos.z * sy, pos.y, -pos.x * sy + pos.z * cy);
  float cx = cos(uTilt.y);
  float sx = sin(uTilt.y);
  vec3 r2 = vec3(r1.x, r1.y * cx - r1.z * sx, r1.y * sx + r1.z * cx);

  float camZ = uAspect < 1.0 ? 3.45 : 3.05;
  float dist = max(1.0, camZ - r2.z);
  float focal = 2.45;
  gl_Position = vec4(
    (r2.x * focal) / (dist * max(0.45, uAspect)),
    (r2.y * focal) / dist,
    0.0,
    1.0
  );

  float refinedSize = pow(clamp(sizeScale, 0.25, 1.5), 1.18);
  float basePx = mix(0.95, 2.55, clamp(refinedSize * 0.62, 0.0, 1.2)) * uPixelRatio * uPointScale;
  gl_PointSize = clamp(basePx * (camZ / dist), 0.9, 5.2);

  float innerPulse = 1.0 + 0.07 * sin(uTime * 0.78 + seed * 18.85 + layerRole * 6.28) * uMotionScale;
  float learnBoost = smoothstep(0.20, 0.55, effectiveP) * layerRole * 0.10;
  float cursorGlow = prox * 0.20;
  float depthCue = clamp(0.84 + r2.z * 0.44, 0.68, 1.08);
  vIntensity = clamp((lum * innerPulse + learnBoost + cursorGlow) * depthCue, 0.0, 1.0);
}
`;

const PARTICLE_FRAGMENT = /* glsl */ `
precision mediump float;
varying float vIntensity;

void main() {
  if (vIntensity <= 0.004) discard;
  vec2 centered = gl_PointCoord - vec2(0.5);
  float r = length(centered) * 2.0;
  if (r >= 1.0) discard;

  float pinpoint = exp(-r * r * 14.5) * 0.92;
  float disc = exp(-r * r * 4.8) * 0.34;
  float corona = exp(-r * r * 1.95) * 0.13;
  float edge = 1.0 - smoothstep(0.72, 1.0, r);
  float silver = vIntensity * min(1.0, (pinpoint + disc + corona) * edge);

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

void main() {
  float lum = aMeta.x;
  float layerRole = aMeta.y;
  float arcU = aMeta.z;
  float seed = aMeta.w;

  float effectiveP = mix(uProgress, clamp(uStageBias, 0.0, 1.0), step(0.0, uStageBias) * 0.65);
  float exploreExpand = (1.0 - smoothstep(0.0, 0.35, effectiveP)) * 0.09 * (1.0 - layerRole);
  float learnBuild = 0.42 + 0.58 * smoothstep(0.16, 0.58, effectiveP);

  vec3 pos = aPos * (1.0 + exploreExpand);
  pos.y += sin(uTime * 0.46 + arcU * 6.2831 + seed * 14.0) * 0.003 * uMotionScale;

  vec2 delta = pos.xy - uCursorWorld;
  float prox = exp(-dot(delta, delta) * 6.0) * uCursorStrength;
  pos.xy += normalize(delta + vec2(0.0001)) * 0.025 * prox;

  float cy = cos(uTilt.x);
  float sy = sin(uTilt.x);
  vec3 r1 = vec3(pos.x * cy + pos.z * sy, pos.y, -pos.x * sy + pos.z * cy);
  float cx = cos(uTilt.y);
  float sx = sin(uTilt.y);
  vec3 r2 = vec3(r1.x, r1.y * cx - r1.z * sx, r1.y * sx + r1.z * cx);

  float camZ = uAspect < 1.0 ? 3.45 : 3.05;
  float dist = max(1.0, camZ - r2.z);
  float focal = 2.45;
  gl_Position = vec4(
    (r2.x * focal) / (dist * max(0.45, uAspect)),
    (r2.y * focal) / dist,
    0.0,
    1.0
  );

  float signalWave = smoothstep(0.74, 1.0, sin(arcU * 10.0 - uTime * 1.15 + seed * 21.0)) * (0.08 + 0.10 * learnBuild) * uMotionScale;
  vAlpha = clamp((lum * 0.24 * learnBuild + signalWave + prox * 0.14), 0.0, 0.44);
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

  const sculpture = useMemo(() => {
    const mobile = typeof window !== "undefined" && window.innerWidth < 768;
    return buildAboutSculpture(mobile ? 8500 : 14000, mobile, 1207);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const params = new URLSearchParams(window.location.search);
    const force2d = params.get("fallback") === "canvas2d";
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

        rafId = requestAnimationFrame(drawFrame);

        return () => {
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
    }

    // Crisp Canvas2D fallback if WebGL is unavailable
    const ctx2d = canvas.getContext("2d", { alpha: true });
    if (!ctx2d) return;

    const renderFallback = () => {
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
        const px = cx + sculpture.positions[i * 3] * scale;
        const py = cy - sculpture.positions[i * 3 + 1] * scale;
        const v = Math.round(255 * sculpture.meta[i * 4]);
        ctx2d.fillStyle = `rgb(${v},${v},${v})`;
        ctx2d.fillRect(px, py, 1.2 * dpr, 1.2 * dpr);
      }
    };

    renderFallback();
    window.addEventListener("resize", renderFallback);
    return () => {
      disposed = true;
      window.removeEventListener("resize", renderFallback);
      if (finePointer) {
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerleave", onPointerLeave);
      }
    };
  }, [philosophyHoverRef, reducedMotion, scrollProgressRef, sculpture]);

  return (
    <div
      className="about-sculpture-stage"
      data-about-particles={sculpture.particleCount}
    >
      <canvas
        ref={canvasRef}
        className="about-sculpture-canvas"
        role="img"
        aria-label="Interactive particle sculpture representing curiosity and connected thinking"
      />
    </div>
  );
});
