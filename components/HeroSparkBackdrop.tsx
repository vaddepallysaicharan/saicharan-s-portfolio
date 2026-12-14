"use client";

import { memo, useEffect, useRef, useState } from "react";
import { LUMINOUS_SPOT_GLSL } from "../lib/particleShader";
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

interface FallbackStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  period: number;
  phase: number;
  lum: number;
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

  // Dedicated hero bridge spark particle (vertex 0 when seeded with negative seed marker)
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

  // Layer A (distant) & Layer B (mid-ground moving) continuous 3D curved trajectories
  float phase = seed * 6.283185;
  float flowAngle = seed * 12.56637 + sin(uTime * 0.14 + phase) * 0.45;
  float flowSpeed = (0.018 + 0.052 * depthW);
  float driftX = cos(flowAngle) * uTime * flowSpeed + sin(uTime * (0.28 + 0.22 * depthW) + phase + aPos.y * 1.4) * (0.07 + 0.08 * depthW);
  float driftY = sin(flowAngle) * uTime * flowSpeed * 0.72 + cos(uTime * (0.24 + 0.19 * depthW) + phase * 1.17 + aPos.x * 1.2) * (0.06 + 0.07 * depthW);
  float driftZ = sin(uTime * (0.22 + 0.14 * depthW) + phase * 1.43) * (0.10 + 0.08 * depthW);

  float parallaxShiftY = uScrollNorm * (0.28 + 0.72 * depthW) * 0.35;
  float rawX = aPos.x + driftX * uMotionScale;
  float rawY = aPos.y + driftY * uMotionScale + parallaxShiftY;
  float wrappedY = mod(rawY + 1.35, 2.70) - 1.35;
  float wrappedX = mod(rawX + 1.45, 2.90) - 1.45;
  float worldZ = aPos.z + driftZ * uMotionScale;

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

  float perspScale = camZ / dist;
  float focalAccent = smoothstep(0.90, 0.992, fract(seed * 23.41));
  float basePt = mix(1.15, 3.25, clamp(size * (1.0 + 0.28 * focalAccent), 0.18, 1.55)) * uPixelRatio * perspScale;
  gl_PointSize = clamp(basePt, 1.05, 6.4 * uPixelRatio);

  float centerBandDist = abs(projX);
  float verticalCenter = abs(projY);
  float readingCalm = mix(0.66, 1.0, smoothstep(0.16, 0.72, centerBandDist) * 0.78 + smoothstep(0.30, 0.86, verticalCenter) * 0.22);

  float twinkle = 0.78 + 0.22 * sin(uTime * (0.95 + 0.60 * depthW) + phase * 2.0) * uMotionScale;
  float wrapFade = (1.0 - smoothstep(1.12, 1.35, abs(wrappedY))) * (1.0 - smoothstep(1.24, 1.45, abs(wrappedX)));
  float alpha = lum * readingCalm * twinkle * wrapFade * uReveal * (0.84 + 0.44 * depthW);

  vAlpha = clamp(alpha, 0.0, 1.0);
  vTone = 0.90 + 0.10 * lum;
}
`;

const FRAGMENT_SHADER = /* glsl */ `
precision mediump float;
varying float vAlpha;
varying float vTone;
${LUMINOUS_SPOT_GLSL}
void main() {
  if (vAlpha <= 0.005) discard;
  float core = 0.0;
  float spot = luminousSpot(gl_PointCoord, core);
  float a = min(1.0, spot * pow(clamp(vAlpha, 0.0, 1.0), 0.76) * 1.28);
  if (a < 0.006) discard;
  float silver = min(1.0, vTone + core * 0.28);
  gl_FragColor = vec4(silver * a, silver * a, silver * a, a);
}
`;

const STAR_VERTEX_SHADER = /* glsl */ `
attribute vec3 aStart;
attribute vec3 aDir;
attribute vec4 aQuad;     // x=along(0..1), y=across(-1..1), z=length, w=speed
attribute vec4 aStarMeta; // x=periodSec, y=phaseOffset, z=lum, w=thicknessPx

