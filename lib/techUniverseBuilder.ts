import type {
  TechCategoryMeta,
  TechShapeKind,
  TechnologyItem,
} from "../config/portfolioContent";
import { createPrng } from "./prng";

export interface TechOrbitDescriptor {
  readonly techIndex: number; // 0..16
  readonly techId: string;
  readonly orbitIndex: number; // 0..5
  readonly radius: number;
  readonly speed: number;
  readonly baseAzimuthRad: number;
  readonly eccentricity: number;
  readonly tiltX: number;
  readonly tiltZ: number;
}

export interface TechUniverseGeometryData {
  readonly particleCount: number;
  readonly particlePositions: Float32Array; // vec3
  readonly particleMeta: Float32Array; // vec4(lum, sizeScale, slot, phase)
  readonly lineVertexCount: number;
  readonly linePositions: Float32Array; // vec3
  readonly lineMeta: Float32Array; // vec4(alpha, slot, phase, role)
  readonly orbits: readonly TechOrbitDescriptor[];
  readonly maxTechSlot: number;
  readonly orbitTrackSlotBase: number;
  readonly orbitTrackCount: number;
  readonly ambientDustSlot: number;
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

export function computeOrbitPosition3D(
  orb: TechOrbitDescriptor,
  elapsedSec: number
): [number, number, number] {
  const az = orb.baseAzimuthRad + elapsedSec * orb.speed;
  const rx = orb.radius * (1 + orb.eccentricity * 0.45);
  const rz = orb.radius * (1 - orb.eccentricity * 0.45);
  const lx = Math.cos(az) * rx;
  const lz = Math.sin(az) * rz;
  const ly = Math.sin(az * 2.0 + orb.orbitIndex * 0.7) * 0.045;
  return rotate3D(lx, ly, lz, orb.tiltX, 0, orb.tiltZ);
}

interface LocalSample {
  x: number;
  y: number;
  z: number;
  lum: number;
  size: number;
}

function sampleShapePoint(
  kind: TechShapeKind,
  rand: () => number,
  radiusScale: number
): LocalSample {
  const s = radiusScale;
  switch (kind) {
    case "python-helix": {
      const strand = rand() < 0.5 ? 0 : Math.PI;
      const t = (rand() - 0.5) * Math.PI * 2.5;
      const r = 0.46 * s + (rand() - 0.5) * 0.09 * s;
      const x = Math.cos(t + strand) * r;
      const z = Math.sin(t + strand) * r;
      const y = (t / (Math.PI * 1.25)) * 0.76 * s;
      const [rx, ry, rz] = rotate3D(x, y, z, 0.35, 0.2, 0.28);
      return { x: rx, y: ry, z: rz, lum: 0.62 + rand() * 0.36, size: 0.66 + rand() * 0.5 };
    }
    case "js-logic-arcs": {
      const ring = Math.floor(rand() * 3);
      const a = rand() * Math.PI * 2;
      const r = (0.58 + (rand() - 0.5) * 0.08) * s;
      const lx = Math.cos(a) * r;
      const ly = Math.sin(a) * r * 0.68;
      const lz = (rand() - 0.5) * 0.07 * s;
      const tilts = [
        [0.45, 0.2, -0.35],
        [-0.5, 0.9, 0.42],
        [0.12, -0.75, 0.78],
      ][ring];
      const [rx, ry, rz] = rotate3D(lx, ly, lz, tilts[0], tilts[1], tilts[2]);
      const nodeBoost = rand() < 0.14 ? 0.3 : 0;
      return { x: rx, y: ry, z: rz, lum: 0.58 + rand() * 0.25 + nodeBoost, size: 0.62 + rand() * 0.45 + nodeBoost };
    }
    case "html-strata": {
      const layer = Math.floor(rand() * 3) - 1;
      const u = (rand() - 0.5) * 1.15 * s;
      const v = (rand() - 0.5) * 0.85 * s;
      const onBorder = rand() < 0.42;
      let lx = u;
      let lz = v;
      if (onBorder) {
        if (rand() < 0.5) lx = Math.sign(u || 1) * 0.56 * s;
        else lz = Math.sign(v || 1) * 0.41 * s;
      }
      const ly = layer * 0.28 * s + (rand() - 0.5) * 0.025 * s;
      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.42, 0.55, 0.12);
      return { x: rx, y: ry, z: rz, lum: onBorder ? 0.88 : 0.48 + rand() * 0.28, size: onBorder ? 0.95 : 0.62 };
    }
    case "css-grid-layers": {
      const plane = rand() < 0.5 ? -0.18 * s : 0.18 * s;
      const gx = (Math.floor(rand() * 4) - 1.5) * 0.34 * s;
      const gz = (Math.floor(rand() * 4) - 1.5) * 0.34 * s;
      const lx = rand() < 0.5 ? gx + (rand() - 0.5) * 0.04 * s : (rand() - 0.5) * 1.08 * s;
      const lz = rand() < 0.5 ? (rand() - 0.5) * 1.08 * s : gz + (rand() - 0.5) * 0.04 * s;
      const [rx, ry, rz] = rotate3D(lx, plane, lz, 0.56, 0.48, -0.2);
      return { x: rx, y: ry, z: rz, lum: 0.55 + rand() * 0.42, size: 0.6 + rand() * 0.45 };
    }
    case "nextjs-bridge": {
      const p = rand();
      let lx = 0, ly = 0, lz = 0, lum = 0.72;
      if (p < 0.42) {
        const a = rand() * Math.PI * 2;
        const r = (0.64 + (rand() - 0.5) * 0.05) * s;
        lx = Math.cos(a) * r;
        lz = Math.sin(a) * r;
        ly = 0.15 * s;
      } else if (p < 0.78) {
        const a = rand() * Math.PI * 2;
        const r = (0.44 + (rand() - 0.5) * 0.05) * s;
        lx = Math.cos(a) * r;
        lz = Math.sin(a) * r;
        ly = -0.16 * s;
      } else {
        const t = (rand() - 0.5) * 1.1 * s;
        lx = t;
        ly = -t * 0.32;
        lz = (rand() - 0.5) * 0.06 * s;
        lum = 0.94;
      }
      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.38, 0.3, 0.18);
      return { x: rx, y: ry, z: rz, lum, size: 0.66 + rand() * 0.46 };
    }
    case "ts-lattice": {
      const edge = Math.floor(rand() * 12);
      const t = rand() * 2 - 1;
      const h = 0.46 * s;
      let lx = 0, ly = 0, lz = 0;
      const s1 = edge & 1 ? h : -h;
      const s2 = edge & 2 ? h : -h;
      if (edge < 4) {
        lx = t * h; ly = s1; lz = s2;
      } else if (edge < 8) {
        lx = s1; ly = t * h; lz = s2;
      } else {
        lx = s1; ly = s2; lz = t * h;
      }
      lx += (rand() - 0.5) * 0.04 * s;
      ly += (rand() - 0.5) * 0.04 * s;
      lz += (rand() - 0.5) * 0.04 * s;
      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.55, 0.78, 0.25);
      return { x: rx, y: ry, z: rz, lum: 0.65 + rand() * 0.34, size: 0.68 + rand() * 0.42 };
    }
    case "tailwind-clusters": {
      const quad = Math.floor(rand() * 4);
      const cx = (quad % 2 === 0 ? -1 : 1) * 0.34 * s;
      const cz = (quad < 2 ? -1 : 1) * 0.34 * s;
      const a = rand() * Math.PI * 2;
      const r = Math.pow(rand(), 0.5) * 0.24 * s;
      const lx = cx + Math.cos(a) * r;
      const lz = cz + Math.sin(a) * r;
      const ly = Math.sin(lx * 4.5) * 0.12 * s + (rand() - 0.5) * 0.06 * s;
      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.48, 0.35, -0.2);
      return { x: rx, y: ry, z: rz, lum: 0.58 + rand() * 0.38, size: 0.64 + rand() * 0.44 };
    }
    case "node-hub": {
      const spoke = Math.floor(rand() * 6);
      const a0 = (spoke / 6) * Math.PI * 2;
      if (rand() < 0.34) {
        const a = rand() * Math.PI * 2;
        const r = (0.34 + (rand() - 0.5) * 0.05) * s;
        const [rx, ry, rz] = rotate3D(Math.cos(a) * r, (rand() - 0.5) * 0.08 * s, Math.sin(a) * r, 0.44, 0.2, 0.16);
        return { x: rx, y: ry, z: rz, lum: 0.85, size: 0.86 };
      }
      const along = 0.34 * s + rand() * 0.42 * s;
      const lx = Math.cos(a0) * along + (rand() - 0.5) * 0.06 * s;
      const lz = Math.sin(a0) * along + (rand() - 0.5) * 0.06 * s;
      const ly = (rand() - 0.5) * 0.12 * s;
      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.44, 0.2, 0.16);
      return { x: rx, y: ry, z: rz, lum: 0.56 + rand() * 0.38, size: 0.62 + rand() * 0.46 };
    }
    case "express-routing": {
      const lane = Math.floor(rand() * 3) - 1;
      const u = (rand() - 0.5) * 1.45 * s;
      const envelope = Math.cos((u / (0.8 * s)) * (Math.PI * 0.42));
      const lx = u;
      const ly = lane * 0.26 * s * Math.max(0.22, envelope) + (rand() - 0.5) * 0.03 * s;
      const lz = Math.sin(u * 3.8 + lane) * 0.14 * s;
      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.34, 0.42, 0.22);
      return { x: rx, y: ry, z: rz, lum: 0.6 + rand() * 0.36, size: 0.66 + rand() * 0.44 };
    }
    case "mysql-discs": {
      const tier = Math.floor(rand() * 3) - 1;
      const a = rand() * Math.PI * 2;
      const ringBias = rand() < 0.65 ? 0.52 * s : rand() * 0.52 * s;
      const lx = Math.cos(a) * ringBias;
      const lz = Math.sin(a) * ringBias;
      const ly = tier * 0.25 * s + (rand() - 0.5) * 0.025 * s;
      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.38, 0.15, -0.18);
      return { x: rx, y: ry, z: rz, lum: 0.62 + rand() * 0.35, size: 0.64 + rand() * 0.42 };
    }
    case "mongo-pods": {
      const pod = Math.floor(rand() * 5);
      const a0 = (pod / 5) * Math.PI * 2;
      const cx = Math.cos(a0) * 0.36 * s;
      const cz = Math.sin(a0) * 0.36 * s;
      const cy = ((pod % 2 === 0 ? 1 : -1) * 0.16) * s;
      const u = rand() * Math.PI * 2;
      const r = Math.pow(rand(), 0.55) * 0.22 * s;
      const [rx, ry, rz] = rotate3D(
        cx + Math.cos(u) * r,
        cy + (rand() - 0.5) * 0.22 * s,
        cz + Math.sin(u) * r,
        0.35,
        0.3,
        0.15
      );
      return { x: rx, y: ry, z: rz, lum: 0.55 + rand() * 0.4, size: 0.64 + rand() * 0.48 };
    }
    case "supabase-tiers": {
      const step = Math.floor(rand() * 3) - 1;
      const w = (0.48 - Math.abs(step) * 0.06) * s;
      const lx = (rand() - 0.5) * w * 2 + step * 0.1 * s;
      const lz = (rand() - 0.5) * w * 1.4;
      const ly = step * 0.26 * s + (rand() - 0.5) * 0.025 * s;
      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.44, 0.62, 0.14);
      return { x: rx, y: ry, z: rz, lum: 0.62 + rand() * 0.36, size: 0.66 + rand() * 0.42 };
    }
    case "turso-edge": {
      const node = Math.floor(rand() * 4);
      const verts = [
        [0, 0.42 * s, 0],
        [-0.4 * s, -0.26 * s, 0.28 * s],
        [0.4 * s, -0.26 * s, 0.28 * s],
        [0, -0.22 * s, -0.42 * s],
      ][node];
      const u = rand() * Math.PI * 2;
      const r = Math.pow(rand(), 0.65) * 0.19 * s;
      const [rx, ry, rz] = rotate3D(
        verts[0] + Math.cos(u) * r,
        verts[1] + (rand() - 0.5) * 0.18 * s,
        verts[2] + Math.sin(u) * r,
        0.25,
        0.45,
        -0.12
      );
      return { x: rx, y: ry, z: rz, lum: 0.66 + rand() * 0.34, size: 0.7 + rand() * 0.46 };
    }
    case "gemini-neural": {
      const p = rand();
      const phi = rand() * Math.PI * 2;
      const cosT = rand() * 2 - 1;
      const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
      // 4-point star harmonic envelope for neural radiance
      const star = 0.45 + 0.35 * Math.pow(Math.abs(Math.cos(phi * 2.0)) * sinT, 1.4);
      const r = (p < 0.28 ? rand() * 0.24 : star * (0.72 + 0.28 * rand())) * s;
      const lx = r * sinT * Math.cos(phi);
      const ly = r * cosT * 0.92;
      const lz = r * sinT * Math.sin(phi);
      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.3, 0.4, 0.22);
      return { x: rx, y: ry, z: rz, lum: p < 0.28 ? 0.96 : 0.58 + rand() * 0.36, size: p < 0.28 ? 1.05 : 0.68 + rand() * 0.44 };
    }
    case "tavily-branches": {
      const ray = Math.floor(rand() * 5);
      const a0 = (ray / 5) * Math.PI * 2;
      const t = Math.pow(rand(), 0.65);
      const branchSplit = t > 0.5 ? (rand() < 0.5 ? 0.26 : -0.26) * (t - 0.5) : 0;
      const ang = a0 + branchSplit;
      const dist = t * 0.72 * s;
      const lx = Math.cos(ang) * dist + (rand() - 0.5) * 0.04 * s;
      const lz = Math.sin(ang) * dist + (rand() - 0.5) * 0.04 * s;
      const ly = Math.sin(t * Math.PI + ray) * 0.18 * s;
      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.48, 0.22, -0.2);
      return { x: rx, y: ry, z: rz, lum: t < 0.2 ? 0.92 : 0.55 + rand() * 0.4, size: 0.64 + rand() * 0.48 };
    }
    case "github-tree": {
      const trunk = rand() < 0.46;
      const y = (rand() - 0.5) * 1.15 * s;
      let lx = (rand() - 0.5) * 0.05 * s;
      let lz = (rand() - 0.5) * 0.05 * s;
      if (!trunk) {
        const side = rand() < 0.5 ? -1 : 1;
        const arc = Math.sin(((y / (1.15 * s)) + 0.5) * Math.PI);
        lx = side * arc * 0.48 * s + (rand() - 0.5) * 0.04 * s;
        lz = side * arc * 0.22 * s;
      }
      const [rx, ry, rz] = rotate3D(lx, y, lz, 0.22, 0.48, 0.14);
      return { x: rx, y: ry, z: rz, lum: 0.62 + rand() * 0.36, size: 0.66 + rand() * 0.45 };
    }
    case "antigravity-triad": {
      const ring = Math.floor(rand() * 3);
      const a = rand() * Math.PI * 2;
      const r = (0.52 + (rand() - 0.5) * 0.05) * s;
      const tilt = (ring / 3) * Math.PI;
      const [rx, ry, rz] = rotate3D(Math.cos(a) * r, 0, Math.sin(a) * r, 0.62, tilt, 0.25);
      return { x: rx, y: ry, z: rz, lum: 0.64 + rand() * 0.34, size: 0.66 + rand() * 0.46 };
    }
    case "java-architecture": {
      // Multi-tiered orthogonal OOP class-inheritance stack joined by vertical structural columns
      const p = rand();
      let lx = 0, ly = 0, lz = 0, lum = 0.65, size = 0.72;
      if (p < 0.72) {
        const tier = Math.floor(rand() * 3) - 1;
        const w = (0.52 - tier * 0.08) * s;
        const h = (0.36 - tier * 0.04) * s;
        const edge = Math.floor(rand() * 4);
        const u = (rand() - 0.5) * 2;
        lx = edge < 2 ? u * w : (edge === 2 ? -w : w);
        lz = edge >= 2 ? u * h : (edge === 0 ? -h : h);
        ly = tier * 0.32 * s + (rand() - 0.5) * 0.02 * s;
        lum = rand() < 0.18 ? 0.96 : 0.62 + rand() * 0.28;
        size = rand() < 0.18 ? 1.02 : 0.66 + rand() * 0.38;
      } else {
        const col = Math.floor(rand() * 4);
        lx = (col % 2 === 0 ? -0.34 : 0.34) * s;
        lz = (col < 2 ? -0.22 : 0.22) * s;
        ly = (rand() - 0.5) * 0.68 * s;
        lum = 0.86;
        size = 0.78;
      }
      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.44, 0.52, -0.18);
      return { x: rx, y: ry, z: rz, lum, size };
    }
    case "codex-syntax-matrix": {
      // Interlocking code-completion syntax brackets & aligned token flow vectors
      const p = rand();
      let lx = 0, ly = 0, lz = 0, lum = 0.66, size = 0.72;
      if (p < 0.46) {
        // Twin facing code brackets "< >" framing core computation
        const side = rand() < 0.5 ? -1 : 1;
        const arm = rand() < 0.5 ? -1 : 1;
        const u = rand();
        lx = side * (0.28 + u * 0.32) * s;
        ly = arm * (1 - u) * 0.46 * s;
        lz = (rand() - 0.5) * 0.08 * s;
        lum = 0.88;
        size = 0.78 + rand() * 0.32;
      } else {
        // Horizontal token streaming tracks inside matrix planes
        const line = Math.floor(rand() * 4) - 1.5;
        lx = (rand() - 0.5) * 0.54 * s;
        ly = line * 0.16 * s;
        lz = (Math.floor(rand() * 3) - 1) * 0.14 * s;
        lum = 0.54 + rand() * 0.4;
        size = 0.6 + rand() * 0.44;
      }
      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.32, -0.42, 0.16);
      return { x: rx, y: ry, z: rz, lum, size };
    }
    case "claude-reasoning-web": {
      // Twin-lobed cognitive geodesic architecture with concentric reasoning chords
      const p = rand();
      const lobe = rand() < 0.5 ? -1 : 1;
      let lx = 0, ly = 0, lz = 0, lum = 0.64, size = 0.7;
      if (p < 0.66) {
        const ring = Math.floor(rand() * 3);
        const a = rand() * Math.PI * 2;
        const r = (0.34 + ring * 0.08) * s;
        const [bx, by, bz] = rotate3D(
          Math.cos(a) * r * 0.85,
          Math.sin(a) * r,
          (rand() - 0.5) * 0.06 * s,
          0.35 * lobe,
          0.55 * ring,
          0.2
        );
        lx = bx + lobe * 0.14 * s;
        ly = by;
        lz = bz;
        lum = 0.6 + rand() * 0.36;
      } else {
        // Central associative corpus bridge
        const u = rand() * 2 - 1;
        lx = u * 0.42 * s;
        ly = Math.sin(u * Math.PI) * 0.12 * s;
        lz = (rand() - 0.5) * 0.18 * s;
        lum = 0.92;
        size = 0.9;
      }
      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.34, 0.36, -0.14);
      return { x: rx, y: ry, z: rz, lum, size };
    }
    case "n8n-workflow-graph": {
      // Multi-node branching workflow graph: trigger -> router -> dual branch nodes -> output sink
      const p = rand();
      const nodes: [number, number, number][] = [
        [-0.56 * s, 0.04 * s, 0.08 * s],
        [-0.16 * s, 0.0 * s, -0.06 * s],
        [0.18 * s, 0.30 * s, 0.12 * s],
        [0.20 * s, -0.28 * s, -0.12 * s],
        [0.58 * s, 0.02 * s, 0.04 * s],
      ];
      let lx = 0, ly = 0, lz = 0, lum = 0.68, size = 0.72;
      if (p < 0.54) {
        const n = nodes[Math.floor(rand() * nodes.length)];
        const a = rand() * Math.PI * 2;
        const v = Math.acos(rand() * 2 - 1);
        const rad = Math.pow(rand(), 0.55) * 0.13 * s;
        lx = n[0] + rad * Math.sin(v) * Math.cos(a);
        ly = n[1] + rad * Math.cos(v);
        lz = n[2] + rad * Math.sin(v) * Math.sin(a);
        lum = 0.82 + rand() * 0.18;
        size = 0.78 + rand() * 0.34;
      } else {
        const edges: [number, number][] = [
          [0, 1],
          [1, 2],
          [1, 3],
          [2, 4],
          [3, 4],
        ];
        const e = edges[Math.floor(rand() * edges.length)];
        const na = nodes[e[0]];
        const nb = nodes[e[1]];
        const t = rand();
        const bend = Math.sin(t * Math.PI) * 0.08 * s;
        lx = na[0] + (nb[0] - na[0]) * t;
        ly = na[1] + (nb[1] - na[1]) * t + bend;
        lz = na[2] + (nb[2] - na[2]) * t;
        lum = 0.54 + rand() * 0.36;
        size = 0.58 + rand() * 0.32;
      }
      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.38, 0.28, -0.15);
      return { x: rx, y: ry, z: rz, lum, size };
    }
  }
}

