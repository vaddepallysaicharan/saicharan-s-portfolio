"use client";

import type { MutableRefObject } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { buildContactFormation } from "../lib/contactBuilder";
import { LUMINOUS_SPOT_GLSL } from "../lib/particleShader";

export interface ContactParticleCanvasProps {
  footerDisperseRef: MutableRefObject<number>;
  reducedMotion: boolean;
}

const LINE_VERTEX_SHADER = `
  attribute vec3 aPosition;
  attribute float aAlpha;

  uniform mat4 uViewProj;
  uniform vec2 uPointerNdc;
  uniform float uPointerStrength;
  uniform float uDisperse;
  uniform float uReducedMotion;

  varying float vAlpha;

  void main() {
    float easedDisperse = uDisperse * uDisperse * (3.0 - 2.0 * uDisperse);
    vec3 dispersedPos = aPosition * (1.0 + easedDisperse * 0.72);
    vec4 clip = uViewProj * vec4(dispersedPos, 1.0);
    gl_Position = clip;

    vec2 ndc = clip.xy / max(0.25, clip.w);
    float dist = length(ndc - uPointerNdc);
    float prox = exp(-dist * dist * 16.0) * uPointerStrength * mix(1.0, 0.0, uReducedMotion);

    float fade = max(0.0, 1.0 - easedDisperse * 0.92);
    vAlpha = (aAlpha + prox * 0.20) * fade;
  }
`;

const LINE_FRAGMENT_SHADER = `
  precision mediump float;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.008) discard;
    gl_FragColor = vec4(0.86, 0.86, 0.86, clamp(vAlpha, 0.0, 0.72));
  }
`;