uniform float uTime;
uniform float uMotionScale;
uniform float uScrollNorm;
uniform vec2 uPointer;
uniform vec2 uViewport;
uniform float uPixelRatio;
uniform float uAspect;
uniform float uReveal;

varying float vAlong;
varying float vAcross;
varying float vAlpha;

void main() {
  if (uMotionScale < 0.1) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vAlong = 0.0;
    vAcross = 0.0;
    vAlpha = 0.0;
    return;
  }

  float along = aQuad.x;
  float across = aQuad.y;
  float trailLen = aQuad.z;
  float speed = aQuad.w;

  float period = aStarMeta.x;
  float phase = aStarMeta.y;
  float lum = aStarMeta.z;
  float thicknessPx = aStarMeta.w;

  float cycle = fract((uTime + phase) / period);
  // Active travel window [0.06 .. 0.78] with natural quiet gaps between passes
  float activeT = clamp((cycle - 0.06) / 0.72, 0.0, 1.0);
  float lifeFade = sin(activeT * 3.14159265);
  if (cycle < 0.06 || cycle > 0.78 || lifeFade <= 0.005) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vAlong = 0.0;
    vAcross = 0.0;
    vAlpha = 0.0;
    return;
  }

  float travelDist = (activeT - 0.5) * speed * period * 0.72;
  vec3 headPos = aStart + aDir * travelDist;
  headPos.y = mod(headPos.y + uScrollNorm * 0.22 + 1.3, 2.6) - 1.3;
  vec3 worldPos = headPos - aDir * (trailLen * (1.0 - along));

  // Subtle curved arc along trajectory
  vec3 curvePerp = vec3(-aDir.y, aDir.x, 0.0);
  worldPos += curvePerp * sin(activeT * 3.14159265) * 0.04 * (1.0 - along);

  worldPos.x = worldPos.x * (uAspect < 0.85 ? 1.1 : 1.38) + uPointer.x * 0.045;
  worldPos.y += uPointer.y * 0.032;

  float camZ = 2.6;
  float dist = max(0.95, camZ - worldPos.z);
  float focal = 2.25;
  vec2 ndc = vec2(
    (worldPos.x * focal) / (dist * max(0.5, uAspect)),
    (worldPos.y * focal) / dist
  );

  // Screen-space velocity-aligned perpendicular normal for tapered ribbon
  vec2 dirScreen = normalize(vec2(aDir.x / max(0.5, uAspect), aDir.y) + vec2(0.0001));
  vec2 perpScreen = vec2(-dirScreen.y, dirScreen.x);

  float taper = mix(0.22, 1.15, along * along);
  float halfWidthPx = thicknessPx * taper * uPixelRatio * (camZ / dist);
  vec2 offsetNdc = perpScreen * across * (halfWidthPx / max(vec2(1.0), uViewport * 0.5));

  gl_Position = vec4(ndc + offsetNdc, 0.0, 1.0);

  // Keep central text lanes calm and legible
  float centerBand = abs(ndc.x);
  float readingCalm = mix(0.45, 1.0, smoothstep(0.18, 0.78, centerBand));

  vAlong = along;
  vAcross = across;
  vAlpha = lum * lifeFade * readingCalm * uReveal;
}
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
precision mediump float;
varying float vAlong;
varying float vAcross;
varying float vAlpha;

