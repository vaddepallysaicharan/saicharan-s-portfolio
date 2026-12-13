import type { ProjectSculptureKind } from "../config/portfolioContent";
import { createPrng } from "./prng";

export interface ProjectFormationData {
  readonly kind: ProjectSculptureKind;
  readonly particleCount: number;
  readonly positions: Float32Array; // vec3 * N
  readonly meta: Float32Array; // vec4(lum, sizeScale, layerDepth, seed) * N
  readonly lineVertexCount: number;
  readonly linePositions: Float32Array; // vec3 * lineVertexCount
  readonly lineAlphas: Float32Array; // float * lineVertexCount
}

function rotate3D(
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number
): [number, number, number] {
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;

  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x2 = x * cy + z1 * sy;
  const z2 = -x * sy + z1 * cy;

  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  return [x2 * cz - y1 * sz, x2 * sz + y1 * cz, z2];
}

function writeParticle(
  positions: Float32Array,
  meta: Float32Array,
  idx: number,
  x: number,
  y: number,
  z: number,
  lum: number,
  sizeScale: number,
  depth: number,
  seedVal: number
) {
  const p3 = idx * 3;
  positions[p3] = x;
  positions[p3 + 1] = y;
  positions[p3 + 2] = z;

  const p4 = idx * 4;
  meta[p4] = lum;
  meta[p4 + 1] = sizeScale;
  meta[p4 + 2] = depth;
  meta[p4 + 3] = seedVal;
}

function buildCollegiax(
  count: number,
  lineSegs: number,
  rand: () => number
): Pick<
  ProjectFormationData,
  "positions" | "meta" | "linePositions" | "lineAlphas"
