"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type {
  TechCategoryId,
  TechCategoryMeta,
  TechConnectionGroup,
  TechnologyItem,
} from "../config/portfolioContent";
import {
  buildTechUniverseData,
  computeOrbitPosition3D,
} from "../lib/techUniverseBuilder";
import { LUMINOUS_SPOT_GLSL } from "../lib/particleShader";

export interface TechUniverseCanvasProps {
  items: readonly TechnologyItem[];
  categories: readonly TechCategoryMeta[];
  connections: readonly TechConnectionGroup[];
  activeCategory: TechCategoryId;
  selectedTechId: string | null;
  hoveredTechId: string | null;
  reducedMotion: boolean;
  onSelectTech: (techId: string) => void;
  onHoverTech: (techId: string | null) => void;
}

interface LabelPlacement {
  id: string;
  name: string;
  left: number;
  top: number;
  depth: number;
  prominence: number;
  isSelected: boolean;
  isHovered: boolean;
  isConnected: boolean;
  visible: boolean;
}

const MAX_TECH_SLOTS = 24;
const MAX_PROMINENCE_SLOTS = 36;

const VERTEX_LINE_SHADER = `
  attribute vec3 aPosition;
  attribute vec4 aMeta; // x=alpha, y=slot, z=phase, w=role
  uniform mat4 uViewProj;
  uniform vec4 uTechCenters[${MAX_TECH_SLOTS}]; // 0=nucleus, 1..N=techs
  uniform float uTechProminence[${MAX_PROMINENCE_SLOTS}];
  uniform float uTechScale[${MAX_TECH_SLOTS}];
  uniform float uMaxTechSlot;
  uniform float uTime;

  varying float vAlpha;

  void main() {
    float slotF = floor(aMeta.y + 0.5);
    int slot = int(slotF);
    vec3 pos = aPosition;

    if (slot >= 1 && slotF <= uMaxTechSlot) {
      float sc = uTechScale[slot];
      pos = aPosition * sc + uTechCenters[slot].xyz;
    }

    float prom = 1.0;
    if (slot >= 0 && slot < ${MAX_PROMINENCE_SLOTS}) {
      prom = uTechProminence[slot];
    }

    float pulse = 0.88 + 0.12 * sin(uTime * 1.15 + aMeta.z * 6.28318);
    vAlpha = aMeta.x * prom * pulse;
    gl_Position = uViewProj * vec4(pos, 1.0);
  }
`;

const FRAGMENT_LINE_SHADER = `
  precision mediump float;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.008) discard;
    gl_FragColor = vec4(0.84, 0.86, 0.89, clamp(vAlpha, 0.0, 0.82));
  }
`;

const VERTEX_DYNAMIC_LINE_SHADER = `
  attribute vec3 aPosition;
  attribute float aAlpha;
  uniform mat4 uViewProj;
  varying float vAlpha;

  void main() {
    vAlpha = aAlpha;
    gl_Position = uViewProj * vec4(aPosition, 1.0);
  }
`;

const VERTEX_PARTICLE_SHADER = `
  attribute vec3 aPosition;
  attribute vec4 aMeta; // x=lum, y=sizeScale, z=slot, w=phase
  uniform mat4 uViewProj;
  uniform vec4 uTechCenters[${MAX_TECH_SLOTS}];
  uniform float uTechProminence[${MAX_PROMINENCE_SLOTS}];
  uniform float uTechScale[${MAX_TECH_SLOTS}];
  uniform float uMaxTechSlot;
  uniform float uTime;
  uniform float uDpr;
  uniform float uViewportHeight;
  uniform float uReducedMotion;

  varying float vAlpha;
  varying float vTone;

  void main() {
    float slotF = floor(aMeta.z + 0.5);
    int slot = int(slotF);
    vec3 pos = aPosition;

    float motionScale = mix(1.0, 0.0, uReducedMotion);
    float phase = aMeta.w * 6.28318;

    if (slot >= 1 && slotF <= uMaxTechSlot) {
      float sc = uTechScale[slot];
      vec3 drift = vec3(
        sin(uTime * 0.9 + phase) * 0.006,
        cos(uTime * 0.78 + phase * 1.3) * 0.006,
        sin(uTime * 0.84 - phase) * 0.006
      ) * motionScale;
      pos = (aPosition + drift) * sc + uTechCenters[slot].xyz;
    } else if (slot == 0) {
      vec3 coreBreath = aPosition * (1.0 + sin(uTime * 0.65 + phase) * 0.018 * motionScale);
      pos = coreBreath;
    } else {
      pos += vec3(
        sin(uTime * 0.35 + phase) * 0.009,
        cos(uTime * 0.28 + phase) * 0.009,
        0.0
      ) * motionScale;
    }

    float prom = 1.0;
    if (slot >= 0 && slot < ${MAX_PROMINENCE_SLOTS}) {
      prom = uTechProminence[slot];
    }

    vec4 clip = uViewProj * vec4(pos, 1.0);
    gl_Position = clip;

    float invW = 1.0 / max(0.35, clip.w);
    float shimmer = mix(0.88 + 0.12 * sin(uTime * 1.45 + phase), 1.0, uReducedMotion);
    float focalBoost = smoothstep(0.92, 0.99, aMeta.w);
    float baseSize = aMeta.y * (1.42 + 0.98 * aMeta.x + 0.16 * focalBoost) * (uViewportHeight / 620.0) * invW * uDpr;
    float focusBoost = (slot >= 1 && slotF <= uMaxTechSlot) ? (0.92 + 0.14 * uTechScale[slot]) : 1.0;

    gl_PointSize = clamp(baseSize * focusBoost, 1.0 * uDpr, 6.0 * uDpr);
    vAlpha = clamp(aMeta.x * prom * shimmer * (0.64 + 0.36 * invW * 4.5), 0.0, 1.0);
    vTone = 0.82 + 0.18 * aMeta.x;
  }
`;