void main() {
  if (vAlpha <= 0.004) discard;
  float crossFade = exp(-vAcross * vAcross * 4.0);
  float trailDecay = pow(clamp(vAlong, 0.0, 1.0), 2.25);
  float headDist = (1.0 - vAlong) * 5.2;
  float headCore = exp(-(headDist * headDist + vAcross * vAcross * 2.4)) * 1.22;
  float headHalo = exp(-(headDist * headDist * 0.35 + vAcross * vAcross * 1.05)) * 0.36;

  float intensity = (trailDecay * 0.78 + headCore + headHalo) * crossFade * vAlpha;
  if (intensity <= 0.005) discard;
  float silver = min(1.0, 0.92 + headCore * 0.22);
  gl_FragColor = vec4(silver * intensity, silver * intensity, silver * intensity, min(1.0, intensity));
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

function linkShaderProgram(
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
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

/**
 * Shared persistent 3D WebGL living particle universe fixed behind every section
 * of the interactive portfolio (`Hero`, `About`, `Technology Universe`, `Projects`,
 * `My Journey`, `Contact`, and `Footer`). Features 3 coordinated particle layers:
 * distant luminous cores, mid-ground spatial particles, and GPU-tapered shooting-star trails.
 */
export const HeroSparkBackdrop = memo(function HeroSparkBackdrop({
  fromSparkCompletion,
  reducedMotion,
}: HeroSparkBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [forceCanvas2d, setForceCanvas2d] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const params = new URLSearchParams(window.location.search);
    const force2d =
      forceCanvas2d || params.get("fallback") === "canvas2d";
    const width = window.innerWidth;
    const isMobile = width < 768;
    const hardwareThreads =
      typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4;
    const particleCount = isMobile
      ? 720
      : hardwareThreads >= 8
        ? 2150
        : 1550;
    const starCount = isMobile ? 10 : 18;

    const totalVertices = particleCount + 1;
    const positions = new Float32Array(totalVertices * 3);
    const meta = new Float32Array(totalVertices * 4);

    positions[0] = 0;
    positions[1] = 0;
    positions[2] = 0;
    meta[0] = 1;
    meta[1] = 1.5;
    meta[2] = 1;
    meta[3] = -1;

    const rand = createPrng(9041);
    const fallbackMotes: FallbackMote[] = [];

    for (let i = 1; i < totalVertices; i++) {
      const tierRoll = rand();
      const depthW =
        tierRoll < 0.45
          ? 0.14 + rand() * 0.24
          : tierRoll < 0.84
            ? 0.42 + rand() * 0.30
            : 0.78 + rand() * 0.22;

      const x = (rand() - 0.5) * 2.8;
      const y = (rand() - 0.5) * 2.6;
      const z = (depthW - 0.5) * 2.2;
      const lum =
        tierRoll < 0.45
          ? 0.20 + rand() * 0.18
          : tierRoll < 0.84
            ? 0.38 + rand() * 0.26
            : 0.68 + rand() * 0.28;
      const size =
        tierRoll < 0.45
          ? 0.28 + rand() * 0.22
          : tierRoll < 0.84
            ? 0.48 + rand() * 0.28
            : 0.80 + rand() * 0.34;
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
          vx: (rand() - 0.5) * 0.008 * depthW,
          vy: (-0.002 - rand() * 0.004) * depthW,
          phase: seed * Math.PI * 2,
        });
      }
    }

    // Layer C: GPU Shooting-Star ribbon quads (6 vertices per star)
    const starVerts = starCount * 6;
    const starStart = new Float32Array(starVerts * 3);
    const starDir = new Float32Array(starVerts * 3);
    const starQuad = new Float32Array(starVerts * 4);
    const starMeta = new Float32Array(starVerts * 4);
    const fallbackStars: FallbackStar[] = [];

    const quadCoords: readonly [number, number][] = [
      [0, -1],
      [1, -1],
      [1, 1],
      [0, -1],
      [1, 1],
      [0, 1],
    ];

    for (let s = 0; s < starCount; s++) {
      const sx = (rand() - 0.5) * 1.9;
      const sy = (rand() - 0.5) * 1.5;
      const sz = (rand() - 0.35) * 1.2;

      // Varied natural diagonal angles across left/right/downward drifts
      const baseAngle =
        rand() < 0.55
          ? -0.32 - rand() * 0.48
          : -Math.PI + 0.32 + rand() * 0.48;
      const dx = Math.cos(baseAngle);
      const dy = Math.sin(baseAngle);
      const dz = (rand() - 0.5) * 0.25;
      const dLen = Math.hypot(dx, dy, dz) || 1;
      const nx = dx / dLen;
      const ny = dy / dLen;
      const nz = dz / dLen;

      const trailLen = 0.18 + rand() * 0.24;
      const speed = 0.26 + rand() * 0.22;
      const period = 6.2 + rand() * 6.8;
      const phaseOffset = rand() * period;
      const lum = 0.48 + rand() * 0.34;
      const thickness = 1.15 + rand() * 0.75;

      fallbackStars.push({
        x: 0.15 + rand() * 0.7,
        y: 0.1 + rand() * 0.65,
        vx: nx * speed * 0.6,
        vy: -ny * speed * 0.6,
        len: 48 + rand() * 58,
        period,
        phase: phaseOffset,
        lum,
      });

      for (let v = 0; v < 6; v++) {
        const vi = s * 6 + v;
        const v3 = vi * 3;
        const v4 = vi * 4;
        starStart[v3] = sx;
        starStart[v3 + 1] = sy;
        starStart[v3 + 2] = sz;
        starDir[v3] = nx;
        starDir[v3 + 1] = ny;
        starDir[v3 + 2] = nz;
        starQuad[v4] = quadCoords[v][0];
        starQuad[v4 + 1] = quadCoords[v][1];
        starQuad[v4 + 2] = trailLen;
        starQuad[v4 + 3] = speed;
        starMeta[v4] = period;
        starMeta[v4 + 1] = phaseOffset;
        starMeta[v4 + 2] = lum;
        starMeta[v4 + 3] = thickness;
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

      const ptProg = linkShaderProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);
      const starProg = linkShaderProgram(gl, STAR_VERTEX_SHADER, STAR_FRAGMENT_SHADER);

      if (ptProg && starProg) {
        const posBuf = gl.createBuffer();
        const metaBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
        gl.bufferData(gl.ARRAY_BUFFER, meta, gl.STATIC_DRAW);

        const sStartBuf = gl.createBuffer();
        const sDirBuf = gl.createBuffer();
        const sQuadBuf = gl.createBuffer();
        const sMetaBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, sStartBuf);
        gl.bufferData(gl.ARRAY_BUFFER, starStart, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, sDirBuf);
        gl.bufferData(gl.ARRAY_BUFFER, starDir, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, sQuadBuf);
        gl.bufferData(gl.ARRAY_BUFFER, starQuad, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, sMetaBuf);
        gl.bufferData(gl.ARRAY_BUFFER, starMeta, gl.STATIC_DRAW);

        const aPosLoc = gl.getAttribLocation(ptProg, "aPos");
        const aMetaLoc = gl.getAttribLocation(ptProg, "aMeta");
        const uTimeLoc = gl.getUniformLocation(ptProg, "uTime");
        const uMotionLoc = gl.getUniformLocation(ptProg, "uMotionScale");
        const uScrollLoc = gl.getUniformLocation(ptProg, "uScrollNorm");
        const uPtrLoc = gl.getUniformLocation(ptProg, "uPointer");
        const uDprLoc = gl.getUniformLocation(ptProg, "uPixelRatio");
        const uAspectLoc = gl.getUniformLocation(ptProg, "uAspect");
        const uRevealLoc = gl.getUniformLocation(ptProg, "uReveal");
        const uBridgeLoc = gl.getUniformLocation(ptProg, "uBridgeSparkT");

        const aSStart = gl.getAttribLocation(starProg, "aStart");
        const aSDir = gl.getAttribLocation(starProg, "aDir");
        const aSQuad = gl.getAttribLocation(starProg, "aQuad");
        const aSMeta = gl.getAttribLocation(starProg, "aStarMeta");
        const uSTime = gl.getUniformLocation(starProg, "uTime");
        const uSMotion = gl.getUniformLocation(starProg, "uMotionScale");
        const uSScroll = gl.getUniformLocation(starProg, "uScrollNorm");
        const uSPtr = gl.getUniformLocation(starProg, "uPointer");
        const uSViewport = gl.getUniformLocation(starProg, "uViewport");
        const uSDpr = gl.getUniformLocation(starProg, "uPixelRatio");
        const uSAspect = gl.getUniformLocation(starProg, "uAspect");
        const uSReveal = gl.getUniformLocation(starProg, "uReveal");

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
          const aspect = cssW / Math.max(1, cssH);
          const reveal = reducedMotion ? 1 : Math.min(1, Math.max(0.25, elapsedSec / 1.1));
          const bridgeT = fromSparkCompletion
            ? reducedMotion
              ? 1
              : Math.min(1, elapsedSec / 1.55)
            : -1;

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

          // Pass 1: Distant & Mid-ground spatial luminous particles
          gl.useProgram(ptProg);
          gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
          gl.enableVertexAttribArray(aPosLoc);
          gl.vertexAttribPointer(aPosLoc, 3, gl.FLOAT, false, 0, 0);

          gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
          gl.enableVertexAttribArray(aMetaLoc);
          gl.vertexAttribPointer(aMetaLoc, 4, gl.FLOAT, false, 0, 0);

          gl.uniform1f(uTimeLoc, reducedMotion ? 0 : simTime);
          gl.uniform1f(uMotionLoc, reducedMotion ? 0 : 1);
          gl.uniform1f(uScrollLoc, scrollNorm);
          gl.uniform2f(uPtrLoc, pointer.x, -pointer.y);
          gl.uniform1f(uDprLoc, dpr);
          gl.uniform1f(uAspectLoc, aspect);
          gl.uniform1f(uRevealLoc, reveal);
          gl.uniform1f(uBridgeLoc, bridgeT);
          gl.drawArrays(gl.POINTS, 0, totalVertices);
          gl.disableVertexAttribArray(aPosLoc);
          gl.disableVertexAttribArray(aMetaLoc);

          // Pass 2: Tapered Shooting-Star trails
          if (!reducedMotion) {
            gl.useProgram(starProg);
            gl.bindBuffer(gl.ARRAY_BUFFER, sStartBuf);
            gl.enableVertexAttribArray(aSStart);
            gl.vertexAttribPointer(aSStart, 3, gl.FLOAT, false, 0, 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, sDirBuf);
            gl.enableVertexAttribArray(aSDir);
            gl.vertexAttribPointer(aSDir, 3, gl.FLOAT, false, 0, 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, sQuadBuf);
            gl.enableVertexAttribArray(aSQuad);
            gl.vertexAttribPointer(aSQuad, 4, gl.FLOAT, false, 0, 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, sMetaBuf);
            gl.enableVertexAttribArray(aSMeta);
            gl.vertexAttribPointer(aSMeta, 4, gl.FLOAT, false, 0, 0);

            gl.uniform1f(uSTime, simTime);
            gl.uniform1f(uSMotion, 1);
            gl.uniform1f(uSScroll, scrollNorm);
            gl.uniform2f(uSPtr, pointer.x, -pointer.y);
            gl.uniform2f(uSViewport, targetW, targetH);
            gl.uniform1f(uSDpr, dpr);
            gl.uniform1f(uSAspect, aspect);
            gl.uniform1f(uSReveal, reveal);
            gl.drawArrays(gl.TRIANGLES, 0, starVerts);

            gl.disableVertexAttribArray(aSStart);
            gl.disableVertexAttribArray(aSDir);
            gl.disableVertexAttribArray(aSQuad);
            gl.disableVertexAttribArray(aSMeta);
          }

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
        const onContextLost = (e: Event) => {
          e.preventDefault();
          disposed = true;
          cancelAnimationFrame(rafId);
          setForceCanvas2d(true);
        };

        document.addEventListener("visibilitychange", onVisibilityChange);
        window.addEventListener("resize", onResize, { passive: true });
        canvas.addEventListener("webglcontextlost", onContextLost);
        rafId = requestAnimationFrame(renderWebGL);

        return () => {
          disposed = true;
          cancelAnimationFrame(rafId);
          document.removeEventListener("visibilitychange", onVisibilityChange);
          window.removeEventListener("resize", onResize);
          canvas.removeEventListener("webglcontextlost", onContextLost);
          if (!reducedMotion) {
            window.removeEventListener("pointermove", onPointerMove);
          }
          gl.deleteBuffer(posBuf);
          gl.deleteBuffer(metaBuf);
          gl.deleteBuffer(sStartBuf);
          gl.deleteBuffer(sDirBuf);
          gl.deleteBuffer(sQuadBuf);
          gl.deleteBuffer(sMetaBuf);
          gl.deleteProgram(ptProg);
          gl.deleteProgram(starProg);
        };
      }
      if (ptProg) gl.deleteProgram(ptProg);
      if (starProg) gl.deleteProgram(starProg);
    }

    if (gl && !force2d) {
      window.removeEventListener("pointermove", onPointerMove);
      setForceCanvas2d(true);
      return;
    }
    // Graceful Canvas2D fallback (with tapered shooting-star streaks + 3D motes)
    const ctx2d = canvas.getContext("2d", { alpha: false });
    if (!ctx2d) { window.removeEventListener("pointermove", onPointerMove); return; }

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
        const v = Math.min(255, Math.round(255 * Math.pow(m.lum, 0.75) * 1.2));
        const s = m.size * dpr;
        ctx2d.fillStyle = `rgba(${v},${v},${v},0.85)`;
        ctx2d.fillRect(px - s * 0.5, py - s * 0.5, s, s);
      }

      if (!reducedMotion) {
        for (let i = 0; i < fallbackStars.length; i++) {
          const st = fallbackStars[i];
          const cyc = ((simTime + st.phase) / st.period) % 1;
          if (cyc < 0.08 || cyc > 0.72) continue;
          const act = (cyc - 0.08) / 0.64;
          const fade = Math.sin(act * Math.PI) * st.lum;
          const hx = (st.x + st.vx * (act - 0.5) * 1.6) * targetW;
          const hy = (st.y + st.vy * (act - 0.5) * 1.6) * targetH;
          const dirLen = Math.hypot(st.vx, st.vy) || 1;
          const tx = hx - (st.vx / dirLen) * st.len * dpr;
          const ty = hy - (st.vy / dirLen) * st.len * dpr;
          const grad = ctx2d.createLinearGradient(tx, ty, hx, hy);
          grad.addColorStop(0, "rgba(255,255,255,0)");
          grad.addColorStop(1, `rgba(255,255,255,${fade.toFixed(2)})`);
          ctx2d.strokeStyle = grad;
          ctx2d.lineWidth = 1.4 * dpr;
          ctx2d.beginPath();
          ctx2d.moveTo(tx, ty);
          ctx2d.lineTo(hx, hy);
          ctx2d.stroke();
        }
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render2D);
      }
    };

    const resume2d = () => {
      cancelAnimationFrame(rafId);
      if (!document.hidden) { lastNow = performance.now(); rafId = requestAnimationFrame(render2D); }
    };
    document.addEventListener("visibilitychange", resume2d);
    window.addEventListener("resize", resume2d);
    rafId = requestAnimationFrame(render2D);
    return () => {
      document.removeEventListener("visibilitychange", resume2d);
      window.removeEventListener("resize", resume2d);
      disposed = true;
      cancelAnimationFrame(rafId);
      if (!reducedMotion) {
        window.removeEventListener("pointermove", onPointerMove);
      }
    };
  }, [forceCanvas2d, fromSparkCompletion, reducedMotion]);

  return (
    <canvas
      key={forceCanvas2d ? "2d" : "gpu"}
      ref={canvasRef}
      aria-hidden="true"
      className="hero-spark-backdrop"
    />
  );
});