export function buildTechUniverseData(
  items: readonly TechnologyItem[],
  categories: readonly TechCategoryMeta[],
  isMobile: boolean,
  seed = 1309
): TechUniverseGeometryData {
  const rand = createPrng(seed);
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const orbits: TechOrbitDescriptor[] = items.map((item, idx) => {
    const cat = categoryMap.get(item.categoryId);
    const baseRadius = cat ? cat.orbitRadius : 1.0 + item.orbitIndex * 0.42;
    return {
      techIndex: idx,
      techId: item.id,
      orbitIndex: item.orbitIndex,
      radius: isMobile ? baseRadius * 0.88 : baseRadius,
      speed: cat ? cat.orbitSpeed : 0.025,
      baseAzimuthRad: item.baseAzimuthRad,
      eccentricity: item.orbitEccentricity,
      tiltX: item.tiltX,
      tiltZ: item.tiltZ,
    };
  });

  const particleCount = isMobile ? 8400 : 16800;
  const particlePositions = new Float32Array(particleCount * 3);
  const particleMeta = new Float32Array(particleCount * 4);

  const cNucleus = Math.round(particleCount * 0.17);
  const cOrbitsAndDust = Math.round(particleCount * 0.20);
  const cTechPool = particleCount - cNucleus - cOrbitsAndDust;
  const perTechCount = Math.floor(cTechPool / items.length);

  const categoryRings = categories.filter((c) => c.id !== "all");
  const orbitTrackSlotBase = items.length + 1; // e.g. 22 for 21 items
  const orbitTrackCount = categoryRings.length; // 8 orbital categories
  const ambientDustSlot = orbitTrackSlotBase + orbitTrackCount; // e.g. 30

  let pCursor = 0;

  // 1. Central Volumetric Technology Nucleus (slot = 0)
  for (let i = 0; i < cNucleus; i++) {
    const tier = rand();
    let x = 0, y = 0, z = 0, lum = 0.72, size = 0.85;
    if (tier < 0.34) {
      // Dense coherent inner nucleus
      const u = rand() * Math.PI * 2;
      const v = Math.acos(rand() * 2 - 1);
      const r = Math.pow(rand(), 0.7) * 0.21;
      x = r * Math.sin(v) * Math.cos(u);
      y = r * Math.cos(v) * 0.88;
      z = r * Math.sin(v) * Math.sin(u);
      lum = 0.76 + rand() * 0.24;
      size = 0.72 + rand() * 0.65;
    } else if (tier < 0.78) {
      // Interwoven gyro-neural ribbons (prevents a generic glowing sphere)
      const ribbon = i % 6;
      const a = rand() * Math.PI * 2;
      const r = 0.26 + Math.sin(a * 3 + ribbon) * 0.055 + (rand() - 0.5) * 0.03;
      const tiltA = 0.38 + ribbon * 0.52;
      const tiltB = -0.3 + ribbon * 0.41;
      [x, y, z] = rotate3D(Math.cos(a) * r, (rand() - 0.5) * 0.035, Math.sin(a) * r, tiltA, ribbon * 0.3, tiltB);
      lum = 0.52 + rand() * 0.42;
      size = 0.58 + rand() * 0.5;
    } else {
      // Outer cognitive corona
      const u = rand() * Math.PI * 2;
      const v = Math.acos(rand() * 2 - 1);
      const r = 0.33 + rand() * 0.14;
      x = r * Math.sin(v) * Math.cos(u);
      y = r * Math.cos(v) * 0.9;
      z = r * Math.sin(v) * Math.sin(u);
      lum = 0.24 + rand() * 0.32;
      size = 0.46 + rand() * 0.4;
    }

    const p3 = pCursor * 3;
    particlePositions[p3] = x;
    particlePositions[p3 + 1] = y;
    particlePositions[p3 + 2] = z;

    const p4 = pCursor * 4;
    particleMeta[p4] = lum;
    particleMeta[p4 + 1] = size;
    particleMeta[p4 + 2] = 0; // slot 0 = central nucleus
    particleMeta[p4 + 3] = rand();
    pCursor++;
  }

  // 2. Orbital Trajectory Micro-Particles & Deep Space Specks
  for (let i = 0; i < cOrbitsAndDust; i++) {
    let x = 0, y = 0, z = 0, lum = 0.22, size = 0.5, slot = ambientDustSlot;
    if (rand() < 0.78 && categoryRings.length > 0) {
      const ringIdx = i % categoryRings.length;
      const sampleOrbit = orbits.find((o) => o.orbitIndex === ringIdx) ?? orbits[0];
      const u = rand() * Math.PI * 2;
      const rx = sampleOrbit.radius * (1 + sampleOrbit.eccentricity * 0.45);
      const rz = sampleOrbit.radius * (1 - sampleOrbit.eccentricity * 0.45);
      const jitter = (rand() - 0.5) * 0.016;
      [x, y, z] = rotate3D(
        Math.cos(u) * (rx + jitter),
        Math.sin(u * 2 + ringIdx * 0.7) * 0.045 + (rand() - 0.5) * 0.012,
        Math.sin(u) * (rz + jitter),
        sampleOrbit.tiltX,
        0,
        sampleOrbit.tiltZ
      );
      const dash = 0.48 + 0.52 * Math.sin(u * (16 + ringIdx * 4));
      lum = (0.16 + 0.28 * rand()) * dash;
      size = 0.4 + 0.34 * rand();
      slot = orbitTrackSlotBase + ringIdx;
    } else {
      x = (rand() - 0.5) * 7.8;
      y = (rand() - 0.5) * 3.4;
      z = (rand() - 0.5) * 7.0;
      lum = 0.09 + rand() * 0.19;
      size = 0.36 + rand() * 0.34;
      slot = ambientDustSlot;
    }

    const p3 = pCursor * 3;
    particlePositions[p3] = x;
    particlePositions[p3 + 1] = y;
    particlePositions[p3 + 2] = z;

    const p4 = pCursor * 4;
    particleMeta[p4] = lum;
    particleMeta[p4 + 1] = size;
    particleMeta[p4 + 2] = slot;
    particleMeta[p4 + 3] = rand();
    pCursor++;
  }

  // 3. Individual Technology Particle Bodies (slots 1..17) in Local Coordinates
  const localScale = isMobile ? 0.27 : 0.255;
  for (let t = 0; t < items.length; t++) {
    const item = items[t];
    const count =
      t === items.length - 1 ? particleCount - pCursor : perTechCount;
    for (let k = 0; k < count; k++) {
      const sample = sampleShapePoint(item.shapeKind, rand, localScale);
      const p3 = pCursor * 3;
      particlePositions[p3] = sample.x;
      particlePositions[p3 + 1] = sample.y;
      particlePositions[p3 + 2] = sample.z;

      const p4 = pCursor * 4;
      particleMeta[p4] = sample.lum;
      particleMeta[p4 + 1] = sample.size;
      particleMeta[p4 + 2] = t + 1; // 1..17
      particleMeta[p4 + 3] = rand();
      pCursor++;
    }
  }

  // 4. Batched Static Structural + Orbital Filaments (GL_LINES)
  const linePosArr: number[] = [];
  const lineMetaArr: number[] = [];

  const pushSegment = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    alpha: number,
    slot: number,
    phase: number,
    role: number
  ) => {
    linePosArr.push(x1, y1, z1, x2, y2, z2);
    lineMetaArr.push(alpha, slot, phase, role, alpha, slot, phase, role);
  };

  // Central nucleus delicate neural web (slot = 0)
  for (let i = 0; i < (isMobile ? 70 : 120); i++) {
    const a1 = rand() * Math.PI * 2;
    const a2 = a1 + 0.32 + rand() * 0.55;
    const r1 = 0.14 + rand() * 0.22;
    const r2 = 0.14 + rand() * 0.22;
    const [x1, y1, z1] = rotate3D(Math.cos(a1) * r1, (rand() - 0.5) * 0.16, Math.sin(a1) * r1, i * 0.4, 0.2, i * 0.25);
    const [x2, y2, z2] = rotate3D(Math.cos(a2) * r2, (rand() - 0.5) * 0.16, Math.sin(a2) * r2, i * 0.4, 0.2, i * 0.25);
    pushSegment(x1, y1, z1, x2, y2, z2, 0.24, 0, rand(), 0);
  }

  // Keplerian Orbital Trajectory Rings
  const ringSegments = isMobile ? 72 : 108;
  for (let rIdx = 0; rIdx < categoryRings.length; rIdx++) {
    const orb = orbits.find((o) => o.orbitIndex === rIdx);
    if (!orb) continue;
    const rx = orb.radius * (1 + orb.eccentricity * 0.45);
    const rz = orb.radius * (1 - orb.eccentricity * 0.45);
    for (let seg = 0; seg < ringSegments; seg++) {
      const u1 = (seg / ringSegments) * Math.PI * 2;
      const u2 = ((seg + 1) / ringSegments) * Math.PI * 2;
      const [x1, y1, z1] = rotate3D(
        Math.cos(u1) * rx,
        Math.sin(u1 * 2 + rIdx * 0.7) * 0.045,
        Math.sin(u1) * rz,
        orb.tiltX,
        0,
        orb.tiltZ
      );
      const [x2, y2, z2] = rotate3D(
        Math.cos(u2) * rx,
        Math.sin(u2 * 2 + rIdx * 0.7) * 0.045,
        Math.sin(u2) * rz,
        orb.tiltX,
        0,
        orb.tiltZ
      );
      pushSegment(x1, y1, z1, x2, y2, z2, 0.17, orbitTrackSlotBase + rIdx, seg / ringSegments, 1);
    }
  }

  // Per-technology delicate internal filament links (slots 1..items.length)
  const techSegCount = isMobile ? 14 : 22;
  for (let t = 0; t < items.length; t++) {
    const item = items[t];
    let prev = sampleShapePoint(item.shapeKind, rand, localScale);
    for (let sIdx = 0; sIdx < techSegCount; sIdx++) {
      const next = sampleShapePoint(item.shapeKind, rand, localScale);
      const dist = Math.hypot(next.x - prev.x, next.y - prev.y, next.z - prev.z);
      if (dist < localScale * 1.15) {
        pushSegment(prev.x, prev.y, prev.z, next.x, next.y, next.z, 0.34, t + 1, rand(), 2);
      }
      prev = next;
    }
  }

  return {
    particleCount,
    particlePositions,
    particleMeta,
    lineVertexCount: linePosArr.length / 3,
    linePositions: new Float32Array(linePosArr),
    lineMeta: new Float32Array(lineMetaArr),
    orbits,
    maxTechSlot: items.length,
    orbitTrackSlotBase,
    orbitTrackCount,
    ambientDustSlot,
  };
}