const FRAGMENT_PARTICLE_SHADER = `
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
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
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

/** Column-major perspective * lookAt matrix */
function buildViewProjMatrix(
  eyeX: number,
  eyeY: number,
  eyeZ: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  fovRad: number,
  aspect: number,
  near: number,
  far: number,
  out: Float32Array
): void {
  // Forward vector f = normalize(target - eye)
  let fx = targetX - eyeX;
  let fy = targetY - eyeY;
  let fz = targetZ - eyeZ;
  const fLen = Math.hypot(fx, fy, fz) || 1;
  fx /= fLen;
  fy /= fLen;
  fz /= fLen;

  // Right vector s = normalize(f x up(0,1,0)) = (-fz, 0, fx) normalized
  let sx = -fz;
  const sy = 0;
  let sz = fx;
  const sLen = Math.hypot(sx, sz) || 1;
  sx /= sLen;
  sz /= sLen;

  // True up u = s x f
  const ux = sy * fz - sz * fy;
  const uy = sz * fx - sx * fz;
  const uz = sx * fy - sy * fx;

  // View matrix rows: s, u, -f, translation
  const tx = -(sx * eyeX + sy * eyeY + sz * eyeZ);
  const ty = -(ux * eyeX + uy * eyeY + uz * eyeZ);
  const tz = fx * eyeX + fy * eyeY + fz * eyeZ;

  // Perspective terms
  const fScale = 1.0 / Math.tan(fovRad * 0.5);
  const p0 = fScale / Math.max(0.25, aspect);
  const p5 = fScale;
  const nf = 1.0 / (near - far);
  const p10 = (far + near) * nf;
  const p14 = 2 * far * near * nf;

  // P * V column-major
  out[0] = p0 * sx;
  out[1] = p5 * ux;
  out[2] = -p10 * fx;
  out[3] = fx;

  out[4] = p0 * sy;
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
): { left: number; top: number; depth: number; inFront: boolean } {
  const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
  const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
  const cz = m[2] * x + m[6] * y + m[10] * z + m[14];
  const cw = m[3] * x + m[7] * y + m[11] * z + m[15];

  if (cw <= 0.1) {
    return { left: -999, top: -999, depth: 1, inFront: false };
  }
  const ndcX = cx / cw;
  const ndcY = cy / cw;
  const ndcZ = cz / cw;

  return {
    left: (ndcX * 0.5 + 0.5) * width,
    top: (-ndcY * 0.5 + 0.5) * height,
    depth: ndcZ,
    inFront: true,
  };
}

/**
 * Interactive 3D Technology Universe canvas using batched WebGL shaders
 * (or synchronized Canvas2D projection fallback) plus collision-aware HTML labels.
 */
export function TechUniverseCanvas({
  items,
  categories,
  connections,
  activeCategory,
  selectedTechId,
  hoveredTechId,
  reducedMotion,
  onSelectTech,
  onHoverTech,
}: TechUniverseCanvasProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [forceCanvasFallback, setForceCanvasFallback] = useState(false);
  const labelNodesRef = useRef<Array<HTMLButtonElement | null>>([]);

  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [renderMode, setRenderMode] = useState<"webgl" | "canvas2d">("webgl");
  const [visibleInViewport, setVisibleInViewport] = useState(true);
  const [labels, setLabels] = useState<LabelPlacement[]>(() =>
    items.map((item) => ({
      id: item.id,
      name: item.name,
      left: 0,
      top: 0,
      depth: 0,
      prominence: 0.9,
      isSelected: false,
      isHovered: false,
      isConnected: false,
      visible: false,
    }))
  );

  // Latest interaction props in refs so main animation loop never restarts on click/hover/filter
  const stateRef = useRef({
    activeCategory,
    selectedTechId,
    hoveredTechId,
    reducedMotion,
    visibleInViewport: true,
  });
  const staticRedrawRef = useRef<(() => void) | null>(null);
  const wakeLoopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    stateRef.current = {
      activeCategory,
      selectedTechId,
      hoveredTechId,
      reducedMotion,
      visibleInViewport,
    };
    if (visibleInViewport && !reducedMotion) {
      wakeLoopRef.current?.();
    } else {
      staticRedrawRef.current?.();
    }
  }, [activeCategory, selectedTechId, hoveredTechId, reducedMotion, visibleInViewport]);

  // Track responsive breakpoint without resetting animations unnecessarily
  useEffect(() => {
    const checkSize = () => {
      setIsMobileViewport(window.innerWidth < 768);
    };
    checkSize();
    window.addEventListener("resize", checkSize, { passive: true });
    return () => window.removeEventListener("resize", checkSize);
  }, []);

  // Pause rendering outside viewport
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (entries) => {
        setVisibleInViewport(entries[0]?.isIntersecting ?? true);
      },
      { rootMargin: "120px 0px" }
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  const geometryData = useMemo(
    () => buildTechUniverseData(items, categories, isMobileViewport, 1309),
    [items, categories, isMobileViewport]
  );

  // Precompute project adjacency pairs for connection arcs
  const projectArcPairs = useMemo(() => {
    const idToIdx = new Map(items.map((it, idx) => [it.id, idx]));
    const pairs: Array<{
      aIdx: number;
      bIdx: number;
      projectId: "propertyhub" | "ai-social-os";
    }> = [];
    for (const group of connections) {
      const ids = group.technologyIds;
      for (let i = 0; i < ids.length; i++) {
        const aIdx = idToIdx.get(ids[i]);
        const bIdx = idToIdx.get(ids[(i + 1) % ids.length]);
        if (aIdx !== undefined && bIdx !== undefined && aIdx !== bIdx) {
          pairs.push({ aIdx, bIdx, projectId: group.projectId });
        }
      }
      if (ids.length === 4) {
        const aIdx = idToIdx.get(ids[0]);
        const bIdx = idToIdx.get(ids[2]);
        if (aIdx !== undefined && bIdx !== undefined) {
          pairs.push({ aIdx, bIdx, projectId: group.projectId });
        }
      }
    }
    return pairs;
  }, [items, connections]);

  const idToIndex = useMemo(
    () => new Map(items.map((it, i) => [it.id, i])),
    [items]
  );

  // Persistent GPU / Fallback animation loop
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
    let dynLineProg: WebGLProgram | null = null;
    let partProg: WebGLProgram | null = null;

    let partPosBuf: WebGLBuffer | null = null;
    let partMetaBuf: WebGLBuffer | null = null;
    let linePosBuf: WebGLBuffer | null = null;
    let lineMetaBuf: WebGLBuffer | null = null;
    let dynArcBuf: WebGLBuffer | null = null;

    const ARC_SEGS = 14;
    const dynArcVerticesPerArc = ARC_SEGS * 2;
    const dynArcTotalVerts = projectArcPairs.length * dynArcVerticesPerArc;
    const dynArcBuffer = new Float32Array(Math.max(1, dynArcTotalVerts) * 4);

    if (useWebGL && gl) {
      lineProg = linkProgram(gl, VERTEX_LINE_SHADER, FRAGMENT_LINE_SHADER);
      dynLineProg = linkProgram(
        gl,
        VERTEX_DYNAMIC_LINE_SHADER,
        FRAGMENT_LINE_SHADER
      );
      partProg = linkProgram(
        gl,
        VERTEX_PARTICLE_SHADER,
        FRAGMENT_PARTICLE_SHADER
      );
      if (!lineProg || !partProg || !dynLineProg) { if (lineProg) gl.deleteProgram(lineProg); if (partProg) gl.deleteProgram(partProg); if (dynLineProg) gl.deleteProgram(dynLineProg); window.clearTimeout(modeTimeout); setForceCanvasFallback(true); return; }


      partPosBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, partPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, geometryData.particlePositions, gl.STATIC_DRAW);

      partMetaBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, partMetaBuf);
      gl.bufferData(gl.ARRAY_BUFFER, geometryData.particleMeta, gl.STATIC_DRAW);

      linePosBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, linePosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, geometryData.linePositions, gl.STATIC_DRAW);

      lineMetaBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lineMetaBuf);
      gl.bufferData(gl.ARRAY_BUFFER, geometryData.lineMeta, gl.STATIC_DRAW);

      dynArcBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, dynArcBuf);
      gl.bufferData(gl.ARRAY_BUFFER, dynArcBuffer, gl.DYNAMIC_DRAW);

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

    // Mutable continuous simulation state
    const curCenters = new Float32Array(MAX_TECH_SLOTS * 4);
    const curProminence = new Float32Array(MAX_PROMINENCE_SLOTS);
    curProminence.fill(0.95);
    const curScale = new Float32Array(MAX_TECH_SLOTS);
    curScale.fill(1.0);

    let orbitTime = 0;
    let simTime = 0;
    let curOrbitSpeed = 1.0;
    let camTargetX = 0;
    let camTargetY = 0;
    let camTargetZ = 0;
    let camZoom = isMobileViewport ? 7.45 : 6.55;
    let pointerX = 0;
    let pointerY = 0;
    let curPtrX = 0;
    let curPtrY = 0;

    const finePointer =
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: fine)").matches;

    const onPointerMove = (e: PointerEvent) => {
      if (!finePointer || stateRef.current.reducedMotion) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const onPointerLeave = () => {
      pointerX = 0;
      pointerY = 0;
    };

    stage.addEventListener("pointermove", onPointerMove, { passive: true });
    stage.addEventListener("pointerleave", onPointerLeave, { passive: true });

    const viewProj = new Float32Array(16);
    let lastClockMs = performance.now();
    let fpsAccumFrames = 0;
    let fpsAccumMs = 0;
    let lastLabelSyncMs = 0;
    let rafId = 0;
    let stopped = false;

    const resizeCanvasIfNeeded = () => {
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

    const updateSimulationAndLabels = (dtSec: number, cssWidth: number, cssHeight: number, forceSync: boolean) => {
      const { activeCategory: cat, selectedTechId: selId, hoveredTechId: hovId, reducedMotion: rm } =
        stateRef.current;

      const selectedIdx = selId !== null ? (idToIndex.get(selId) ?? -1) : -1;
      const hoveredIdx = hovId !== null ? (idToIndex.get(hovId) ?? -1) : -1;

      const relatedTechIndices = new Set<number>();
      const activeProjectIds = new Set<"propertyhub" | "ai-social-os">();

      if (selectedIdx >= 0) {
        relatedTechIndices.add(selectedIdx);
        for (const pId of items[selectedIdx].relatedProjectIds) {
          activeProjectIds.add(pId);
          const group = connections.find((c) => c.projectId === pId);
          if (group) {
            for (const tid of group.technologyIds) {
              const ti = idToIndex.get(tid);
              if (ti !== undefined) relatedTechIndices.add(ti);
            }
          }
        }
      } else if (hoveredIdx >= 0) {
        for (const pId of items[hoveredIdx].relatedProjectIds) {
          activeProjectIds.add(pId);
        }
      }

      // Smooth orbital velocity damping (never hard-stops or resets!)
      const targetSpeed = rm
        ? 0
        : selectedIdx >= 0
          ? 0.14
          : hoveredIdx >= 0
            ? 0.42
            : 1.0;
      const damp = rm ? 1.0 : Math.min(1, dtSec * 5.2);
      curOrbitSpeed += (targetSpeed - curOrbitSpeed) * damp;
      orbitTime += dtSec * curOrbitSpeed;
      if (!rm) simTime += dtSec;

      curPtrX += (pointerX - curPtrX) * damp;
      curPtrY += (pointerY - curPtrY) * damp;

      // Nucleus [0]
      curCenters[0] = 0;
      curCenters[1] = 0;
      curCenters[2] = 0;
      curCenters[3] = 1;
      curProminence[0] += ((selectedIdx >= 0 ? 0.68 : 0.94) - curProminence[0]) * damp;
      curScale[0] = 1.0;

      // Update orbital track slots & ambient dust slot
      const ringCount = geometryData.orbitTrackCount;
      const trackBase = geometryData.orbitTrackSlotBase;
      for (let o = 0; o < ringCount; o++) {
        const catMeta = categories.find((c, ci) => ci > 0 && ci - 1 === o);
        const matchesCat = cat === "all" || (catMeta && catMeta.id === cat);
        const targetTrackProm =
          selectedIdx >= 0
            ? items[selectedIdx].orbitIndex === o
              ? 0.56
              : 0.14
            : cat === "all"
              ? 0.46
              : matchesCat
                ? 0.88
                : 0.14;
        curProminence[trackBase + o] += (targetTrackProm - curProminence[trackBase + o]) * damp;
      }
      curProminence[geometryData.ambientDustSlot] = 0.72;

      // Update each technology position, scale & prominence
      for (let i = 0; i < items.length; i++) {
        const orb = geometryData.orbits[i];
        const [ox, oy, oz] = computeOrbitPosition3D(orb, orbitTime);
        const slot = i + 1;
        curCenters[slot * 4] = ox;
        curCenters[slot * 4 + 1] = oy;
        curCenters[slot * 4 + 2] = oz;
        curCenters[slot * 4 + 3] = 1.0;

        const isSel = i === selectedIdx;
        const isHov = i === hoveredIdx;
        const isCoProject = selectedIdx >= 0 && relatedTechIndices.has(i) && !isSel;
        const inFilter = cat === "all" || items[i].categoryId === cat;

        let targetProm = 0.94;
        let targetSc = 1.0;

        if (selectedIdx >= 0) {
          if (isSel) {
            targetProm = 1.15;
            targetSc = 1.32;
          } else if (isCoProject) {
            targetProm = 0.84;
            targetSc = 1.08;
          } else if (isHov) {
            targetProm = 0.74;
            targetSc = 1.05;
          } else {
            targetProm = 0.22;
            targetSc = 0.92;
          }
        } else {
          if (!inFilter) {
            targetProm = 0.19;
            targetSc = 0.88;
          } else if (isHov) {
            targetProm = 1.12;
            targetSc = 1.16;
          } else if (cat !== "all") {
            targetProm = 1.05;
            targetSc = 1.1;
          }
        }

        curProminence[slot] += (targetProm - curProminence[slot]) * damp;
        curScale[slot] += (targetSc - curScale[slot]) * damp;
      }

      // Smooth camera target & restrained focus
      const focusIdx = selectedIdx >= 0 ? selectedIdx : -1;
      const desiredTx =
        focusIdx >= 0 ? curCenters[(focusIdx + 1) * 4] * 0.34 : 0;
      const desiredTy =
        focusIdx >= 0 ? curCenters[(focusIdx + 1) * 4 + 1] * 0.3 : 0;
      const desiredTz =
        focusIdx >= 0 ? curCenters[(focusIdx + 1) * 4 + 2] * 0.34 : 0;
      const desiredZoom = isMobileViewport
        ? focusIdx >= 0
          ? 6.3
          : 7.45
        : focusIdx >= 0
          ? 5.35
          : 6.55;

      camTargetX += (desiredTx - camTargetX) * damp;
      camTargetY += (desiredTy - camTargetY) * damp;
      camTargetZ += (desiredTz - camTargetZ) * damp;
      camZoom += (desiredZoom - camZoom) * damp;

      const yaw = curPtrX * 0.14;
      const elev = 2.55 + curPtrY * 0.22;
      const eyeX = camTargetX + Math.sin(yaw) * camZoom;
      const eyeY = camTargetY + elev;
      const eyeZ = camTargetZ + Math.cos(yaw) * camZoom;

      buildViewProjMatrix(
        eyeX,
        eyeY,
        eyeZ,
        camTargetX,
        camTargetY,
        camTargetZ,
        0.64,
        cssWidth / Math.max(1, cssHeight),
        0.2,
        24,
        viewProj
      );

      // Update dynamic project relationship curved arcs in dynArcBuffer
      let aPtr = 0;
      for (const pair of projectArcPairs) {
        const ax = curCenters[(pair.aIdx + 1) * 4];
        const ay = curCenters[(pair.aIdx + 1) * 4 + 1];
        const az = curCenters[(pair.aIdx + 1) * 4 + 2];
        const bx = curCenters[(pair.bIdx + 1) * 4];
        const by = curCenters[(pair.bIdx + 1) * 4 + 1];
        const bz = curCenters[(pair.bIdx + 1) * 4 + 2];

        const mx = (ax + bx) * 0.5;
        const mz = (az + bz) * 0.5;
        const dist = Math.hypot(bx - ax, bz - az);
        const my = (ay + by) * 0.5 + 0.18 + dist * 0.11;

        const highlighted =
          activeProjectIds.has(pair.projectId) ||
          (cat !== "all" &&
            (items[pair.aIdx].categoryId === cat ||
              items[pair.bIdx].categoryId === cat));
        const arcAlpha = selectedIdx >= 0
          ? highlighted
            ? 0.52
            : 0.05
          : highlighted
            ? 0.36
            : cat === "all"
              ? 0.13
              : 0.05;

        for (let seg = 0; seg < ARC_SEGS; seg++) {
          const t0 = seg / ARC_SEGS;
          const t1 = (seg + 1) / ARC_SEGS;
          const omt0 = 1 - t0;
          const omt1 = 1 - t1;

          const p0x = omt0 * omt0 * ax + 2 * omt0 * t0 * mx + t0 * t0 * bx;
          const p0y = omt0 * omt0 * ay + 2 * omt0 * t0 * my + t0 * t0 * by;
          const p0z = omt0 * omt0 * az + 2 * omt0 * t0 * mz + t0 * t0 * bz;

          const p1x = omt1 * omt1 * ax + 2 * omt1 * t1 * mx + t1 * t1 * bx;
          const p1y = omt1 * omt1 * ay + 2 * omt1 * t1 * my + t1 * t1 * by;
          const p1z = omt1 * omt1 * az + 2 * omt1 * t1 * mz + t1 * t1 * bz;

          dynArcBuffer[aPtr++] = p0x;
          dynArcBuffer[aPtr++] = p0y;
          dynArcBuffer[aPtr++] = p0z;
          dynArcBuffer[aPtr++] = arcAlpha;

          dynArcBuffer[aPtr++] = p1x;
          dynArcBuffer[aPtr++] = p1y;
          dynArcBuffer[aPtr++] = p1z;
          dynArcBuffer[aPtr++] = arcAlpha;
        }
      }

      // Project collision-aware HTML labels & position DOM directly via transform for 60fps zero-layout-thrash
      const nowMs = performance.now();
      const shouldSyncReact = forceSync || nowMs - lastLabelSyncMs > 180;

      const rawProjected = items.map((item, i) => {
        const cx = curCenters[(i + 1) * 4];
        const cy = curCenters[(i + 1) * 4 + 1];
        const cz = curCenters[(i + 1) * 4 + 2];
        const p = projectToScreen(viewProj, cx, cy, cz, cssWidth, cssHeight);
        const isSel = i === selectedIdx;
        const isHov = i === hoveredIdx;
        const inCat = cat === "all" || item.categoryId === cat;
        const isConn = selectedIdx >= 0 && relatedTechIndices.has(i) && !isSel;

        // Higher priority score comes first for collision resolution
        const priority =
          (isSel ? 100 : 0) +
          (isHov ? 50 : 0) +
          (isConn ? 20 : 0) +
          (inCat ? 10 : -15) -
          p.depth;

        return {
          idx: i,
          id: item.id,
          name: item.name,
          x: p.left,
          y: p.top - (isSel ? 28 : 20),
          depth: p.depth,
          prominence: curProminence[i + 1],
          isSelected: isSel,
          isHovered: isHov,
          isConnected: isConn,
          inCat,
          inFront: p.inFront,
          priority,
        };
      });

      const placedBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
      const resolved = new Array<LabelPlacement>(items.length);

      const ordered = [...rawProjected].sort((a, b) => b.priority - a.priority);
      const marginX = isMobileViewport ? 46 : 64;
      const marginY = isMobileViewport ? 20 : 24;
      const maxMobileLabels = 7;
      let mobileShownCount = 0;

      for (const entry of ordered) {
        const labelW = Math.max(54, entry.name.length * 7.2 + 18);
        const labelH = 22;

        const cx = Math.max(marginX, Math.min(cssWidth - marginX, entry.x));
        let cy = Math.max(marginY, Math.min(cssHeight - marginY, entry.y));

        const offsets = [0, -24, 26, -46, 48, -68, 70];
        let fits = false;
        for (const dy of offsets) {
          const testY = Math.max(marginY, Math.min(cssHeight - marginY, cy + dy));
          const x1 = cx - labelW * 0.5;
          const x2 = cx + labelW * 0.5;
          const y1 = testY - labelH * 0.5;
          const y2 = testY + labelH * 0.5;
          const collides = placedBoxes.some(
            (b) => x1 < b.x2 + 6 && x2 > b.x1 - 6 && y1 < b.y2 + 4 && y2 > b.y1 - 4
          );
          if (!collides) {
            cy = testY;
            placedBoxes.push({ x1, y1, x2, y2 });
            fits = true;
            break;
          }
        }

        let visible =
          entry.inFront &&
          fits &&
          cx >= 16 &&
          cx <= cssWidth - 16 &&
          cy >= 12 &&
          cy <= cssHeight - 12;

        if (isMobileViewport) {
          if (
            !entry.isSelected &&
            !entry.isHovered &&
            !entry.inCat
          ) {
            visible = false;
          }
          if (visible) {
            if (mobileShownCount >= maxMobileLabels && !entry.isSelected && !entry.isHovered) {
              visible = false;
            } else {
              mobileShownCount++;
            }
          }
        }

        const btn = labelNodesRef.current[entry.idx];
        if (btn) {
          btn.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%)`;
          btn.style.opacity = visible
            ? entry.isSelected || entry.isHovered
              ? "1"
              : entry.inCat || entry.isConnected
                ? "0.82"
                : "0.28"
            : "0";
          btn.style.pointerEvents = visible ? "auto" : "none";
        }

        resolved[entry.idx] = {
          id: entry.id,
          name: entry.name,
          left: cx,
          top: cy,
          depth: entry.depth,
          prominence: entry.prominence,
          isSelected: entry.isSelected,
          isHovered: entry.isHovered,
          isConnected: entry.isConnected,
          visible,
        };
      }

      if (shouldSyncReact) {
        lastLabelSyncMs = nowMs;
        setLabels(resolved);
      }
    };

    const drawFrame = () => {
      const { cssWidth, cssHeight, dpr, w, h } = resizeCanvasIfNeeded();
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastClockMs) / 1000));
      lastClockMs = now;

      updateSimulationAndLabels(
        rawDt,
        cssWidth,
        cssHeight,
        fpsAccumFrames === 0
      );

      if (useWebGL && gl && lineProg && dynLineProg && partProg) {
        gl.viewport(0, 0, w, h);
        gl.clear(gl.COLOR_BUFFER_BIT);

        // Draw Call 1: Static orbital tracks, nucleus filaments & per-tech internal threads
        gl.useProgram(lineProg);
        const lPosLoc = gl.getAttribLocation(lineProg, "aPosition");
        const lMetaLoc = gl.getAttribLocation(lineProg, "aMeta");
        gl.bindBuffer(gl.ARRAY_BUFFER, linePosBuf);
        gl.enableVertexAttribArray(lPosLoc);
        gl.vertexAttribPointer(lPosLoc, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, lineMetaBuf);
        gl.enableVertexAttribArray(lMetaLoc);
        gl.vertexAttribPointer(lMetaLoc, 4, gl.FLOAT, false, 0, 0);

        gl.uniformMatrix4fv(gl.getUniformLocation(lineProg, "uViewProj"), false, viewProj);
        gl.uniform4fv(gl.getUniformLocation(lineProg, "uTechCenters"), curCenters);
        gl.uniform1fv(gl.getUniformLocation(lineProg, "uTechProminence"), curProminence);
        gl.uniform1fv(gl.getUniformLocation(lineProg, "uTechScale"), curScale);
        gl.uniform1f(gl.getUniformLocation(lineProg, "uMaxTechSlot"), geometryData.maxTechSlot);
        gl.uniform1f(gl.getUniformLocation(lineProg, "uTime"), simTime);
        gl.drawArrays(gl.LINES, 0, geometryData.lineVertexCount);

        // Draw Call 2: Dynamic arched Project Connection bridges
        if (dynArcTotalVerts > 0 && dynArcBuf) {
          gl.useProgram(dynLineProg);
          gl.bindBuffer(gl.ARRAY_BUFFER, dynArcBuf);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, dynArcBuffer);
          const dlPosLoc = gl.getAttribLocation(dynLineProg, "aPosition");
          const dlAlphaLoc = gl.getAttribLocation(dynLineProg, "aAlpha");
          gl.enableVertexAttribArray(dlPosLoc);
          gl.vertexAttribPointer(dlPosLoc, 3, gl.FLOAT, false, 16, 0);
          gl.enableVertexAttribArray(dlAlphaLoc);
          gl.vertexAttribPointer(dlAlphaLoc, 1, gl.FLOAT, false, 16, 12);
          gl.uniformMatrix4fv(
            gl.getUniformLocation(dynLineProg, "uViewProj"),
            false,
            viewProj
          );
          gl.drawArrays(gl.LINES, 0, dynArcTotalVerts);
          gl.disableVertexAttribArray(dlAlphaLoc);
          gl.disableVertexAttribArray(dlPosLoc);
        }

        // Draw Call 3: Batched high-definition particles
        gl.useProgram(partProg);
        const pPosLoc = gl.getAttribLocation(partProg, "aPosition");
        const pMetaLoc = gl.getAttribLocation(partProg, "aMeta");
        gl.bindBuffer(gl.ARRAY_BUFFER, partPosBuf);
        gl.enableVertexAttribArray(pPosLoc);
        gl.vertexAttribPointer(pPosLoc, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, partMetaBuf);
        gl.enableVertexAttribArray(pMetaLoc);
        gl.vertexAttribPointer(pMetaLoc, 4, gl.FLOAT, false, 0, 0);

        gl.uniformMatrix4fv(gl.getUniformLocation(partProg, "uViewProj"), false, viewProj);
        gl.uniform4fv(gl.getUniformLocation(partProg, "uTechCenters"), curCenters);
        gl.uniform1fv(gl.getUniformLocation(partProg, "uTechProminence"), curProminence);
        gl.uniform1fv(gl.getUniformLocation(partProg, "uTechScale"), curScale);
        gl.uniform1f(gl.getUniformLocation(partProg, "uMaxTechSlot"), geometryData.maxTechSlot);
        gl.uniform1f(gl.getUniformLocation(partProg, "uTime"), simTime);
        gl.uniform1f(gl.getUniformLocation(partProg, "uDpr"), dpr);
        gl.uniform1f(gl.getUniformLocation(partProg, "uViewportHeight"), h);
        gl.uniform1f(
          gl.getUniformLocation(partProg, "uReducedMotion"),
          stateRef.current.reducedMotion ? 1.0 : 0.0
        );
        gl.drawArrays(gl.POINTS, 0, geometryData.particleCount);
      } else if (ctx2d) {
        // Synchronized monochrome Canvas2D fallback
        ctx2d.clearRect(0, 0, w, h);
        ctx2d.save();
        ctx2d.scale(dpr, dpr);

        // Project relationship arcs
        for (let i = 0; i < dynArcTotalVerts; i += 2) {
          const alpha = dynArcBuffer[i * 4 + 3];
          if (alpha < 0.02) continue;
          const p1 = projectToScreen(
            viewProj,
            dynArcBuffer[i * 4],
            dynArcBuffer[i * 4 + 1],
            dynArcBuffer[i * 4 + 2],
            cssWidth,
            cssHeight
          );
          const p2 = projectToScreen(
            viewProj,
            dynArcBuffer[(i + 1) * 4],
            dynArcBuffer[(i + 1) * 4 + 1],
            dynArcBuffer[(i + 1) * 4 + 2],
            cssWidth,
            cssHeight
          );
          if (p1.inFront && p2.inFront) {
            ctx2d.strokeStyle = `rgba(224,224,224,${Math.min(0.65, alpha).toFixed(3)})`;
            ctx2d.lineWidth = 0.8;
            ctx2d.beginPath();
            ctx2d.moveTo(p1.left, p1.top);
            ctx2d.lineTo(p2.left, p2.top);
            ctx2d.stroke();
          }
        }

        // Particles (stride 2 on fallback 2d for crisp performance)
        const pos = geometryData.particlePositions;
        const meta = geometryData.particleMeta;
        const stride = isMobileViewport ? 2 : 1;
        for (let i = 0; i < geometryData.particleCount; i += stride) {
          const slot = Math.round(meta[i * 4 + 2]);
          let px = pos[i * 3];
          let py = pos[i * 3 + 1];
          let pz = pos[i * 3 + 2];
          if (slot >= 1 && slot <= geometryData.maxTechSlot) {
            const sc = curScale[slot];
            px = px * sc + curCenters[slot * 4];
            py = py * sc + curCenters[slot * 4 + 1];
            pz = pz * sc + curCenters[slot * 4 + 2];
          }
          const pr = projectToScreen(viewProj, px, py, pz, cssWidth, cssHeight);
          if (!pr.inFront) continue;
          const prom = slot >= 0 && slot < MAX_PROMINENCE_SLOTS ? curProminence[slot] : 0.7;
          const a = Math.min(0.95, meta[i * 4] * prom * 0.85);
          if (a < 0.03) continue;
          const r = 0.6 + meta[i * 4 + 1] * 0.75;
          ctx2d.fillStyle = `rgba(242,242,242,${a.toFixed(2)})`;
          ctx2d.fillRect(pr.left - r * 0.5, pr.top - r * 0.5, r, r);
        }
        ctx2d.restore();
      }

      fpsAccumFrames++;
      fpsAccumMs += rawDt * 1000;
      if (fpsAccumMs >= 650) {
        const fps = (fpsAccumFrames * 1000) / fpsAccumMs;
        stage.setAttribute("data-tech-fps", fps.toFixed(1));
        fpsAccumFrames = 0;
        fpsAccumMs = 0;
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
        if (partPosBuf) gl.deleteBuffer(partPosBuf);
        if (partMetaBuf) gl.deleteBuffer(partMetaBuf);
        if (linePosBuf) gl.deleteBuffer(linePosBuf);
        if (lineMetaBuf) gl.deleteBuffer(lineMetaBuf);
        if (dynArcBuf) gl.deleteBuffer(dynArcBuf);
        if (lineProg) gl.deleteProgram(lineProg);
        if (dynLineProg) gl.deleteProgram(dynLineProg);
        if (partProg) gl.deleteProgram(partProg);
      }
    };
  }, [forceCanvasFallback, 
    geometryData,
    items,
    categories,
    connections,
    projectArcPairs,
    idToIndex,
    isMobileViewport,
  ]);

  return (
    <div
      ref={stageRef}
      className="tech-universe-stage"
      data-tech-particles={geometryData.particleCount}
      data-tech-draw-calls={renderMode === "webgl" ? "3" : "1"}
      data-tech-renderer={renderMode}
    >
      <canvas
        key={forceCanvasFallback ? "2d" : "gpu"}
        ref={canvasRef}
        className="tech-universe-canvas"
        role="img"
        aria-label="Interactive three-dimensional particle solar system representing Saicharan's technologies and documented project connections."
      />

      <div className="tech-universe-labels" aria-label="Orbital technology nodes">
        {items.map((item, idx) => {
          const placement = labels[idx];
          const isSelected = selectedTechId === item.id;
          return (
            <button
              key={item.id}
              ref={(el) => {
                labelNodesRef.current[idx] = el;
              }}
              type="button"
              className={`tech-orbit-label${isSelected ? " is-selected" : ""}${placement?.isConnected ? " is-connected" : ""}`}
              aria-pressed={isSelected}
              onClick={() => onSelectTech(item.id)}
              onMouseEnter={() => onHoverTech(item.id)}
              onMouseLeave={() => onHoverTech(null)}
              onFocus={() => onHoverTech(item.id)}
              onBlur={() => onHoverTech(null)}
            >
              <span className="tech-orbit-dot" aria-hidden="true" />
              <span>{item.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
