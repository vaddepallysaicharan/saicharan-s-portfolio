"use client";

import { memo, useEffect, useRef } from "react";
import { createPrng } from "../lib/prng";

export interface HeroSparkBackdropProps {
  /** True when entered continuously at completion of Scene 6; triggers incoming bridge spark. */
  fromSparkCompletion: boolean;
  reducedMotion: boolean;
}

interface FallbackMote {
  x: number;
  y: number;
  z: number;
  lum: number;
  size: number;
  vx: number;
  vy: number;
  phase: number;
}

const VERTEX_SHADER = /* glsl */ `
attribute vec3 aPos;
attribute vec4 aMeta; // x=lum, y=size, z=depthWeight(0..1), w=seed

uniform float uTime;
uniform float uMotionScale;
uniform float uScrollNorm;
uniform vec2 uPointer;
uniform float uPixelRatio;
uniform float uAspect;
uniform float uReveal;
uniform float uBridgeSparkT; // 0..1 when entering from Spark completion, -1 otherwise

varying float vAlpha;
varying float vTone;

void main() {
  float lum = aMeta.x;
  float size = aMeta.y;
  float depthW = aMeta.z;
  float seed = aMeta.w;

  // Dedicated hero bridge spark particle (vertex 0 when seeded with negative lum marker)
  if (seed < 0.0) {
    if (uBridgeSparkT < 0.0 || uBridgeSparkT >= 1.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vAlpha = 0.0;
      vTone = 1.0;
      return;
    }
    float ease = 1.0 - pow(1.0 - uBridgeSparkT, 3.0);
    float targetX = uAspect < 0.85 ? 0.0 : 0.44;
    float targetY = uAspect < 0.85 ? 0.5 : 0.16;
    vec2 bp = mix(vec2(0.0, 0.04), vec2(targetX, targetY), ease) + uPointer * 0.025;
    gl_Position = vec4(bp, 0.0, 1.0);
    gl_PointSize = (6.8 - 2.6 * ease) * uPixelRatio;
    vAlpha = max(0.0, (1.0 - smoothstep(0.68, 1.0, uBridgeSparkT)) * 0.94);
    vTone = 1.0;
    return;
  }

  // Smooth, clearly visible continuous 3D curved organic motion across depth layers
  float phase = seed * 6.283185;
  float flowAngle = seed * 12.56637 + sin(uTime * 0.14 + phase) * 0.45;
  float flowSpeed = (0.018 + 0.048 * depthW);
  float driftX = cos(flowAngle) * uTime * flowSpeed + sin(uTime * (0.28 + 0.22 * depthW) + phase + aPos.y * 1.4) * (0.07 + 0.08 * depthW);
  float driftY = sin(flowAngle) * uTime * flowSpeed * 0.72 + cos(uTime * (0.24 + 0.19 * depthW) + phase * 1.17 + aPos.x * 1.2) * (0.06 + 0.07 * depthW);
  float driftZ = sin(uTime * (0.22 + 0.14 * depthW) + phase * 1.43) * (0.10 + 0.08 * depthW);

  // Seamless wrapping continuous parallax displacement during vertical website scrolling
  float parallaxShiftY = uScrollNorm * (0.28 + 0.72 * depthW) * 0.35;
  float rawX = aPos.x + driftX * uMotionScale;
  float rawY = aPos.y + driftY * uMotionScale + parallaxShiftY;
  float wrappedY = mod(rawY + 1.35, 2.70) - 1.35;
  float wrappedX = mod(rawX + 1.45, 2.90) - 1.45;
  float worldZ = aPos.z + driftZ * uMotionScale;

  // Restrained 3D cursor depth parallax
  vec3 pos = vec3(
    wrappedX * (uAspect < 0.85 ? 1.15 : 1.42) + uPointer.x * (0.022 + 0.048 * depthW) * uMotionScale,
    wrappedY + uPointer.y * (0.018 + 0.036 * depthW) * uMotionScale,
    worldZ
  );

  float camZ = 2.6;
  float dist = max(0.85, camZ - pos.z);
  float focal = 2.25;
  float projX = (pos.x * focal) / (dist * max(0.5, uAspect));
  float projY = (pos.y * focal) / dist;

  gl_Position = vec4(projX, projY, 0.0, 1.0);

  // Perspective attenuation + 4-tier optical sizing (microscopic dust -> bright foreground accents)
  float perspScale = camZ / dist;
  float focalAccent = smoothstep(0.92, 0.992, fract(seed * 23.41));
  float basePt = mix(0.88, 2.72, clamp(size * (1.0 + 0.25 * focalAccent), 0.15, 1.5)) * uPixelRatio * perspScale;
  gl_PointSize = clamp(basePt, 0.85, 5.4 * uPixelRatio);

  // Reading-safe editorial contrast mask: preserve generous crisp luminance in margins & inter-section space
  // while keeping central text lanes restful and non-distracting.
  float centerBandDist = abs(projX);
  float verticalCenter = abs(projY);
  float readingCalm = mix(0.56, 1.0, smoothstep(0.16, 0.72, centerBandDist) * 0.78 + smoothstep(0.30, 0.86, verticalCenter) * 0.22);

  float twinkle = 0.78 + 0.22 * sin(uTime * (0.85 + 0.55 * depthW) + phase * 2.0) * uMotionScale;
  float wrapFade = (1.0 - smoothstep(1.12, 1.35, abs(wrappedY))) * (1.0 - smoothstep(1.24, 1.45, abs(wrappedX)));
  float alpha = lum * readingCalm * twinkle * wrapFade * uReveal * (0.68 + 0.36 * depthW);

  vAlpha = clamp(alpha, 0.0, 0.96);
  vTone = 0.80 + 0.20 * lum;
}
`;