const PARTICLE_VERTEX_SHADER = `
  attribute vec3 aPosition;
  attribute vec3 aDriftTarget;
  attribute vec4 aMeta; // x=lum, y=sizeScale, z=sparkKeep, w=seed

  uniform mat4 uViewProj;
  uniform vec2 uPointerNdc;
  uniform float uPointerStrength;
  uniform float uDisperse;
  uniform float uTime;
  uniform float uDpr;
  uniform float uViewportHeight;
  uniform float uReducedMotion;

  varying float vAlpha;
  varying float vTone;

  void main() {
    float eased = uDisperse * uDisperse * (3.0 - 2.0 * uDisperse);
    float sparkKeep = aMeta.z;
    float seed = aMeta.w;
    float phase = seed * 6.28318;
    float motionScale = mix(1.0, 0.0, uReducedMotion);

    // Subtle organic ambient motion & dispersion drift toward infinite-space void
    vec3 drift = mix(aPosition, aDriftTarget, eased * (1.0 - sparkKeep * 0.72));
    vec3 ambient = vec3(
      sin(uTime * 0.65 + phase) * 0.008,
      cos(uTime * 0.54 + phase * 1.2) * 0.008,
      sin(uTime * 0.60 - phase) * 0.008
    ) * motionScale * (1.0 + eased * 1.35);

    vec4 clip = uViewProj * vec4(drift + ambient, 1.0);

    // Subtle localized pointer proximity displacement in screen-space NDC
    vec2 ndc = clip.xy / max(0.25, clip.w);
    vec2 toCursor = ndc - uPointerNdc;
    float d2 = dot(toCursor, toCursor);
    float influence = exp(-d2 * 14.0) * uPointerStrength * motionScale * (1.0 - eased * 0.6);
    vec2 pushDir = toCursor / max(0.06, sqrt(d2));
    clip.xy += pushDir * influence * 0.045 * clip.w;

    gl_Position = clip;

    float invW = 1.0 / max(0.35, clip.w);
    float shimmer = mix(0.88 + 0.12 * sin(uTime * 1.25 + phase), 1.0, uReducedMotion);

    // Outer sculpture softly thins toward subtle infinite field while final guiding spark remains crisp
    float fieldRetention = mix(1.0, 0.14 + sparkKeep * 0.86, eased);
    float sparkScaleBoost = 1.0 + sparkKeep * eased * 0.65;
    float basePt = aMeta.y * (1.48 + 1.0 * aMeta.x) * sparkScaleBoost * (uViewportHeight / 540.0) * invW * uDpr;

    gl_PointSize = clamp(basePt * (1.0 + influence * 0.25), 1.05 * uDpr, 7.2 * uDpr);
    vAlpha = clamp((aMeta.x + influence * 0.22) * shimmer * fieldRetention * (0.66 + 0.34 * invW * 3.8), 0.0, 1.0);
    vTone = 0.80 + 0.20 * min(1.0, aMeta.x + influence * 0.2);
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
    float a = spot * pow(clamp(vAlpha, 0.0, 1.0), 0.78);
    if (a < 0.01) discard;
    float c = min(1.0, vTone + core * 0.18);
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
 * Interactive Connection & Closing Particle Sculpture for 05 / LET'S CONNECT.
 * Responds delicately to fine pointer movement on desktop and disperses gently
 * toward an infinite floating particle field + single luminous spark near the Footer.
 */
export function ContactParticleCanvas({
  footerDisperseRef,
  reducedMotion,
}: ContactParticleCanvasProps) {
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

  const formation = useMemo(
    () => buildContactFormation(isMobileViewport, 1601),
    [isMobileViewport]
  );

  const stateRef = useRef({ reducedMotion, visibleInViewport: true });
  const wakeLoopRef = useRef<(() => void) | null>(null);
  const staticRedrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    stateRef.current = { reducedMotion, visibleInViewport };
    if (visibleInViewport && !reducedMotion) {
      wakeLoopRef.current?.();
    } else {
      staticRedrawRef.current?.();
    }
  }, [reducedMotion, visibleInViewport]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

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

    let ctx2d: CanvasRenderingContext2D | null = null;
    let lineProg: WebGLProgram | null = null;
    let partProg: WebGLProgram | null = null;

    let posBuf: WebGLBuffer | null = null;
    let driftBuf: WebGLBuffer | null = null;
    let metaBuf: WebGLBuffer | null = null;
    let linePosBuf: WebGLBuffer | null = null;
    let lineAlphaBuf: WebGLBuffer | null = null;

    if (useWebGL && gl) {
      lineProg = linkProgram(gl, LINE_VERTEX_SHADER, LINE_FRAGMENT_SHADER);
      partProg = linkProgram(
        gl,
        PARTICLE_VERTEX_SHADER,
        PARTICLE_FRAGMENT_SHADER
      );
      if (!lineProg || !partProg) { if (lineProg) gl.deleteProgram(lineProg); if (partProg) gl.deleteProgram(partProg); window.clearTimeout(modeTimeout); setForceCanvasFallback(true); return; }


      posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, formation.positions, gl.STATIC_DRAW);

      driftBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, driftBuf);
      gl.bufferData(gl.ARRAY_BUFFER, formation.driftTargets, gl.STATIC_DRAW);

      metaBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
      gl.bufferData(gl.ARRAY_BUFFER, formation.meta, gl.STATIC_DRAW);

      linePosBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, linePosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, formation.linePositions, gl.STATIC_DRAW);

      lineAlphaBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lineAlphaBuf);
      gl.bufferData(gl.ARRAY_BUFFER, formation.lineAlphas, gl.STATIC_DRAW);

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

    const finePointer =
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: fine)").matches;

    let targetPtrX = 0;
    let targetPtrY = 0;
    let targetPtrStrength = 0;
    let curPtrX = 0;
    let curPtrY = 0;
    let curPtrStrength = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (!finePointer || stateRef.current.reducedMotion || isMobileViewport) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetPtrX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetPtrY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetPtrStrength = 1.0;
    };
    const onPointerLeave = () => {
      targetPtrStrength = 0.0;
    };

    stage.addEventListener("pointermove", onPointerMove, { passive: true });
    stage.addEventListener("pointerleave", onPointerLeave, { passive: true });

    const viewProj = new Float32Array(16);
    let lastClockMs = performance.now();
    let simTime = 0;
    let curDisperse = 0;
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

    const drawFrame = () => {
      const { cssWidth, cssHeight, dpr, w, h } = resizeIfNeeded();
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastClockMs) / 1000));
      lastClockMs = now;

      const rm = stateRef.current.reducedMotion;
      if (!rm) simTime += rawDt;

      const damp = rm ? 1.0 : Math.min(1, rawDt * 4.5);
      curPtrX += (targetPtrX - curPtrX) * damp;
      curPtrY += (targetPtrY - curPtrY) * damp;
      curPtrStrength += (targetPtrStrength - curPtrStrength) * damp;

      const desiredDisperse = rm
        ? 0.0
        : Math.max(0, Math.min(1, footerDisperseRef.current));
      curDisperse += (desiredDisperse - curDisperse) * damp;

      const yaw = rm ? 0.28 : 0.28 + Math.sin(simTime * 0.17) * 0.2 + curPtrX * 0.14 * curPtrStrength;
      const elev = rm ? 0.48 : 0.48 + Math.cos(simTime * 0.13) * 0.06 + curPtrY * 0.12 * curPtrStrength;
      const zoom = isMobileViewport ? 3.9 : 3.45;

      buildViewProj(
        Math.sin(yaw) * zoom,
        elev,
        Math.cos(yaw) * zoom,
        cssWidth / Math.max(1, cssHeight),
        viewProj
      );

      stage.setAttribute("data-contact-disperse", curDisperse.toFixed(3));

      if (useWebGL && gl && lineProg && partProg) {
        gl.viewport(0, 0, w, h);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.useProgram(lineProg);
        const lPos = gl.getAttribLocation(lineProg, "aPosition");
        const lAlpha = gl.getAttribLocation(lineProg, "aAlpha");
        gl.bindBuffer(gl.ARRAY_BUFFER, linePosBuf);
        gl.enableVertexAttribArray(lPos);
        gl.vertexAttribPointer(lPos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, lineAlphaBuf);
        gl.enableVertexAttribArray(lAlpha);
        gl.vertexAttribPointer(lAlpha, 1, gl.FLOAT, false, 0, 0);

        gl.uniformMatrix4fv(gl.getUniformLocation(lineProg, "uViewProj"), false, viewProj);
        gl.uniform2f(gl.getUniformLocation(lineProg, "uPointerNdc"), curPtrX, curPtrY);
        gl.uniform1f(gl.getUniformLocation(lineProg, "uPointerStrength"), curPtrStrength);
        gl.uniform1f(gl.getUniformLocation(lineProg, "uDisperse"), curDisperse);
        gl.uniform1f(gl.getUniformLocation(lineProg, "uReducedMotion"), rm ? 1.0 : 0.0);
        gl.drawArrays(gl.LINES, 0, formation.lineVertexCount);
        gl.disableVertexAttribArray(lPos);
        gl.disableVertexAttribArray(lAlpha);

        gl.useProgram(partProg);
        const pPos = gl.getAttribLocation(partProg, "aPosition");
        const pDrift = gl.getAttribLocation(partProg, "aDriftTarget");
        const pMeta = gl.getAttribLocation(partProg, "aMeta");

        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.enableVertexAttribArray(pPos);
        gl.vertexAttribPointer(pPos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, driftBuf);
        gl.enableVertexAttribArray(pDrift);
        gl.vertexAttribPointer(pDrift, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
        gl.enableVertexAttribArray(pMeta);
        gl.vertexAttribPointer(pMeta, 4, gl.FLOAT, false, 0, 0);

        gl.uniformMatrix4fv(gl.getUniformLocation(partProg, "uViewProj"), false, viewProj);
        gl.uniform2f(gl.getUniformLocation(partProg, "uPointerNdc"), curPtrX, curPtrY);
        gl.uniform1f(gl.getUniformLocation(partProg, "uPointerStrength"), curPtrStrength);
        gl.uniform1f(gl.getUniformLocation(partProg, "uDisperse"), curDisperse);
        gl.uniform1f(gl.getUniformLocation(partProg, "uTime"), simTime);
        gl.uniform1f(gl.getUniformLocation(partProg, "uDpr"), dpr);
        gl.uniform1f(gl.getUniformLocation(partProg, "uViewportHeight"), h);
        gl.uniform1f(gl.getUniformLocation(partProg, "uReducedMotion"), rm ? 1.0 : 0.0);
        gl.drawArrays(gl.POINTS, 0, formation.particleCount);
        gl.disableVertexAttribArray(pPos);
        gl.disableVertexAttribArray(pDrift);
        gl.disableVertexAttribArray(pMeta);
      } else if (ctx2d) {
        ctx2d.clearRect(0, 0, w, h);
        ctx2d.save();
        ctx2d.scale(dpr, dpr);

        const eased = curDisperse * curDisperse * (3 - 2 * curDisperse);
        const pos = formation.positions;
        const drift = formation.driftTargets;
        const meta = formation.meta;
        const stride = isMobileViewport ? 2 : 1;

        for (let i = 0; i < formation.particleCount; i += stride) {
          const p3 = i * 3;
          const p4 = i * 4;
          const keep = meta[p4 + 2];
          const mixF = eased * (1 - keep * 0.72);
          const x = pos[p3] + (drift[p3] - pos[p3]) * mixF;
          const y = pos[p3 + 1] + (drift[p3 + 1] - pos[p3 + 1]) * mixF;
          const z = pos[p3 + 2] + (drift[p3 + 2] - pos[p3 + 2]) * mixF;
          const pr = projectToScreen(viewProj, x, y, z, cssWidth, cssHeight);
          if (!pr.visible) continue;

          const retain = 1 - eased + eased * (0.14 + keep * 0.86);
          const a = Math.min(0.95, meta[p4] * retain * 0.86);
          if (a < 0.03) continue;
          const r = 0.65 + meta[p4 + 1] * 0.75;
          ctx2d.fillStyle = `rgba(242,242,242,${a.toFixed(2)})`;
          ctx2d.fillRect(pr.x - r * 0.5, pr.y - r * 0.5, r, r);
        }
        ctx2d.restore();
      }

      fpsFrames++;
      fpsElapsedMs += rawDt * 1000;
      if (fpsElapsedMs >= 600) {
        const fps = (fpsFrames * 1000) / fpsElapsedMs;
        stage.setAttribute("data-contact-fps", fps.toFixed(1));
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
      staticRedrawRef.current = null;
      wakeLoopRef.current = null;
      window.clearTimeout(modeTimeout);
      cancelAnimationFrame(rafId);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerleave", onPointerLeave);

      if (gl) {
        if (posBuf) gl.deleteBuffer(posBuf);
        if (driftBuf) gl.deleteBuffer(driftBuf);
        if (metaBuf) gl.deleteBuffer(metaBuf);
        if (linePosBuf) gl.deleteBuffer(linePosBuf);
        if (lineAlphaBuf) gl.deleteBuffer(lineAlphaBuf);
        if (lineProg) gl.deleteProgram(lineProg);
        if (partProg) gl.deleteProgram(partProg);
      }
    };
  }, [forceCanvasFallback, formation, isMobileViewport, footerDisperseRef]);

  return (
    <div
      ref={stageRef}
      className="contact-sculpture-stage"
      data-contact-particles={formation.particleCount}
      data-contact-draw-calls={renderMode === "webgl" ? "2" : "1"}
      data-contact-renderer={renderMode}
    >
      <canvas
        key={forceCanvasFallback ? "2d" : "gpu"}
        ref={canvasRef}
        className="contact-sculpture-canvas"
        role="img"
        aria-label="Interactive connection particle sculpture that gradually disperses into a quiet luminous spark near the portfolio closing."
      />
    </div>
  );
}