> {
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);
  const linePositions = new Float32Array(lineSegs * 2 * 3);
  const lineAlphas = new Float32Array(lineSegs * 2);

  // 6 Student, Club, Event, Notice, Schedule, and Service hubs around central quad
  const hubs = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const r = i % 2 === 0 ? 1.02 : 0.86;
    return {
      x: Math.cos(a) * r,
      y: -0.18 + (i % 3) * 0.08,
      z: Math.sin(a) * r * 0.88,
      a,
    };
  });

  for (let i = 0; i < count; i++) {
    const roll = rand();
    let x = 0, y = 0, z = 0, lum = 0.7, size = 0.8, depth = 0.5;

    if (roll < 0.29) {
      // Central Campus Quad: terraced steps + open colonnade + lattice spire
      const part = rand();
      if (part < 0.45) {
        const tier = Math.floor(rand() * 3);
        const a = rand() * Math.PI * 2;
        const r = (0.38 - tier * 0.08) + (rand() - 0.5) * 0.035;
        x = Math.cos(a) * r;
        z = Math.sin(a) * r;
        y = -0.46 + tier * 0.11 + (rand() - 0.5) * 0.02;
        lum = 0.65 + tier * 0.1;
        size = 0.72 + rand() * 0.45;
      } else if (part < 0.8) {
        // Colonnade & arched dome ribs
        const col = Math.floor(rand() * 8);
        const a = (col / 8) * Math.PI * 2;
        const t = rand();
        if (t < 0.55) {
          const r = 0.27;
          x = Math.cos(a) * r + (rand() - 0.5) * 0.02;
          z = Math.sin(a) * r + (rand() - 0.5) * 0.02;
          y = -0.22 + (t / 0.55) * 0.44;
          lum = 0.82 + rand() * 0.16;
          size = 0.85;
        } else {
          const u = ((t - 0.55) / 0.45) * (Math.PI * 0.5);
          const r = Math.cos(u) * 0.27;
          x = Math.cos(a) * r + (rand() - 0.5) * 0.02;
          z = Math.sin(a) * r + (rand() - 0.5) * 0.02;
          y = 0.22 + Math.sin(u) * 0.34;
          lum = 0.86 + rand() * 0.14;
          size = 0.88;
        }
      } else {
        // Open spire beacon
        const h = Math.pow(rand(), 0.75);
        x = (rand() - 0.5) * 0.03 * (1 - h);
        z = (rand() - 0.5) * 0.03 * (1 - h);
        y = 0.54 + h * 0.32;
        lum = 0.94;
        size = h > 0.8 ? 1.15 : 0.75;
      }
      depth = 0.9;
    } else if (roll < 0.72) {
      // 6 Connected Student / Club / Event Pavilions
      const hubIdx = i % hubs.length;
      const hub = hubs[hubIdx];
      const u = rand() * Math.PI * 2;
      const shapeRoll = rand();
      if (shapeRoll < 0.5) {
        // Pavilion base disc + rim
        const rr = rand() < 0.65 ? 0.19 : rand() * 0.19;
        x = hub.x + Math.cos(u) * rr;
        z = hub.z + Math.sin(u) * rr;
        y = hub.y - 0.08 + (rand() - 0.5) * 0.02;
        lum = 0.64 + rand() * 0.28;
        size = 0.72 + rand() * 0.4;
      } else if (shapeRoll < 0.86) {
        // Vertical ribs + floating canopy crown
        const spoke = Math.floor(rand() * 4);
        const sa = hub.a + (spoke / 4) * Math.PI * 2;
        const h = rand();
        x = hub.x + Math.cos(sa) * (0.14 * (1 - h * 0.35));
        z = hub.z + Math.sin(sa) * (0.14 * (1 - h * 0.35));
        y = hub.y - 0.07 + h * 0.24;
        lum = 0.72 + h * 0.25;
        size = 0.78 + rand() * 0.38;
      } else {
        // Hovering communication node ring above pavilion
        const rr = 0.23 + (rand() - 0.5) * 0.025;
        x = hub.x + Math.cos(u) * rr;
        z = hub.z + Math.sin(u) * rr;
        y = hub.y + 0.12;
        lum = 0.48 + rand() * 0.35;
        size = 0.58;
      }
      depth = 0.72;
    } else if (roll < 0.92) {
      // Elevated catenary campus bridges & communication data streams
      const hA = hubs[i % hubs.length];
      const toCenter = rand() < 0.55;
      const tx = toCenter ? 0 : hubs[(i + 1) % hubs.length].x;
      const ty = toCenter ? 0.04 : hubs[(i + 1) % hubs.length].y;
      const tz = toCenter ? 0 : hubs[(i + 1) % hubs.length].z;
      const t = rand();
      const arch = Math.sin(t * Math.PI) * (toCenter ? 0.34 : 0.22);
      x = hA.x + (tx - hA.x) * t + (rand() - 0.5) * 0.018;
      y = hA.y + (ty - hA.y) * t + arch + (rand() - 0.5) * 0.015;
      z = hA.z + (tz - hA.z) * t + (rand() - 0.5) * 0.018;
      lum = 0.44 + Math.sin(t * Math.PI) * 0.46;
      size = 0.56 + rand() * 0.35;
      depth = 0.6;
    } else {
      // Wide courtyard terrace ring & ambient atmosphere
      const a = rand() * Math.PI * 2;
      const r = 1.24 + rand() * 0.24;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r * 0.9;
      y = -0.52 + (rand() - 0.5) * 0.08;
      lum = 0.16 + rand() * 0.22;
      size = 0.44 + rand() * 0.32;
      depth = 0.28;
    }

    writeParticle(positions, meta, i, x, y, z, lum, size, depth, rand());
  }

  let lCursor = 0;
  const pushSeg = (
    x1: number, y1: number, z1: number,
    x2: number, y2: number, z2: number,
    alpha: number
  ) => {
    if (lCursor >= lineSegs) return;
    const base = lCursor * 6;
    linePositions[base] = x1;
    linePositions[base + 1] = y1;
    linePositions[base + 2] = z1;
    linePositions[base + 3] = x2;
    linePositions[base + 4] = y2;
    linePositions[base + 5] = z2;
    lineAlphas[lCursor * 2] = alpha;
    lineAlphas[lCursor * 2 + 1] = alpha;
    lCursor++;
  };

  // Curved bridge filaments hub <-> core and hub <-> hub
  for (let h = 0; h < hubs.length; h++) {
    const a = hubs[h];
    const b = hubs[(h + 1) % hubs.length];
    for (let s = 0; s < 14; s++) {
      const t0 = s / 14;
      const t1 = (s + 1) / 14;
      pushSeg(
        a.x * (1 - t0), a.y + (0.08 - a.y) * t0 + Math.sin(t0 * Math.PI) * 0.34, a.z * (1 - t0),
        a.x * (1 - t1), a.y + (0.08 - a.y) * t1 + Math.sin(t1 * Math.PI) * 0.34, a.z * (1 - t1),
        0.34
      );
      pushSeg(
        a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0 + Math.sin(t0 * Math.PI) * 0.22, a.z + (b.z - a.z) * t0,
        a.x + (b.x - a.x) * t1, a.y + (b.y - a.y) * t1 + Math.sin(t1 * Math.PI) * 0.22, a.z + (b.z - a.z) * t1,
        0.24
      );
    }
  }
  while (lCursor < lineSegs) {
    const a = (lCursor / Math.max(1, lineSegs)) * Math.PI * 2;
    const n = ((lCursor + 1) / Math.max(1, lineSegs)) * Math.PI * 2;
    pushSeg(Math.cos(a) * 1.24, -0.5, Math.sin(a) * 1.12, Math.cos(n) * 1.24, -0.5, Math.sin(n) * 1.12, 0.14);
  }

  return { positions, meta, linePositions, lineAlphas };
}

function buildAISocialOS(
  count: number,
  lineSegs: number,
  rand: () => number
): Pick<
  ProjectFormationData,
  "positions" | "meta" | "linePositions" | "lineAlphas"
