"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { ParticleFormation } from "../lib/formationTypes";
import { LUMINOUS_SPOT_GLSL } from "../lib/particleShader";
import { samplePortraitPixels } from "../lib/portraitSampler";

export interface HeroPortraitCanvasProps {
  portraitFormation?: ParticleFormation;
  portraitSrc: string;
  reducedMotion: boolean;
}

const VERTEX_SHADER = /* glsl */ `
attribute vec3 aPos;
attribute vec4 aMeta;

uniform float uTime;
uniform float uMotionScale;
uniform float uPixelRatio;
uniform float uPointScale;
uniform vec2 uTilt;
uniform vec2 uPointerNdc;
uniform float uPointerStrength;
uniform float uInteractionRadius;
uniform float uInteractionStrength;
uniform float uAspect;
uniform float uReveal;

varying float vIntensity;

void main() {
  float lum = aMeta.x;
  float sizeScale = aMeta.y;
  float escapeWeight = aMeta.z;
  float seed = aMeta.w;

  // Soft elliptical outer fade so shoulders and hairline blend organically into pure #000000
  float edgeDist = length(vec2(aPos.x / 1.48, (aPos.y + 0.04) / 0.88));
  float silhouetteFade = 1.0 - smoothstep(0.76, 1.08, edgeDist);

  // Multi-layer Living Portrait System ("Moving particles, still portrait"):
  // 1) Core facial landmarks (eyes, nose bridge, lips) stay structurally anchored (<= 0.0005 units)
  // 2) Surface field (cheekbones, jaw, hair contours, shoulders) shimmers organically along local tangents
  // 3) Outer boundary particles gently drift in micro-orbits so the silhouette breathes continuously
  float coreBox =
    (1.0 - smoothstep(0.18, 0.36, abs(aPos.x))) *
    (1.0 - smoothstep(0.24, 0.44, abs(aPos.y - 0.06)));
  float surfaceWeight = clamp((1.0 - coreBox * 0.88) * (1.0 - escapeWeight * 0.65), 0.12, 1.0);

  float curlA = sin(uTime * 1.18 + seed * 12.566 + aPos.y * 5.2 + aPos.x * 3.8);
  float curlB = cos(uTime * 0.98 + seed * 15.707 - aPos.x * 4.6 + aPos.y * 3.4);
  float surfAmp = (0.0010 + 0.0155 * surfaceWeight) * uMotionScale;

  float rimOrb = escapeWeight * uMotionScale * 0.022;
  float rimTheta = uTime * 0.85 + seed * 18.8495;

  vec3 pos = aPos;
  pos.x += curlA * surfAmp + cos(rimTheta) * rimOrb;
  pos.y += curlB * surfAmp * 0.85 + sin(rimTheta * 0.9) * rimOrb * 0.85 + 0.035;
  pos.z += (sin(uTime * 0.64 + seed * 9.4247 + aPos.y * 2.4) * (0.0018 + 0.0042 * surfaceWeight) + escapeWeight * cos(rimTheta * 0.7) * 0.012) * uMotionScale;

  // Very subtle architectural 3D parallax so face feels composed and fixed
  float cy = cos(uTilt.x);
  float sy = sin(uTilt.x);
  vec3 r1 = vec3(pos.x * cy + pos.z * sy, pos.y, -pos.x * sy + pos.z * cy);
  float cx = cos(uTilt.y);
  float sx = sin(uTilt.y);
  vec3 r2 = vec3(r1.x, r1.y * cx - r1.z * sx, r1.y * sx + r1.z * cx);

  // Enlarged hero framing: close, majestic presence without clipping shoulders or crown
  float camZ = uAspect < 1.0 ? 3.18 : 2.84;
  float dist = max(1.0, camZ - r2.z);
  float focal = 2.82;
  float projX = (r2.x * focal) / (dist * max(0.45, uAspect));
  float projY = (r2.y * focal) / dist;

  // Localized GPU particle repulsion & tangential flow around cursor/touch
  vec2 isoDelta = vec2((projX - uPointerNdc.x) * min(1.0, uAspect), projY - uPointerNdc.y);
  float ptrDist = length(isoDelta);
  float radFalloff = exp(-(ptrDist * ptrDist) / max(0.0004, uInteractionRadius * uInteractionRadius));
  float regionFreedom = mix(0.28, 1.0, 1.0 - coreBox * 0.85);
  vec2 pushDir = normalize(isoDelta + vec2(0.0001, 0.0002));
  vec2 flowTangent = vec2(-pushDir.y, pushDir.x) * (seed < 0.5 ? 1.0 : -1.0);
  float dispAmp = radFalloff * uPointerStrength * uInteractionStrength * regionFreedom * uMotionScale;
  vec2 dispNdc = pushDir * dispAmp + flowTangent * (dispAmp * 0.42 * (1.0 - coreBox * 0.6));
  projX += dispNdc.x / max(0.45, min(1.0, uAspect));
  projY += dispNdc.y;

  gl_Position = vec4(projX, projY, 0.0, 1.0);

  // High-definition 4-tier particle size distribution + optical pinpoint life
  float focalTier = smoothstep(0.92, 0.995, fract(seed * 17.89));
  float shimmerWave = sin(uTime * 1.15 - aPos.y * 2.25 + aPos.x * 1.45) * 0.5 + 0.5;
  float waveFocus = pow(shimmerWave, 2.0);
  float sizeLife = 1.0 + (0.042 + 0.045 * focalTier) * cos(uTime * 0.88 + seed * 12.566) * uMotionScale + 0.06 * waveFocus * uMotionScale;
  float refinedSize = pow(clamp(sizeScale, 0.28, 1.5), 1.15) * (1.0 + 0.16 * focalTier);
  float basePx = mix(1.18, 3.05, clamp(refinedSize * 0.65, 0.0, 1.25)) * uPixelRatio * uPointScale * sizeLife;
  gl_PointSize = clamp(basePx * (camZ / dist), 1.05, 6.2);

  // Subtle living optical pulse + gentle traveling diagonal shimmer across cheekbones, hair & shoulders
  float innerPulse = (0.14 + 0.12 * focalTier) * sin(uTime * 1.12 + seed * 18.8495 + aPos.y * 1.65);
  float innerLife = 1.0 + (innerPulse + 0.20 * waveFocus) * uMotionScale;
  float depthCue = clamp(0.98 + r2.z * 0.46, 0.82, 1.18);
  float ptrGlow = radFalloff * uPointerStrength * 0.28 * uMotionScale;
  vIntensity = clamp(pow(clamp(lum, 0.0, 1.0), 0.76) * 1.32 * silhouetteFade * depthCue * innerLife * (1.0 + 0.14 * focalTier) * uReveal + ptrGlow * silhouetteFade, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_MAX = /* glsl */ `