const FRAGMENT_SHADER = /* glsl */ `
precision mediump float;
varying float vAlpha;
varying float vTone;

void main() {
  if (vAlpha <= 0.005) discard;
  vec2 centered = gl_PointCoord - vec2(0.5);
  float r2 = dot(centered, centered) * 4.0;
  if (r2 >= 1.0) discard;

  // High-definition 3-tier optical profile: sharp pinpoint core + silver disc + subtle halo
  float pinpoint = exp(-r2 * 15.5) * 0.96;
  float disc = exp(-r2 * 4.8) * 0.36;
  float corona = exp(-r2 * 1.8) * 0.16;
  float edge = 1.0 - smoothstep(0.72, 1.0, sqrt(r2));
  float a = (pinpoint + disc + corona) * edge * vAlpha;
  if (a < 0.006) discard;

  float silver = min(1.0, vTone + pinpoint * 0.16);
  gl_FragColor = vec4(silver * a, silver * a, silver * a, a);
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

/**
 * Shared persistent 3D WebGL living particle universe fixed behind every section
 * of the interactive portfolio (`Hero`, `About`, `Technology Universe`, `Projects`,
 * `My Journey`, `Contact`, and `Footer`), with Canvas2D graceful fallback and
 * automatic hidden-tab / reduced-motion power throttling.
 */
export const HeroSparkBackdrop = memo(function HeroSparkBackdrop({
  fromSparkCompletion,
  reducedMotion,
}: HeroSparkBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const params = new URLSearchParams(window.location.search);
    const force2d = params.get("fallback") === "canvas2d";
    const width = window.innerWidth;
    const isMobile = width < 768;
    const hardwareThreads =
      typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4;
    const particleCount = isMobile
      ? 960
      : hardwareThreads >= 8
        ? 2350
        : 1650;

    // Vertex 0 reserved for optional Hero handoff spark, remaining 1..particleCount for 3D cosmos
    const totalVertices = particleCount + 1;
    const positions = new Float32Array(totalVertices * 3);
    const meta = new Float32Array(totalVertices * 4);

    positions[0] = 0;
    positions[1] = 0;
    positions[2] = 0;
    meta[0] = 1;
    meta[1] = 1.5;
    meta[2] = 1;
    meta[3] = -1; // Marker for bridge spark vertex

    const rand = createPrng(9041);
    const fallbackMotes: FallbackMote[] = [];

    for (let i = 1; i < totalVertices; i++) {
      const tierRoll = rand();
      // 4-tier hierarchy: distant dust (45%), mid ambient (36%), luminous drifting (13%), bright foreground accents (6%)
      const depthW =
        tierRoll < 0.45
          ? 0.14 + rand() * 0.24
          : tierRoll < 0.81
            ? 0.42 + rand() * 0.28
            : tierRoll < 0.94
              ? 0.72 + rand() * 0.18
              : 0.91 + rand() * 0.09;

      const x = (rand() - 0.5) * 2.8;
      const y = (rand() - 0.5) * 2.6;
      const z = (depthW - 0.5) * 2.2;
      const lum =
        tierRoll < 0.45
          ? 0.16 + rand() * 0.18
          : tierRoll < 0.81
            ? 0.34 + rand() * 0.24
            : tierRoll < 0.94
              ? 0.58 + rand() * 0.26
              : 0.82 + rand() * 0.18;
      const size =
        tierRoll < 0.45
          ? 0.28 + rand() * 0.22
          : tierRoll < 0.81
            ? 0.48 + rand() * 0.26
            : tierRoll < 0.94
              ? 0.72 + rand() * 0.28
              : 0.95 + rand() * 0.32;
      const seed = rand();

      const p3 = i * 3;
      positions[p3] = x;
      positions[p3 + 1] = y;
      positions[p3 + 2] = z;

      const p4 = i * 4;
      meta[p4] = lum;
      meta[p4 + 1] = size;
      meta[p4 + 2] = depthW;
      meta[p4 + 3] = seed;

      if (i <= 240) {
        fallbackMotes.push({
          x: rand(),
          y: rand(),
          z: depthW,
          lum,
          size: 1.6 + size * 2.8,
          vx: (rand() - 0.5) * 0.004 * depthW,
          vy: (-0.0014 - rand() * 0.0028) * depthW,
          phase: seed * Math.PI * 2,
        });
      }
    }

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotion) return;
      pointer.tx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointer.ty = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    if (!reducedMotion) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
    }

    const gl = !force2d
      ? ((canvas.getContext("webgl2", {
          alpha: true,
          premultipliedAlpha: true,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference: isMobile ? "default" : "low-power",
        }) ??
          canvas.getContext("webgl", {
            alpha: true,
            premultipliedAlpha: true,
            antialias: false,
            depth: false,
            stencil: false,
            powerPreference: isMobile ? "default" : "low-power",
          })) as WebGL2RenderingContext | WebGLRenderingContext | null)
      : null;

    let rafId = 0;
    let disposed = false;
    let lastNow = performance.now();
    const mountNow = lastNow;
    let simTime = 0;
    let smoothScrollY = window.scrollY || 0;

    if (gl) {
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
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      const program = gl.createProgram();

      if (vs && fs && program) {
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);

        if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
          const posBuf = gl.createBuffer();
          const metaBuf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
          gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
          gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
          gl.bufferData(gl.ARRAY_BUFFER, meta, gl.STATIC_DRAW);

          const aPosLoc = gl.getAttribLocation(program, "aPos");
          const aMetaLoc = gl.getAttribLocation(program, "aMeta");
          const uTimeLoc = gl.getUniformLocation(program, "uTime");
          const uMotionLoc = gl.getUniformLocation(program, "uMotionScale");
          const uScrollLoc = gl.getUniformLocation(program, "uScrollNorm");
          const uPtrLoc = gl.getUniformLocation(program, "uPointer");
          const uDprLoc = gl.getUniformLocation(program, "uPixelRatio");
          const uAspectLoc = gl.getUniformLocation(program, "uAspect");
          const uRevealLoc = gl.getUniformLocation(program, "uReveal");
          const uBridgeLoc = gl.getUniformLocation(program, "uBridgeSparkT");

          const renderWebGL = (now: number) => {
            if (disposed) return;
            if (document.hidden && !reducedMotion) {
              rafId = 0;
              return;
            }
            const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
            lastNow = now;
            if (!reducedMotion) {
              simTime += dt;
            }
            const elapsedSec = (now - mountNow) / 1000;

            const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
            const cssW = Math.max(1, window.innerWidth);
            const cssH = Math.max(1, window.innerHeight);
            const targetW = Math.round(cssW * dpr);
            const targetH = Math.round(cssH * dpr);
            if (canvas.width !== targetW || canvas.height !== targetH) {
              canvas.width = targetW;
              canvas.height = targetH;
            }

            pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3.5);
            pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3.5);

            const targetScroll = window.scrollY || 0;
            smoothScrollY += (targetScroll - smoothScrollY) * Math.min(1, dt * 9.0);
            const scrollNorm = smoothScrollY / Math.max(420, cssH);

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

            const reveal = reducedMotion ? 1 : Math.min(1, Math.max(0.25, elapsedSec / 1.1));
            const bridgeT = fromSparkCompletion
              ? reducedMotion
                ? 1
                : Math.min(1, elapsedSec / 1.55)
              : -1;

            gl.uniform1f(uTimeLoc, reducedMotion ? 0 : simTime);
            gl.uniform1f(uMotionLoc, reducedMotion ? 0 : 1);
            gl.uniform1f(uScrollLoc, scrollNorm);
            gl.uniform2f(uPtrLoc, pointer.x, -pointer.y);
            gl.uniform1f(uDprLoc, dpr);
            gl.uniform1f(uAspectLoc, cssW / Math.max(1, cssH));
            gl.uniform1f(uRevealLoc, reveal);
            gl.uniform1f(uBridgeLoc, bridgeT);

            gl.drawArrays(gl.POINTS, 0, totalVertices);

            if (!reducedMotion) {
              rafId = requestAnimationFrame(renderWebGL);
            }
          };

          const onVisibilityChange = () => {
            if (!document.hidden && !disposed && !reducedMotion && rafId === 0) {
              lastNow = performance.now();
              rafId = requestAnimationFrame(renderWebGL);
            }
          };
          const onResize = () => {
            if (reducedMotion) renderWebGL(performance.now());
          };

          document.addEventListener("visibilitychange", onVisibilityChange);
          window.addEventListener("resize", onResize, { passive: true });
          rafId = requestAnimationFrame(renderWebGL);

          return () => {
            disposed = true;
            cancelAnimationFrame(rafId);
            document.removeEventListener("visibilitychange", onVisibilityChange);
            window.removeEventListener("resize", onResize);
            if (!reducedMotion) {
              window.removeEventListener("pointermove", onPointerMove);
            }
            gl.deleteBuffer(posBuf);
            gl.deleteBuffer(metaBuf);
            gl.deleteProgram(program);
            gl.deleteShader(vs);
            gl.deleteShader(fs);
          };
        }
        gl.deleteProgram(program);
      }
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
    }

    // Graceful Canvas2D persistent particle fallback when WebGL is unavailable
    const ctx2d = canvas.getContext("2d", { alpha: false });
    if (!ctx2d) return;

    const render2D = (now: number) => {
      if (disposed) return;
      if (document.hidden && !reducedMotion) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      if (!reducedMotion) simTime += dt;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const cssW = window.innerWidth;
      const cssH = window.innerHeight;
      const targetW = Math.max(1, Math.round(cssW * dpr));
      const targetH = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx2d.fillStyle = "#000000";
      ctx2d.fillRect(0, 0, targetW, targetH);

      const scrollFrac = ((window.scrollY || 0) / Math.max(1, cssH)) * 0.25;
      for (let i = 0; i < fallbackMotes.length; i++) {
        const m = fallbackMotes[i];
        if (!reducedMotion) {
          m.x = (m.x + m.vx * dt + 1) % 1;
          m.y = (m.y + m.vy * dt + 1) % 1;
        }
        const pyFrac = (m.y + scrollFrac * m.z) % 1;
        const px = m.x * targetW + pointer.x * 14 * dpr * m.z;
        const py = pyFrac * targetH + pointer.y * 10 * dpr * m.z;
        const v = Math.round(255 * m.lum);
        const s = m.size * dpr;
        ctx2d.fillStyle = `rgba(${v},${v},${v},0.85)`;
        ctx2d.fillRect(px - s * 0.5, py - s * 0.5, s, s);
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render2D);
      }
    };

    rafId = requestAnimationFrame(render2D);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (!reducedMotion) {
        window.removeEventListener("pointermove", onPointerMove);
      }
    };
  }, [fromSparkCompletion, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="hero-spark-backdrop"
    />
  );
});