> {
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);
  const linePositions = new Float32Array(lineSegs * 2 * 3);
  const lineAlphas = new Float32Array(lineSegs * 2);

  for (let i = 0; i < count; i++) {
    const roll = rand();
    let x = 0, y = 0, z = 0, lum = 0.7, size = 0.8, depth = 0.5;

    if (roll < 0.25) {
      // Left Stage: Information Discovery Fan (5 intake discovery rays converging to x = -0.35)
      const ray = i % 5;
      const t = rand();
      const spreadY = ((ray - 2) / 2) * 0.54 * (1 - t * 0.72);
      const spreadZ = Math.sin(ray * 1.9 + t * 2.1) * 0.34 * (1 - t * 0.65);
      x = -1.35 + t * 0.96 + (rand() - 0.5) * 0.025;
      y = spreadY + Math.sin(t * 6 + ray) * 0.04 + (rand() - 0.5) * 0.02;
      z = spreadZ + (rand() - 0.5) * 0.025;
      lum = 0.48 + t * 0.42;
      size = 0.62 + t * 0.38;
      depth = 0.68;
    } else if (roll < 0.55) {
      // Center Stage: Gemini Neural Core (polyhedral cognitive lattice + inner brilliance at x = -0.18)
      const part = rand();
      const cx = -0.18;
      if (part < 0.32) {
        const phi = rand() * Math.PI * 2;
        const cosT = rand() * 2 - 1;
        const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
        const r = Math.pow(rand(), 0.72) * 0.22;
        x = cx + r * sinT * Math.cos(phi);
        y = r * cosT;
        z = r * sinT * Math.sin(phi);
        lum = 0.88 + rand() * 0.12;
        size = 0.96;
      } else {
        // 3 orthogonal intelligence gyro-rings & star facets
        const ring = i % 3;
        const a = rand() * Math.PI * 2;
        const r = 0.35 + Math.sin(a * 4) * 0.05 + (rand() - 0.5) * 0.025;
        const [rx, ry, rz] = rotate3D(Math.cos(a) * r, (rand() - 0.5) * 0.03, Math.sin(a) * r, ring * 1.05, 0.4, ring * 0.62);
        x = cx + rx;
        y = ry;
        z = rz;
        lum = 0.58 + rand() * 0.38;
        size = 0.7 + rand() * 0.42;
      }
      depth = 0.95;
    } else if (roll < 0.77) {
      // Mid-Right Checkpoint: Human Approval Gate (crisp upright vertical dual iris rings at x = 0.46)
      const gx = 0.46;
      const ringKind = rand();
      const a = rand() * Math.PI * 2;
      const r = ringKind < 0.55 ? 0.42 : ringKind < 0.85 ? 0.28 : rand() * 0.16;
      const yOff = Math.sin(a) * r;
      const zOff = Math.cos(a) * r;
      x = gx + (rand() - 0.5) * (ringKind > 0.85 ? 0.06 : 0.02);
      y = yOff;
      z = zOff;
      lum = ringKind < 0.55 ? 0.84 : 0.95;
      size = ringKind < 0.55 ? 0.82 : 0.95;
      depth = 0.86;
    } else {
      // Downstream: 3 Publishing Destination Streams (with spaced in-progress signal nodes!)
      const branch = i % 3;
      const t = rand();
      // Leave delicate pulsed gaps after approval gate to denote integrations in progress
      const pulse = Math.sin(t * Math.PI * 9);
      const targetY = (branch - 1) * 0.42;
      const targetZ = (branch === 1 ? 0.25 : -0.18) * t;
      x = 0.04 + t * 1.32 + (rand() - 0.5) * 0.02;
      y = targetY * Math.pow(Math.max(0, (t - 0.25) / 0.75), 1.1) + (rand() - 0.5) * 0.025;
      z = targetZ + (rand() - 0.5) * 0.025;
      lum = t < 0.38 ? 0.78 : (0.36 + 0.44 * Math.max(0, pulse)) * (1 - (t - 0.38) * 0.35);
      size = t > 0.72 ? 0.55 : 0.72;
      depth = 0.62;
    }

    writeParticle(positions, meta, i, x, y, z, lum, size, depth, rand());
  }

  let lCursor = 0;
  const pushSeg = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, a: number) => {
    if (lCursor >= lineSegs) return;
    const b = lCursor * 6;
    linePositions[b] = x1; linePositions[b + 1] = y1; linePositions[b + 2] = z1;
    linePositions[b + 3] = x2; linePositions[b + 4] = y2; linePositions[b + 5] = z2;
    lineAlphas[lCursor * 2] = a; lineAlphas[lCursor * 2 + 1] = a;
    lCursor++;
  };

  // Approval gate vertical ring segments & workflow backbone
  const gateSegs = 48;
  for (let s = 0; s < gateSegs; s++) {
    const a1 = (s / gateSegs) * Math.PI * 2;
    const a2 = ((s + 1) / gateSegs) * Math.PI * 2;
    pushSeg(0.46, Math.sin(a1) * 0.42, Math.cos(a1) * 0.42, 0.46, Math.sin(a2) * 0.42, Math.cos(a2) * 0.42, 0.35);
  }
  while (lCursor < lineSegs) {
    const ray = lCursor % 5;
    const seg = Math.floor(lCursor / 5) % 12;
    const t0 = seg / 12;
    const t1 = (seg + 1) / 12;
    const x0 = -1.3 + t0 * 1.12;
    const x1 = -1.3 + t1 * 1.12;
    const y0 = ((ray - 2) / 2) * 0.52 * (1 - t0 * 0.85);
    const y1 = ((ray - 2) / 2) * 0.52 * (1 - t1 * 0.85);
    pushSeg(x0, y0, Math.sin(ray * 1.9 + t0) * 0.25, x1, y1, Math.sin(ray * 1.9 + t1) * 0.25, 0.22);
  }

  return { positions, meta, linePositions, lineAlphas };
}