precision mediump float;
varying float vIntensity;
${LUMINOUS_SPOT_GLSL}
void main() {
  if (vIntensity <= 0.004) discard;
  float core = 0.0;
  float spot = luminousSpot(gl_PointCoord, core);
  if (spot <= 0.004) discard;
  float silver = min(1.0, vIntensity * spot * (1.06 + core * 0.22));
  gl_FragColor = vec4(silver, silver, silver, silver);
}
`;

const FRAGMENT_SHADER_ALPHA = /* glsl */ `
precision mediump float;
varying float vIntensity;
${LUMINOUS_SPOT_GLSL}
void main() {
  if (vIntensity <= 0.004) discard;
  float core = 0.0;
  float spot = luminousSpot(gl_PointCoord, core);
  if (spot <= 0.004) discard;
  float silver = min(1.0, vIntensity * spot * (1.06 + core * 0.22));
  gl_FragColor = vec4(silver, silver, silver, silver);
}
`;

function compileShader(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("[HeroPortraitCanvas] Shader compile error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Spatial blue-noise stratified subsample of the Morton-ordered portrait formation.
 * Keeps a crisp, high-definition hero portrait without retaining heavy intro pipelines.
 */
function extractHeroPortraitSample(
  source: ParticleFormation,
  targetBudget: number
): { count: number; positions: Float32Array; meta: Float32Array } {
  const n = source.count;
  const outCount = Math.min(n, targetBudget);
  if (outCount === n) {
    return { count: n, positions: source.positions, meta: source.meta };
  }
  const positions = new Float32Array(outCount * 3);
  const meta = new Float32Array(outCount * 4);
  const stride = n / outCount;
  for (let i = 0; i < outCount; i++) {
    const srcIdx = Math.min(n - 1, Math.floor(i * stride));
    const s3 = srcIdx * 3;
    const d3 = i * 3;
    positions[d3] = source.positions[s3];
    positions[d3 + 1] = source.positions[s3 + 1];
    positions[d3 + 2] = source.positions[s3 + 2];

    const s4 = srcIdx * 4;
    const d4 = i * 4;
    meta[d4] = source.meta[s4];
    meta[d4 + 1] = source.meta[s4 + 1];
    meta[d4 + 2] = source.meta[s4 + 2];
    meta[d4 + 3] = source.meta[s4 + 3];
  }
  return { count: outCount, positions, meta };
}

/**
 * High-definition, borderless monochrome particle portrait integrated alongside the Hero name.
 * Reuses already-sampled portrait formation when available or loads portraitSrc cleanly on demand,
 * with a lightweight WebGL shader and automatic Canvas2D fallback.
 */
export const HeroPortraitCanvas = memo(function HeroPortraitCanvas({
  portraitFormation,
  portraitSrc,
  reducedMotion,
}: HeroPortraitCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallbackPortrait, setFallbackPortrait] = useState<ParticleFormation | null>(
    null
  );
  const [particleBudget] = useState<number>(() => {
    if (typeof window === "undefined") return 26000;
    if (window.innerWidth < 768) {
      const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
      return mem <= 2 ? 10000 : 16000;
    }
    return 52000;
  });
  const [rendererMode, setRendererMode] = useState<"webgl" | "canvas2d" | "static">(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("fallback") === "canvas2d") {
      return "canvas2d";
    }
    return "webgl";
  });

  useEffect(() => {
    if (portraitFormation) return;
    let aborted = false;
    const img = new Image();
    img.decoding = "async";
    img.src = portraitSrc;
    img
      .decode()
      .then(() => {
        if (aborted) return;
        const maxDim = Math.max(img.naturalWidth, img.naturalHeight);
        const sc = maxDim > 900 ? 900 / maxDim : 1;
        const w = Math.max(1, Math.round(img.naturalWidth * sc));
        const h = Math.max(1, Math.round(img.naturalHeight * sc));
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          if (!aborted) setRendererMode("static");
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const sampled = samplePortraitPixels(
          { width: w, height: h, data: imgData.data },
          particleBudget,
          1703
        );
        if (!aborted) {
          setFallbackPortrait(sampled);
        }
      })
      .catch(() => {
        if (!aborted) setRendererMode("static");
      });
    return () => {
      aborted = true;
    };
  }, [particleBudget, portraitFormation, portraitSrc]);

  const activeSample = useMemo(() => {
    const src = portraitFormation ?? fallbackPortrait;
    if (!src) return null;
    return extractHeroPortraitSample(src, particleBudget);
  }, [fallbackPortrait, particleBudget, portraitFormation]);

  useEffect(() => {
    if (rendererMode === "static") return;
    const canvas = canvasRef.current;
    if (!canvas || !activeSample) return;

    let rafId = 0;
    let disposed = false;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, active: false, strength: 0 };

    const updatePointerFromClient = (clientX: number, clientY: number) => {
      if (reducedMotion) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = 1 - ((clientY - rect.top) / rect.height) * 2;
      if (nx >= -1.12 && nx <= 1.12 && ny >= -1.12 && ny <= 1.12) {
        pointer.tx = Math.max(-1.05, Math.min(1.05, nx));
        pointer.ty = Math.max(-1.05, Math.min(1.05, ny));
        pointer.active = true;
      } else {
        pointer.active = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointerFromClient(e.clientX, e.clientY);
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        updatePointerFromClient(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        updatePointerFromClient(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onTouchEnd = () => {
      pointer.active = false;
    };

    if (!reducedMotion) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      canvas.addEventListener("pointerleave", onPointerLeave);
      canvas.addEventListener("touchstart", onTouchStart, { passive: true });
      canvas.addEventListener("touchmove", onTouchMove, { passive: true });
      canvas.addEventListener("touchend", onTouchEnd, { passive: true });
      canvas.addEventListener("touchcancel", onTouchEnd, { passive: true });
    }

    const detachPointer = () => {
      window.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("touchend", onTouchEnd);
      canvas.removeEventListener("touchcancel", onTouchEnd);
    };

    if (rendererMode === "webgl") {
      const webglCtx = (canvas.getContext("webgl2", {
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
        })) as WebGL2RenderingContext | WebGLRenderingContext | null;

      if (!webglCtx) {
        detachPointer();
        setRendererMode("canvas2d");
        return;
      }

      const gl = webglCtx;
      const isWebGL2 =
        typeof WebGL2RenderingContext !== "undefined" &&
        gl instanceof WebGL2RenderingContext;
      const blendMinMax = isWebGL2 ? null : gl.getExtension("EXT_blend_minmax");
      const supportsMax = isWebGL2 || Boolean(blendMinMax);
      const MAX_ENUM = isWebGL2
        ? (gl as WebGL2RenderingContext).MAX
        : blendMinMax
          ? blendMinMax.MAX_EXT
          : gl.FUNC_ADD;

      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compileShader(
        gl,
        gl.FRAGMENT_SHADER,
        supportsMax ? FRAGMENT_SHADER_MAX : FRAGMENT_SHADER_ALPHA
      );
      const program = gl.createProgram();

      if (vs && fs && program) {
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);

        if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
          const posBuf = gl.createBuffer();
          const metaBuf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
          gl.bufferData(gl.ARRAY_BUFFER, activeSample.positions, gl.STATIC_DRAW);
          gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
          gl.bufferData(gl.ARRAY_BUFFER, activeSample.meta, gl.STATIC_DRAW);

          const aPosLoc = gl.getAttribLocation(program, "aPos");
          const aMetaLoc = gl.getAttribLocation(program, "aMeta");
          const uTimeLoc = gl.getUniformLocation(program, "uTime");
          const uMotionLoc = gl.getUniformLocation(program, "uMotionScale");
          const uDprLoc = gl.getUniformLocation(program, "uPixelRatio");
          const uPointScaleLoc = gl.getUniformLocation(program, "uPointScale");
          const uTiltLoc = gl.getUniformLocation(program, "uTilt");
          const uPtrNdcLoc = gl.getUniformLocation(program, "uPointerNdc");
          const uPtrStrLoc = gl.getUniformLocation(program, "uPointerStrength");
          const uIntRadLoc = gl.getUniformLocation(program, "uInteractionRadius");
          const uIntStrLoc = gl.getUniformLocation(program, "uInteractionStrength");
          const uAspectLoc = gl.getUniformLocation(program, "uAspect");
          const uRevealLoc = gl.getUniformLocation(program, "uReveal");

          const startNow = performance.now();
          let lastNow = startNow;

          const drawWebGL = (now: number) => {
            if (disposed) return;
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

            const posAlpha = 1 - Math.exp(-dt * 14.0);
            pointer.x += (pointer.tx - pointer.x) * posAlpha;
            pointer.y += (pointer.ty - pointer.y) * posAlpha;
            const targetStrength = pointer.active ? 1.0 : 0.0;
            const strRate = pointer.active ? 11.0 : 4.2;
            pointer.strength +=
              (targetStrength - pointer.strength) * (1 - Math.exp(-dt * strRate));

            gl.viewport(0, 0, targetW, targetH);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);

            gl.useProgram(program);
            gl.enable(gl.BLEND);
            if (supportsMax) {
              gl.blendEquation(MAX_ENUM);
              gl.blendFunc(gl.ONE, gl.ONE);
            } else {
              gl.blendEquation(gl.FUNC_ADD);
              gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            }

            gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
            gl.enableVertexAttribArray(aPosLoc);
            gl.vertexAttribPointer(aPosLoc, 3, gl.FLOAT, false, 0, 0);

            gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
            gl.enableVertexAttribArray(aMetaLoc);
            gl.vertexAttribPointer(aMetaLoc, 4, gl.FLOAT, false, 0, 0);

            const aspect = cssW / Math.max(1, cssH);
            const isMobileCanvas = cssW < 520;
            const pointScale = Math.max(0.72, Math.min(1.06, cssW / 540));

            gl.uniform1f(uTimeLoc, reducedMotion ? 0 : elapsed);
            gl.uniform1f(uMotionLoc, reducedMotion ? 0 : 1);
            gl.uniform1f(uDprLoc, dpr);
            gl.uniform1f(uPointScaleLoc, pointScale);
            gl.uniform2f(
              uTiltLoc,
              pointer.x * 0.022 * pointer.strength,
              -pointer.y * 0.014 * pointer.strength
            );
            gl.uniform2f(uPtrNdcLoc, pointer.x, pointer.y);
            gl.uniform1f(uPtrStrLoc, reducedMotion ? 0 : pointer.strength);
            gl.uniform1f(uIntRadLoc, 0.22);
            gl.uniform1f(uIntStrLoc, isMobileCanvas ? 0.085 : 0.125);
            gl.uniform1f(uAspectLoc, aspect);
            gl.uniform1f(uRevealLoc, 1.0);

            gl.drawArrays(gl.POINTS, 0, activeSample.count);

            if (!reducedMotion) {
              rafId = requestAnimationFrame(drawWebGL);
            }
          };

          const onResize = () => {
            if (reducedMotion) drawWebGL(performance.now());
          };
          window.addEventListener("resize", onResize);
          let inViewport = true;
          const observer = new IntersectionObserver(
            ([entry]) => {
              inViewport = entry.isIntersecting;
              cancelAnimationFrame(rafId);
              if (inViewport && !document.hidden) {
                lastNow = performance.now();
                rafId = requestAnimationFrame(drawWebGL);
              }
            },
            { rootMargin: "120px 0px" }
          );
          observer.observe(canvas);
          const onVisibilityChange = () => {
            cancelAnimationFrame(rafId);
            if (!document.hidden && inViewport && !reducedMotion) {
              lastNow = performance.now();
              rafId = requestAnimationFrame(drawWebGL);
            }
          };
          document.addEventListener("visibilitychange", onVisibilityChange);
          // Render immediately so the portrait never waits on IntersectionObserver
          drawWebGL(performance.now());

          const onContextLost = (e: Event) => {
            e.preventDefault();
            disposed = true;
            cancelAnimationFrame(rafId);
            setRendererMode("canvas2d");
          };
          canvas.addEventListener("webglcontextlost", onContextLost);

          return () => {
            disposed = true;
            observer.disconnect();
            document.removeEventListener("visibilitychange", onVisibilityChange);
            cancelAnimationFrame(rafId);
            canvas.removeEventListener("webglcontextlost", onContextLost);
            window.removeEventListener("resize", onResize);
            if (!reducedMotion) {
              window.removeEventListener("pointermove", onPointerMove);
              canvas.removeEventListener("pointerleave", onPointerLeave);
              canvas.removeEventListener("touchstart", onTouchStart);
              canvas.removeEventListener("touchmove", onTouchMove);
              canvas.removeEventListener("touchend", onTouchEnd);
              canvas.removeEventListener("touchcancel", onTouchEnd);
            }
            gl.deleteBuffer(posBuf);
            gl.deleteBuffer(metaBuf);
            gl.deleteProgram(program);
            gl.deleteShader(vs);
            gl.deleteShader(fs);
          };
        } else {
          console.warn("[HeroPortraitCanvas] Program link error:", gl.getProgramInfoLog(program));
        }
        gl.deleteProgram(program);
      }
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      detachPointer();
      setRendererMode("canvas2d");
      return;
    }

    // Crisp animated Canvas2D fallback on a fresh <canvas> element
    const ctx2d = canvas.getContext("2d", { alpha: true });
    if (!ctx2d) {
      detachPointer();
      setRendererMode("static");
      return;
    }

    const start2d = performance.now();
    let last2d = start2d;
    let fallbackVisible = true;
    const drawFallback2d = (now = performance.now()) => {
      if (disposed || document.hidden || !fallbackVisible) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last2d) / 1000));
      const elapsed = reducedMotion ? 0 : (now - start2d) / 1000;
      last2d = now;

      const posAlpha = 1 - Math.exp(-dt * 14.0);
      pointer.x += (pointer.tx - pointer.x) * posAlpha;
      pointer.y += (pointer.ty - pointer.y) * posAlpha;
      const targetStr = pointer.active ? 1.0 : 0.0;
      pointer.strength +=
        (targetStr - pointer.strength) * (1 - Math.exp(-dt * (pointer.active ? 11.0 : 4.2)));

      const maxDpr = window.innerWidth < 768 ? 1.5 : 1.75;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(120, Math.round(rect.width * dpr));
      const targetH = Math.max(120, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx2d.clearRect(0, 0, targetW, targetH);

      const aspect = targetW / Math.max(1, targetH);
      const camZ = aspect < 1 ? 3.18 : 2.84;
      const cx = targetW * 0.5;
      const cy = targetH * 0.5;
      const step = Math.max(1, Math.floor(activeSample.count / 9000));
      for (let i = 0; i < activeSample.count; i += step) {
        const px = activeSample.positions[i * 3];
        const py = activeSample.positions[i * 3 + 1];
        const seed = activeSample.meta[i * 4 + 3];
        const esc = activeSample.meta[i * 4 + 2];
        const edge = Math.hypot(px / 1.48, (py + 0.04) / 0.88);
        const fade = edge >= 1.08 ? 0 : edge <= 0.76 ? 1 : 1 - (edge - 0.76) / 0.32;
        const pulse = reducedMotion ? 1 : 0.86 + 0.14 * Math.sin(elapsed * 1.2 + seed * 12.56);
        const v = Math.min(255, Math.round(255 * Math.pow(Math.max(0, activeSample.meta[i * 4]), 0.76) * 1.32 * fade * pulse));
        if (v < 8) continue;
        const driftX = reducedMotion ? 0 : Math.sin(elapsed * 1.1 + seed * 12.56) * (0.004 + 0.012 * esc);
        const driftY = reducedMotion ? 0 : Math.cos(elapsed * 0.95 + seed * 15.7) * (0.004 + 0.01 * esc);
        const dist = Math.max(1, camZ - activeSample.positions[i * 3 + 2]);
        let sx = cx + (px + driftX) * 2.82 / (dist * Math.max(0.45, aspect)) * targetW * 0.5;
        let sy = cy - (py + driftY + 0.035) * 2.82 / dist * targetH * 0.5;
        if (pointer.strength > 0.01) {
          const ndcX = ((sx / targetW) * 2 - 1);
          const ndcY = (1 - (sy / targetH) * 2);
          const dx = ndcX - pointer.x;
          const dy = ndcY - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 0.08) {
            const push = Math.exp(-d2 / 0.025) * pointer.strength * 24 * dpr;
            const dLen = Math.hypot(dx, dy) || 1;
            sx += (dx / dLen) * push;
            sy -= (dy / dLen) * push;
          }
        }
        const r = Math.max(0.95, activeSample.meta[i * 4 + 1] * 0.85 * dpr);
        ctx2d.fillStyle = `rgb(${v},${v},${v})`;
        ctx2d.fillRect(sx, sy, r, r);
      }
      if (!reducedMotion && !disposed) {
        rafId = requestAnimationFrame(drawFallback2d);
      }
    };

    const onResize2d = () => { cancelAnimationFrame(rafId); drawFallback2d(performance.now()); };
    drawFallback2d(performance.now());
    window.addEventListener("resize", onResize2d);
    const fallbackObserver = new IntersectionObserver(([entry]) => { fallbackVisible = entry.isIntersecting; onResize2d(); }, {rootMargin:"120px"});
    fallbackObserver.observe(canvas);
    document.addEventListener("visibilitychange", onResize2d);
    return () => {
      fallbackObserver.disconnect();
      document.removeEventListener("visibilitychange", onResize2d);
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize2d);
      if (!reducedMotion) {
        window.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerleave", onPointerLeave);
        canvas.removeEventListener("touchstart", onTouchStart);
        canvas.removeEventListener("touchmove", onTouchMove);
        canvas.removeEventListener("touchend", onTouchEnd);
        canvas.removeEventListener("touchcancel", onTouchEnd);
      }
    };
  }, [activeSample, reducedMotion, rendererMode]);

  return (
    <div
      className="hero-portrait-stage"
      data-portrait-particles={activeSample?.count ?? 0}
      data-portrait-renderer={rendererMode}
    >
      {rendererMode === "static" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={portraitSrc}
          alt="Monochrome portrait of Vaddepally Saicharan"
          className="hero-portrait-canvas"
          style={{ objectFit: "cover", filter: "grayscale(1) contrast(1.1)" }}
        />
      ) : (
        <canvas
          key={rendererMode}
          ref={canvasRef}
          className="hero-portrait-canvas"
          role="img"
          aria-label="Monochrome particle portrait of Vaddepally Saicharan"
        />
      )}
    </div>
  );
});