function sampleBoxEdgeOrPlane(
  rand: () => number,
  xMin: number, xMax: number,
  yMin: number, yMax: number,
  zMin: number, zMax: number,
  mullionCols = 0
): { x: number; y: number; z: number; lum: number; size: number } {
  const pick = rand();
  let x = xMin + rand() * (xMax - xMin);
  let y = yMin + rand() * (yMax - yMin);
  let z = zMin + rand() * (zMax - zMin);
  let lum = 0.65;
  let size = 0.72;

  if (pick < 0.48) {
    // Crisp architectural edges
    const edge = Math.floor(rand() * 12);
    const t = rand();
    const useX = edge & 1 ? xMax : xMin;
    const useY = edge & 2 ? yMax : yMin;
    const useZ = edge & 4 ? zMax : zMin;
    if (edge < 4) {
      x = xMin + t * (xMax - xMin); y = useY; z = useZ;
    } else if (edge < 8) {
      x = useX; y = yMin + t * (yMax - yMin); z = useZ;
    } else {
      x = useX; y = useY; z = zMin + t * (zMax - zMin);
    }
    lum = 0.92;
    size = 0.88;
  } else if (mullionCols > 0 && pick < 0.78) {
    // Architectural facade vertical window mullions
    const col = Math.floor(rand() * (mullionCols + 1));
    x = xMin + (col / mullionCols) * (xMax - xMin);
    y = yMin + rand() * (yMax - yMin);
    z = rand() < 0.5 ? zMax : zMin;
    lum = 0.78;
    size = 0.76;
  } else {
    // Subtle facade surface fill (glass / concrete plane hint)
    const face = Math.floor(rand() * 3);
    if (face === 0) z = rand() < 0.5 ? zMax : zMin;
    else if (face === 1) y = rand() < 0.5 ? yMax : yMin;
    else x = rand() < 0.5 ? xMax : xMin;
    lum = 0.34 + rand() * 0.22;
    size = 0.56;
  }

  return { x, y, z, lum, size };
}

function buildPropertyHubVilla(
  count: number,
  lineSegs: number,
  rand: () => number
): Pick<
  ProjectFormationData,
  "positions" | "meta" | "linePositions" | "lineAlphas"
> {
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);
  const linePositions = new Float32Array(lineSegs * 2 * 3);
  const lineAlphas = new Float32Array(lineSegs * 2);

  for (let i = 0; i < count; i++) {
    const roll = rand();
    let s = { x: 0, y: 0, z: 0, lum: 0.6, size: 0.7 };

    if (roll < 0.34) {
      // Lower Living Pavilion + Glass Curtain Wall Mullions
      s = sampleBoxEdgeOrPlane(rand, -1.06, 0.52, -0.46, 0.04, -0.44, 0.44, 6);
    } else if (roll < 0.62) {
      // Cantilevered Upper Master Volume
      s = sampleBoxEdgeOrPlane(rand, -0.34, 1.08, 0.06, 0.52, -0.38, 0.48, 5);
    } else if (roll < 0.74) {
      // Overhanging Roof Slab + Slatted Pergola Beams
      if (rand() < 0.55) {
        s = sampleBoxEdgeOrPlane(rand, -0.46, 1.18, 0.52, 0.58, -0.46, 0.56, 0);
      } else {
        const rafter = Math.floor(rand() * 9);
        s = {
          x: -1.16 + (rafter / 8) * 0.78 + (rand() - 0.5) * 0.015,
          y: 0.06 + (rand() - 0.5) * 0.012,
          z: -0.46 + rand() * 0.94,
          lum: 0.84,
          size: 0.76,
        };
      }
    } else if (roll < 0.86) {
      // Entrance Portico Steps, Interior Stair Diagonal & Courtyard Reflecting Pool
      const detail = rand();
      if (detail < 0.4) {
        const step = Math.floor(rand() * 4);
        s = sampleBoxEdgeOrPlane(
          rand,
          -0.25 + step * 0.04, 0.25 - step * 0.04,
          -0.54 + step * 0.04, -0.50 + step * 0.04,
          0.44 + (3 - step) * 0.07, 0.48 + (3 - step) * 0.07,
          0
        );
      } else if (detail < 0.68) {
        // Interior open architectural staircase diagonal
        const st = Math.floor(rand() * 8);
        const t = st / 7;
        s = {
          x: -0.22 + t * 0.44 + (rand() - 0.5) * 0.14,
          y: -0.44 + t * 0.48,
          z: -0.15 + (rand() - 0.5) * 0.14,
          lum: 0.88,
          size: 0.82,
        };
      } else {
        // Rectangular reflecting pool / terrace deck
        s = sampleBoxEdgeOrPlane(rand, 0.54, 1.18, -0.52, -0.49, 0.12, 0.56, 0);
      }
    } else {
      // Architectural Ground Plinth & Site Elevation Contours
      const ring = Math.floor(rand() * 3);
      const lx = (rand() - 0.5) * (2.6 + ring * 0.28);
      const lz = (rand() - 0.5) * (1.7 + ring * 0.25);
      s = {
        x: lx,
        y: -0.56 - ring * 0.03,
        z: lz,
        lum: 0.18 + rand() * 0.2,
        size: 0.46,
      };
    }

    writeParticle(positions, meta, i, s.x, s.y, s.z, s.lum, s.size, 0.85, rand());
  }

  let lCursor = 0;
  const pushBoxLines = (
    x1: number, x2: number, y1: number, y2: number, z1: number, z2: number, a: number
  ) => {
    const corners = [
      [x1, y1, z1], [x2, y1, z1], [x2, y2, z1], [x1, y2, z1],
      [x1, y1, z2], [x2, y1, z2], [x2, y2, z2], [x1, y2, z2],
    ];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    for (const [p, q] of edges) {
      if (lCursor >= lineSegs) break;
      const b = lCursor * 6;
      linePositions[b] = corners[p][0]; linePositions[b + 1] = corners[p][1]; linePositions[b + 2] = corners[p][2];
      linePositions[b + 3] = corners[q][0]; linePositions[b + 4] = corners[q][1]; linePositions[b + 5] = corners[q][2];
      lineAlphas[lCursor * 2] = a; lineAlphas[lCursor * 2 + 1] = a;
      lCursor++;
    }
  };

  pushBoxLines(-1.06, 0.52, -0.46, 0.04, -0.44, 0.44, 0.36);
  pushBoxLines(-0.34, 1.08, 0.06, 0.52, -0.38, 0.48, 0.42);
  pushBoxLines(-0.46, 1.18, 0.52, 0.58, -0.46, 0.56, 0.44);
  pushBoxLines(-1.28, 1.28, -0.54, -0.52, -0.68, 0.68, 0.16);
  while (lCursor < lineSegs) {
    const m = lCursor % 6;
    const mx = -1.06 + (m / 5) * 1.58;
    const b = lCursor * 6;
    linePositions[b] = mx; linePositions[b + 1] = -0.46; linePositions[b + 2] = 0.44;
    linePositions[b + 3] = mx; linePositions[b + 4] = 0.04; linePositions[b + 5] = 0.44;
    lineAlphas[lCursor * 2] = 0.24; lineAlphas[lCursor * 2 + 1] = 0.24;
    lCursor++;
  }

  return { positions, meta, linePositions, lineAlphas };
}

function buildRenewableSolarWind(
  count: number,
  lineSegs: number,
  rand: () => number
): Pick<
  ProjectFormationData,
  "positions" | "meta" | "linePositions" | "lineAlphas"
> {
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);
  const linePositions = new Float32Array(lineSegs * 2 * 3);
  const lineAlphas = new Float32Array(lineSegs * 2);

  for (let i = 0; i < count; i++) {
    const roll = rand();
    let x = 0, y = 0, z = 0, lum = 0.68, size = 0.78, depth = 0.65;

    if (roll < 0.4) {
      // Tilted Photovoltaic Solar Collector Banks (2 staggered banks on left-center)
      const bank = i % 2;
      const u = (rand() - 0.5) * 0.96;
      const v = (rand() - 0.5) * 0.52;
      const onCellLine = Math.abs((u * 5) % 1) < 0.14 || Math.abs((v * 4) % 1) < 0.14;
      const [rx, ry, rz] = rotate3D(u, 0, v, 0.48, 0.18, 0);
      x = -0.68 + bank * 0.22 + rx;
      y = -0.26 + bank * 0.16 + ry;
      z = -0.24 + bank * 0.46 + rz;
      lum = onCellLine ? 0.92 : 0.45 + rand() * 0.25;
      size = onCellLine ? 0.88 : 0.58;
      depth = 0.8;
    } else if (roll < 0.74) {
      // Tapered Wind Turbine Mast + Nacelle + 3 Swept Airfoil Blades at x = 0.68
      const tx = 0.68;
      const tz = -0.05;
      const part = rand();
      if (part < 0.34) {
        // Tapered tubular tower
        const h = rand();
        const a = rand() * Math.PI * 2;
        const r = 0.055 * (1 - h * 0.58);
        x = tx + Math.cos(a) * r;
        z = tz + Math.sin(a) * r;
        y = -0.58 + h * 1.12;
        lum = 0.74 + h * 0.2;
        size = 0.74;
      } else if (part < 0.45) {
        // Nacelle hub
        const t = (rand() - 0.5) * 0.22;
        x = tx + (rand() - 0.5) * 0.08;
        y = 0.54 + (rand() - 0.5) * 0.07;
        z = tz + t;
        lum = 0.96;
        size = 0.96;
      } else {
        // 3 Swept Rotor Blades (120 deg intervals facing slightly oblique viewer angle)
        const blade = i % 3;
        const baseA = 0.42 + (blade / 3) * Math.PI * 2;
        const r = Math.pow(rand(), 0.72) * 0.68;
        const chordWidth = (1 - r / 0.72) * 0.048 + 0.008;
        const along = r;
        const perp = (rand() - 0.5) * chordWidth;
        const bx = Math.cos(baseA) * along - Math.sin(baseA) * perp;
        const by = Math.sin(baseA) * along + Math.cos(baseA) * perp;
        const [rx, ry, rz] = rotate3D(bx, by, 0.09 + (rand() - 0.5) * 0.015, 0, -0.28, 0);
        x = tx + rx;
        y = 0.54 + ry;
        z = tz + rz;
        lum = 0.78 + rand() * 0.22;
        size = 0.76 + (1 - r / 0.72) * 0.3;
      }
      depth = 0.92;
    } else {
      // Laminar Airflow Ribbons & Terrain Energy Grid
      const stream = i % 4;
      const t = rand();
      x = -1.35 + t * 2.7;
      y = -0.45 + stream * 0.28 + Math.sin(x * 2.4 + stream) * 0.09 + (rand() - 0.5) * 0.025;
      z = -0.55 + stream * 0.36 + Math.cos(x * 1.8) * 0.18 + (rand() - 0.5) * 0.025;
      lum = 0.24 + Math.sin(t * Math.PI) * 0.36;
      size = 0.5 + rand() * 0.3;
      depth = 0.4;
    }

    writeParticle(positions, meta, i, x, y, z, lum, size, depth, rand());
  }

  let lCursor = 0;
  const pushSeg = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, a: number) => {
    if (lCursor >= lineSegs) return;
    const b = lCursor * 6;
    linePositions[b] = x1; linePositions[b + 1] = y1; linePositions[b + 2] = z1;
    linePositions[b + 3] = x2; linePositions[b + 4] = y2; linePositions[b + 5] = z2;
    lineAlphas[lCursor * 2] = a; lineAlphas[lCursor * 2 + 1] = a;
    lCursor++;
  };

  // Rotor blades outline + solar lattice lines
  for (let b = 0; b < 3; b++) {
    const ba = 0.42 + (b / 3) * Math.PI * 2;
    const [rx, ry, rz] = rotate3D(Math.cos(ba) * 0.68, Math.sin(ba) * 0.68, 0.09, 0, -0.28, 0);
    pushSeg(0.68, 0.54, 0.04, 0.68 + rx, 0.54 + ry, -0.05 + rz, 0.46);
  }
  pushSeg(0.68, -0.58, -0.05, 0.68, 0.54, -0.05, 0.42);
  while (lCursor < lineSegs) {
    const k = lCursor % 6;
    const s = Math.floor(lCursor / 6) % 16;
    const t0 = s / 16;
    const t1 = (s + 1) / 16;
    const x0 = -1.25 + t0 * 2.5;
    const x1 = -1.25 + t1 * 2.5;
    const y0 = -0.4 + k * 0.16 + Math.sin(x0 * 2.2 + k) * 0.08;
    const y1 = -0.4 + k * 0.16 + Math.sin(x1 * 2.2 + k) * 0.08;
    pushSeg(x0, y0, (k - 2.5) * 0.2, x1, y1, (k - 2.5) * 0.2, 0.16);
  }

  return { positions, meta, linePositions, lineAlphas };
}

function buildGbmMriCortex(
  count: number,
  lineSegs: number,
  rand: () => number
): Pick<
  ProjectFormationData,
  "positions" | "meta" | "linePositions" | "lineAlphas"
> {
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);
  const linePositions = new Float32Array(lineSegs * 2 * 3);
  const lineAlphas = new Float32Array(lineSegs * 2);

  const sliceCount = 11;

  for (let i = 0; i < count; i++) {
    const roll = rand();
    let x = 0, y = 0, z = 0, lum = 0.66, size = 0.74, depth = 0.7;

    if (roll < 0.7) {
      // Multi-slice axial/coronal tomographic cerebral hemispheres
      const sliceIdx = i % sliceCount;
      const ny = (sliceIdx / (sliceCount - 1)) * 2 - 1; // -1..1
      const sliceRadiusY = Math.sqrt(Math.max(0.08, 1 - ny * ny * 0.86));
      const side = rand() < 0.5 ? -1 : 1;
      const a = rand() * Math.PI * 2;

      // Gyri/sulci cortical ribbon modulation
      const sulci =
        1 +
        0.105 * Math.sin(a * 7 + sliceIdx * 0.9) +
        0.048 * Math.cos(a * 14 - sliceIdx);
      const isWhiteMatter = rand() < 0.36;
      const radialScale = isWhiteMatter ? 0.35 + rand() * 0.42 : 0.86 + rand() * 0.14;

      const lx = (Math.cos(a) * 0.32 * radialScale * sulci * sliceRadiusY) + side * 0.19 * sliceRadiusY;
      const lz = Math.sin(a) * 0.72 * radialScale * sulci * sliceRadiusY;
      const ly = ny * 0.52 + (rand() - 0.5) * 0.015;

      [x, y, z] = rotate3D(lx, ly, lz, 0.24, 0.36, -0.08);
      lum = isWhiteMatter ? 0.48 + rand() * 0.28 : 0.72 + rand() * 0.26;
      size = isWhiteMatter ? 0.58 : 0.78 + rand() * 0.32;
      depth = 0.85;
    } else if (roll < 0.88) {
      // Orthogonal MRI Slice Fiducial Rings (Sagittal & Axial Calibration Planes)
      const plane = i % 3;
      const a = rand() * Math.PI * 2;
      const r = 0.94 + (rand() - 0.5) * 0.018;
      const [rx, ry, rz] =
        plane === 0
          ? rotate3D(Math.cos(a) * r, 0, Math.sin(a) * r, 0.24, 0.36, -0.08)
          : plane === 1
            ? rotate3D(Math.cos(a) * r, Math.sin(a) * r, 0, 0.24, 0.36, -0.08)
            : rotate3D(0, Math.sin(a) * r, Math.cos(a) * r, 0.24, 0.36, -0.08);
      x = rx; y = ry; z = rz;
      lum = 0.36 + 0.24 * Math.sin(a * 6);
      size = 0.56;
      depth = 0.65;
    } else {
      // Exploratory Multi-Parametric Feature Projection Axes
      const axis = i % 4;
      const t = (rand() - 0.5) * 2.1;
      const spread = (rand() - 0.5) * 0.05;
      const base = axis === 0 ? [t, spread, spread] : axis === 1 ? [spread, t * 0.7, spread] : [spread, spread, t];
      [x, y, z] = rotate3D(base[0], base[1], base[2], 0.24, 0.36, -0.08);
      lum = 0.22 + rand() * 0.32;
      size = 0.48;
      depth = 0.4;
    }

    writeParticle(positions, meta, i, x, y, z, lum, size, depth, rand());
  }

  let lCursor = 0;
  const pushSeg = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, a: number) => {
    if (lCursor >= lineSegs) return;
    const b = lCursor * 6;
    linePositions[b] = x1; linePositions[b + 1] = y1; linePositions[b + 2] = z1;
    linePositions[b + 3] = x2; linePositions[b + 4] = y2; linePositions[b + 5] = z2;
    lineAlphas[lCursor * 2] = a; lineAlphas[lCursor * 2 + 1] = a;
    lCursor++;
  };

  // Multi-slice tomographic contour rings + fiducials
  const segsPerRing = 36;
  for (let s = 0; s < 5; s++) {
    const ny = (s / 4) * 1.4 - 0.7;
    const rad = Math.sqrt(Math.max(0.12, 1 - ny * ny * 0.85));
    for (let k = 0; k < segsPerRing; k++) {
      const a1 = (k / segsPerRing) * Math.PI * 2;
      const a2 = ((k + 1) / segsPerRing) * Math.PI * 2;
      const [x1, y1, z1] = rotate3D(Math.cos(a1) * 0.44 * rad, ny * 0.5, Math.sin(a1) * 0.68 * rad, 0.24, 0.36, -0.08);
      const [x2, y2, z2] = rotate3D(Math.cos(a2) * 0.44 * rad, ny * 0.5, Math.sin(a2) * 0.68 * rad, 0.24, 0.36, -0.08);
      pushSeg(x1, y1, z1, x2, y2, z2, 0.24);
    }
  }
  while (lCursor < lineSegs) {
    const a1 = (lCursor / Math.max(1, lineSegs)) * Math.PI * 2;
    const a2 = ((lCursor + 1) / Math.max(1, lineSegs)) * Math.PI * 2;
    const [x1, y1, z1] = rotate3D(Math.cos(a1) * 0.94, 0, Math.sin(a1) * 0.94, 0.24, 0.36, -0.08);
    const [x2, y2, z2] = rotate3D(Math.cos(a2) * 0.94, 0, Math.sin(a2) * 0.94, 0.24, 0.36, -0.08);
    pushSeg(x1, y1, z1, x2, y2, z2, 0.18);
  }

  return { positions, meta, linePositions, lineAlphas };
}

export function buildAllProjectFormations(
  isMobile: boolean
): Record<ProjectSculptureKind, ProjectFormationData> {
  const particleCount = isMobile ? 9000 : 16500;
  const lineSegs = isMobile ? 280 : 480;

  const builders: Record<
    ProjectSculptureKind,
    (
      c: number,
      ls: number,
      r: () => number
    ) => Pick<
      ProjectFormationData,
      "positions" | "meta" | "linePositions" | "lineAlphas"
    >
  > = {
    "collegiax-campus": buildCollegiax,
    "ai-social-workflow": buildAISocialOS,
    "propertyhub-villa": buildPropertyHubVilla,
    "renewable-solar-wind": buildRenewableSolarWind,
    "gbm-mri-cortex": buildGbmMriCortex,
  };

  const seeds: Record<ProjectSculptureKind, number> = {
    "collegiax-campus": 1401,
    "ai-social-workflow": 1402,
    "propertyhub-villa": 1403,
    "renewable-solar-wind": 1404,
    "gbm-mri-cortex": 1405,
  };

  const out = {} as Record<ProjectSculptureKind, ProjectFormationData>;
  for (const kind of Object.keys(builders) as ProjectSculptureKind[]) {
    const built = builders[kind](particleCount, lineSegs, createPrng(seeds[kind]));
    out[kind] = {
      kind,
      particleCount,
      positions: built.positions,
      meta: built.meta,
      lineVertexCount: lineSegs * 2,
      linePositions: built.linePositions,
      lineAlphas: built.lineAlphas,
    };
  }
  return out;
}

/**
 * Exact JS mirror of the GPU vertex shader's curved continuous particle morph.
 * Called ONLY at the instant a project switch interrupts an active transition,
 * capturing the current rendered 3D position into aFrom so zero snap/reset occurs.
 */
export function snapshotCurrentMorphState(
  fromPos: Float32Array,
  fromMeta: Float32Array,
  toPos: Float32Array,
  toMeta: Float32Array,
  morphT: number,
  outPos: Float32Array,
  outMeta: Float32Array
): void {
  const count = Math.floor(fromPos.length / 3);
  for (let i = 0; i < count; i++) {
    const p3 = i * 3;
    const p4 = i * 4;
    const seed = fromMeta[p4 + 3];

    // Match vertex shader stagger + cubic smoothstep
    const delay = seed * 0.22;
    const span = 1.0 - delay;
    const raw = Math.max(0, Math.min(1, (morphT - delay) / Math.max(0.01, span)));
    const eased = raw * raw * (3 - 2 * raw);

    const ax = fromPos[p3];
    const ay = fromPos[p3 + 1];
    const az = fromPos[p3 + 2];
    const bx = toPos[p3];
    const by = toPos[p3 + 1];
    const bz = toPos[p3 + 2];

    const dx = bx - ax;
    const dy = by - ay;
    const dz = bz - az;

    // Cross swirl perpendicular vector cross(delta, (0, 1, 0)) = (-dz, 0, dx)
    const arc = Math.sin(eased * Math.PI);
    const swirlSign = seed < 0.5 ? 1 : -1;
    const swirlAmp = (0.16 + 0.14 * seed) * arc * swirlSign;
    const radialLift = (seed - 0.5) * 0.28 * arc;

    outPos[p3] = ax + dx * eased - dz * swirlAmp;
    outPos[p3 + 1] = ay + dy * eased + radialLift;
    outPos[p3 + 2] = az + dz * eased + dx * swirlAmp;

    outMeta[p4] = fromMeta[p4] + (toMeta[p4] - fromMeta[p4]) * eased;
    outMeta[p4 + 1] = fromMeta[p4 + 1] + (toMeta[p4 + 1] - fromMeta[p4 + 1]) * eased;
    outMeta[p4 + 2] = fromMeta[p4 + 2] + (toMeta[p4 + 2] - fromMeta[p4 + 2]) * eased;
    outMeta[p4 + 3] = fromMeta[p4 + 3] + (toMeta[p4 + 3] - fromMeta[p4 + 3]) * eased;
  }
}
