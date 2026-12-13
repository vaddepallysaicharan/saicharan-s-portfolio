import type { JourneyFormationKind } from "../config/portfolioContent";
import { createPrng } from "./prng";

export interface JourneyFormationData {
  readonly kind: JourneyFormationKind;
  readonly particleCount: number;
  readonly positions: Float32Array; // vec3 * N
  readonly meta: Float32Array; // vec4(lum, sizeScale, roleFlag, seed) * N
  readonly lineVertexCount: number;
  readonly linePositions: Float32Array;
  readonly lineAlphas: Float32Array;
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
  roleFlag: number,
  seedVal: number
) {
  const p3 = idx * 3;
  positions[p3] = x;
  positions[p3 + 1] = y;
  positions[p3 + 2] = z;

  const p4 = idx * 4;
  meta[p4] = lum;
  meta[p4 + 1] = sizeScale;
  meta[p4 + 2] = roleFlag;
  meta[p4 + 3] = seedVal;
}

function samplePathwayRibbon(
  t: number,
  strandOffset: number,
  rand: () => number
): [number, number, number] {
  // Continuous gently ascending S-curve flowing across the black field
  const u = t * 2 - 1; // -1..1
  const x = u * 1.52;
  const y = -0.50 + Math.pow(t, 1.15) * 0.42 + Math.sin(u * Math.PI * 1.25) * 0.14;
  const z = Math.sin(u * Math.PI) * 0.42 + strandOffset * 0.16;
  return [
    x + (rand() - 0.5) * 0.025,
    y + (rand() - 0.5) * 0.022,
    z + (rand() - 0.5) * 0.025,
  ];
}

function writePathwayBaseAndLines(
  count: number,
  lineSegs: number,
  focusNormalized: number,
  positions: Float32Array,
  meta: Float32Array,
  linePositions: Float32Array,
  lineAlphas: Float32Array,
  rand: () => number
): { pathCount: number; lineCursor: number } {
  const pathCount = Math.round(count * 0.27);
  for (let i = 0; i < pathCount; i++) {
    const t = i / Math.max(1, pathCount - 1);
    const strand = ((i % 3) - 1) * 0.65;
    const [x, y, z] = samplePathwayRibbon(t, strand, rand);
    // Brighter near the active milestone progress along the continuous path
    const proximity = Math.exp(-Math.pow((t - focusNormalized) * 4.2, 2));
    const lum = 0.22 + 0.48 * proximity + rand() * 0.18;
    const size = 0.48 + 0.44 * proximity;
    writeParticle(positions, meta, i, x, y, z, lum, size, 1.0, rand());
  }

  let lineCursor = 0;
  const pathwaySegs = Math.floor(lineSegs * 0.3);
  const ribbons = 2;
  const perRibbon = Math.floor(pathwaySegs / ribbons);
  for (let r = 0; r < ribbons; r++) {
    const offset = r === 0 ? -0.55 : 0.55;
    for (let s = 0; s < perRibbon; s++) {
      if (lineCursor >= lineSegs) break;
      const t0 = s / perRibbon;
      const t1 = (s + 1) / perRibbon;
      const u0 = t0 * 2 - 1;
      const u1 = t1 * 2 - 1;
      const x0 = u0 * 1.52;
      const x1 = u1 * 1.52;
      const y0 = -0.50 + Math.pow(t0, 1.15) * 0.42 + Math.sin(u0 * Math.PI * 1.25) * 0.14;
      const y1 = -0.50 + Math.pow(t1, 1.15) * 0.42 + Math.sin(u1 * Math.PI * 1.25) * 0.14;
      const z0 = Math.sin(u0 * Math.PI) * 0.42 + offset * 0.16;
      const z1 = Math.sin(u1 * Math.PI) * 0.42 + offset * 0.16;

      const b = lineCursor * 6;
      linePositions[b] = x0; linePositions[b + 1] = y0; linePositions[b + 2] = z0;
      linePositions[b + 3] = x1; linePositions[b + 4] = y1; linePositions[b + 5] = z1;
      const prox = Math.exp(-Math.pow((t0 - focusNormalized) * 3.8, 2));
      const a = 0.12 + 0.28 * prox;
      lineAlphas[lineCursor * 2] = a;
      lineAlphas[lineCursor * 2 + 1] = a;
      lineCursor++;
    }
  }

  return { pathCount, lineCursor };
}

function buildEducation(
  count: number,
  lineSegs: number,
  rand: () => number
): Omit<JourneyFormationData, "kind" | "particleCount" | "lineVertexCount"> {
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);
  const linePositions = new Float32Array(lineSegs * 2 * 3);
  const lineAlphas = new Float32Array(lineSegs * 2);

  const { pathCount, lineCursor: lcStart } = writePathwayBaseAndLines(
    count, lineSegs, 0.08, positions, meta, linePositions, lineAlphas, rand
  );

  for (let i = pathCount; i < count; i++) {
    const roll = rand();
    let x = 0, y = 0, z = 0, lum = 0.68, size = 0.78;
    if (roll < 0.44) {
      // Three layered elliptical knowledge terraces rising gently
      const tier = i % 3;
      const a = rand() * Math.PI * 2;
      const rx = 0.78 - tier * 0.16 + (rand() - 0.5) * 0.03;
      const rz = 0.56 - tier * 0.11 + (rand() - 0.5) * 0.03;
      x = Math.cos(a) * rx;
      z = Math.sin(a) * rz;
      y = -0.26 + tier * 0.18 + (rand() - 0.5) * 0.018;
      lum = 0.62 + tier * 0.12;
      size = 0.74 + rand() * 0.36;
    } else if (roll < 0.84) {
      // Intersecting monumental knowledge arches bridging tiers
      const arch = i % 4;
      const t = rand();
      const ang = (arch / 4) * Math.PI;
      const rSpan = Math.cos(t * Math.PI) * 0.66;
      const archY = -0.24 + Math.sin(t * Math.PI) * 0.78;
      x = Math.cos(ang) * rSpan + (rand() - 0.5) * 0.025;
      z = Math.sin(ang) * rSpan + (rand() - 0.5) * 0.025;
      y = archY + (rand() - 0.5) * 0.02;
      lum = 0.68 + Math.sin(t * Math.PI) * 0.3;
      size = 0.78 + rand() * 0.38;
    } else {
      // Central structured scholarly nucleus
      const phi = rand() * Math.PI * 2;
      const r = Math.pow(rand(), 0.65) * 0.22;
      x = Math.cos(phi) * r;
      z = Math.sin(phi) * r;
      y = 0.18 + (rand() - 0.5) * 0.24;
      lum = 0.84 + rand() * 0.16;
      size = 0.88;
    }
    writeParticle(positions, meta, i, x, y, z, lum, size, 0.0, rand());
  }

  let lCursor = lcStart;
  while (lCursor < lineSegs) {
    const arch = lCursor % 4;
    const s = Math.floor(lCursor / 4) % 24;
    const t0 = s / 24;
    const t1 = (s + 1) / 24;
    const ang = (arch / 4) * Math.PI;
    const r0 = Math.cos(t0 * Math.PI) * 0.66;
    const r1 = Math.cos(t1 * Math.PI) * 0.66;
    const b = lCursor * 6;
    linePositions[b] = Math.cos(ang) * r0;
    linePositions[b + 1] = -0.24 + Math.sin(t0 * Math.PI) * 0.78;
    linePositions[b + 2] = Math.sin(ang) * r0;
    linePositions[b + 3] = Math.cos(ang) * r1;
    linePositions[b + 4] = -0.24 + Math.sin(t1 * Math.PI) * 0.78;
    linePositions[b + 5] = Math.sin(ang) * r1;
    lineAlphas[lCursor * 2] = 0.26;
    lineAlphas[lCursor * 2 + 1] = 0.26;
    lCursor++;
  }

  return { positions, meta, linePositions, lineAlphas };
}

function buildPracticalProjects(
  count: number,
  lineSegs: number,
  rand: () => number
): Omit<JourneyFormationData, "kind" | "particleCount" | "lineVertexCount"> {
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);
  const linePositions = new Float32Array(lineSegs * 2 * 3);
  const lineAlphas = new Float32Array(lineSegs * 2);

  const { pathCount, lineCursor: lcStart } = writePathwayBaseAndLines(
    count, lineSegs, 0.24, positions, meta, linePositions, lineAlphas, rand
  );

  // 5 Evolving prototype assemblies rising symmetrically along an ascending arc
  const nodes = [
    [-0.78, -0.08, 0.16, 0.20],
    [-0.36, 0.22, -0.18, 0.23],
    [0.08, 0.40, 0.14, 0.26],
    [0.48, 0.14, -0.15, 0.22],
    [0.86, 0.34, 0.12, 0.21],
  ];

  for (let i = pathCount; i < count; i++) {
    const roll = rand();
    let x = 0, y = 0, z = 0, lum = 0.68, size = 0.78;
    if (roll < 0.74) {
      const nIdx = i % nodes.length;
      const [nx, ny, nz, rad] = nodes[nIdx];
      // Precision dual-ring + axial prism per prototype
      const kind = rand();
      if (kind < 0.52) {
        const a = rand() * Math.PI * 2;
        const ring = i % 2;
        const [rx, ry, rz] = rotate3D(Math.cos(a) * rad, 0, Math.sin(a) * rad, ring * 0.9, nIdx * 0.5, 0.32);
        x = nx + rx; y = ny + ry; z = nz + rz;
        lum = 0.74 + rand() * 0.22;
        size = 0.78;
      } else {
        const phi = rand() * Math.PI * 2;
        const rr = Math.pow(rand(), 0.7) * rad * 0.52;
        x = nx + Math.cos(phi) * rr;
        y = ny + (rand() - 0.5) * rad * 0.95;
        z = nz + Math.sin(phi) * rr;
        lum = 0.56 + rand() * 0.34;
        size = 0.68;
      }
    } else {
      // Interconnecting build pipelines bridging prototype nodes
      const a = nodes[i % 4];
      const b = nodes[(i % 4) + 1];
      const t = rand();
      x = a[0] + (b[0] - a[0]) * t + (rand() - 0.5) * 0.02;
      y = a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * 0.16;
      z = a[2] + (b[2] - a[2]) * t + (rand() - 0.5) * 0.02;
      lum = 0.48 + Math.sin(t * Math.PI) * 0.42;
      size = 0.64;
    }
    writeParticle(positions, meta, i, x, y, z, lum, size, 0.0, rand());
  }

  let lCursor = lcStart;
  while (lCursor < lineSegs) {
    const seg = lCursor % 4;
    const s = Math.floor(lCursor / 4) % 20;
    const t0 = s / 20;
    const t1 = (s + 1) / 20;
    const a = nodes[seg];
    const b = nodes[seg + 1];
    const idx = lCursor * 6;
    linePositions[idx] = a[0] + (b[0] - a[0]) * t0;
    linePositions[idx + 1] = a[1] + (b[1] - a[1]) * t0 + Math.sin(t0 * Math.PI) * 0.16;
    linePositions[idx + 2] = a[2] + (b[2] - a[2]) * t0;
    linePositions[idx + 3] = a[0] + (b[0] - a[0]) * t1;
    linePositions[idx + 4] = a[1] + (b[1] - a[1]) * t1 + Math.sin(t1 * Math.PI) * 0.16;
    linePositions[idx + 5] = a[2] + (b[2] - a[2]) * t1;
    lineAlphas[lCursor * 2] = 0.30;
    lineAlphas[lCursor * 2 + 1] = 0.30;
    lCursor++;
  }

  return { positions, meta, linePositions, lineAlphas };
}

function buildAchievement(
  count: number,
  lineSegs: number,
  rand: () => number
): Omit<JourneyFormationData, "kind" | "particleCount" | "lineVertexCount"> {
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);
  const linePositions = new Float32Array(lineSegs * 2 * 3);
  const lineAlphas = new Float32Array(lineSegs * 2);

  const { pathCount, lineCursor: lcStart } = writePathwayBaseAndLines(
    count, lineSegs, 0.42, positions, meta, linePositions, lineAlphas, rand
  );

  for (let i = pathCount; i < count; i++) {
    const roll = rand();
    let x = 0, y = 0, z = 0, lum = 0.72, size = 0.8;

    if (roll < 0.24) {
      // Stepped circular honor plinth
      const tier = i % 3;
      const a = rand() * Math.PI * 2;
      const r = 0.44 - tier * 0.09 + (rand() - 0.5) * 0.025;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      y = -0.34 + tier * 0.08 + (rand() - 0.5) * 0.015;
      lum = 0.65 + tier * 0.1;
      size = 0.74;
    } else if (roll < 0.66) {
      // Ascending fluted chalice / parabolic wing curves sweeping skyward
      const rib = i % 10;
      const a = (rib / 10) * Math.PI * 2;
      const h = rand(); // 0..1
      const flare = 0.09 + Math.pow(h, 1.55) * 0.38;
      x = Math.cos(a) * flare + (rand() - 0.5) * 0.02;
      z = Math.sin(a) * flare + (rand() - 0.5) * 0.02;
      y = -0.14 + h * 0.68;
      lum = 0.72 + h * 0.26;
      size = 0.78 + h * 0.32;
    } else if (roll < 0.84) {
      // Sweeping laurel halo rings framing the apex
      const side = rand() < 0.5 ? -1 : 1;
      const u = rand() * Math.PI * 0.85 - Math.PI * 0.42;
      const r = 0.52 + (rand() - 0.5) * 0.03;
      x = side * (0.14 + Math.cos(u) * r * 0.58);
      y = 0.22 + Math.sin(u) * r * 0.68;
      z = (rand() - 0.5) * 0.06;
      lum = 0.76 + rand() * 0.22;
      size = 0.74;
    } else {
      // Faceted octahedron / diamond apex floating cleanly above
      const face = i % 8;
      const sx = face & 1 ? 1 : -1;
      const sy = face & 2 ? 1 : -1;
      const sz = face & 4 ? 1 : -1;
      const u = rand();
      const v = rand() * (1 - u);
      const w = 1 - u - v;
      x = sx * u * 0.16;
      y = 0.68 + sy * v * 0.22;
      z = sz * w * 0.16;
      lum = 0.92 + rand() * 0.08;
      size = 0.98;
    }
    writeParticle(positions, meta, i, x, y, z, lum, size, 0.0, rand());
  }

  let lCursor = lcStart;
  while (lCursor < lineSegs) {
    const rib = lCursor % 10;
    const s = Math.floor(lCursor / 10) % 18;
    const h0 = s / 18;
    const h1 = (s + 1) / 18;
    const a = (rib / 10) * Math.PI * 2;
    const r0 = 0.09 + Math.pow(h0, 1.55) * 0.38;
    const r1 = 0.09 + Math.pow(h1, 1.55) * 0.38;
    const idx = lCursor * 6;
    linePositions[idx] = Math.cos(a) * r0;
    linePositions[idx + 1] = -0.14 + h0 * 0.68;
    linePositions[idx + 2] = Math.sin(a) * r0;
    linePositions[idx + 3] = Math.cos(a) * r1;
    linePositions[idx + 4] = -0.14 + h1 * 0.68;
    linePositions[idx + 5] = Math.sin(a) * r1;
    lineAlphas[lCursor * 2] = 0.32;
    lineAlphas[lCursor * 2 + 1] = 0.32;
    lCursor++;
  }

  return { positions, meta, linePositions, lineAlphas };
}

function buildHackathons(
  count: number,
  lineSegs: number,
  rand: () => number
): Omit<JourneyFormationData, "kind" | "particleCount" | "lineVertexCount"> {
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);
  const linePositions = new Float32Array(lineSegs * 2 * 3);
  const lineAlphas = new Float32Array(lineSegs * 2);

  const { pathCount, lineCursor: lcStart } = writePathwayBaseAndLines(
    count, lineSegs, 0.56, positions, meta, linePositions, lineAlphas, rand
  );

  // 4 Distinct collaborative team clusters exchanging radiant ideas around center
  const clusters = [
    [-0.58, 0.16, 0.34],
    [0.56, 0.24, 0.30],
    [-0.36, 0.38, -0.44],
    [0.44, 0.06, -0.42],
  ];

  for (let i = pathCount; i < count; i++) {
    const roll = rand();
    let x = 0, y = 0, z = 0, lum = 0.68, size = 0.78;
    if (roll < 0.62) {
      const cIdx = i % clusters.length;
      const [cx, cy, cz] = clusters[cIdx];
      const u = rand() * Math.PI * 2;
      const cosT = rand() * 2 - 1;
      const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
      const r = Math.pow(rand(), 0.6) * 0.27;
      x = cx + r * sinT * Math.cos(u);
      y = cy + r * cosT;
      z = cz + r * sinT * Math.sin(u);
      lum = r < 0.11 ? 0.92 : 0.56 + rand() * 0.32;
      size = r < 0.11 ? 0.92 : 0.68;
    } else if (roll < 0.88) {
      // Signal arcs exchanging energy between clusters
      const a = clusters[i % clusters.length];
      const b = clusters[(i + 1) % clusters.length];
      const t = rand();
      const arch = Math.sin(t * Math.PI) * 0.26;
      x = a[0] + (b[0] - a[0]) * t + (rand() - 0.5) * 0.02;
      y = a[1] + (b[1] - a[1]) * t + arch;
      z = a[2] + (b[2] - a[2]) * t + (rand() - 0.5) * 0.02;
      lum = 0.54 + Math.sin(t * Math.PI) * 0.42;
      size = 0.66;
    } else {
      // Shared ideation core at (0, 0.22, 0)
      const phi = rand() * Math.PI * 2;
      const r = Math.pow(rand(), 0.75) * 0.18;
      x = Math.cos(phi) * r;
      y = 0.22 + (rand() - 0.5) * 0.18;
      z = Math.sin(phi) * r;
      lum = 0.88;
      size = 0.9;
    }
    writeParticle(positions, meta, i, x, y, z, lum, size, 0.0, rand());
  }

  let lCursor = lcStart;
  while (lCursor < lineSegs) {
    const pair = lCursor % 6;
    const pairs = [
      [0, 1], [1, 3], [3, 2], [2, 0], [0, 3], [1, 2],
    ];
    const [ia, ib] = pairs[pair];
    const s = Math.floor(lCursor / 6) % 16;
    const t0 = s / 16;
    const t1 = (s + 1) / 16;
    const a = clusters[ia];
    const b = clusters[ib];
    const idx = lCursor * 6;
    linePositions[idx] = a[0] + (b[0] - a[0]) * t0;
    linePositions[idx + 1] = a[1] + (b[1] - a[1]) * t0 + Math.sin(t0 * Math.PI) * 0.26;
    linePositions[idx + 2] = a[2] + (b[2] - a[2]) * t0;
    linePositions[idx + 3] = a[0] + (b[0] - a[0]) * t1;
    linePositions[idx + 4] = a[1] + (b[1] - a[1]) * t1 + Math.sin(t1 * Math.PI) * 0.26;
    linePositions[idx + 5] = a[2] + (b[2] - a[2]) * t1;
    lineAlphas[lCursor * 2] = 0.28;
    lineAlphas[lCursor * 2 + 1] = 0.28;
    lCursor++;
  }

  return { positions, meta, linePositions, lineAlphas };
}

function buildCertification(
  count: number,
  lineSegs: number,
  rand: () => number
): Omit<JourneyFormationData, "kind" | "particleCount" | "lineVertexCount"> {
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);
  const linePositions = new Float32Array(lineSegs * 2 * 3);
  const lineAlphas = new Float32Array(lineSegs * 2);

  const { pathCount, lineCursor: lcStart } = writePathwayBaseAndLines(
    count, lineSegs, 0.7, positions, meta, linePositions, lineAlphas, rand
  );

  for (let i = pathCount; i < count; i++) {
    const roll = rand();
    let lx = 0, ly = 0, lz = 0, lum = 0.72, size = 0.78;
    if (roll < 0.44) {
      // Crisp double-bordered document perimeter frame (outer & inner geometric foil planes)
      const layer = rand() < 0.72 ? 0.04 : -0.10;
      const side = Math.floor(rand() * 4);
      const t = rand() * 2 - 1;
      const hw = 0.72;
      const hh = 0.48;
      if (side === 0) { lx = t * hw; ly = hh; }
      else if (side === 1) { lx = t * hw; ly = -hh; }
      else if (side === 2) { lx = -hw; ly = t * hh; }
      else { lx = hw; ly = t * hh; }
      lz = layer + (rand() - 0.5) * 0.015;
      lum = layer > 0 ? 0.88 : 0.44;
      size = layer > 0 ? 0.84 : 0.58;
    } else if (roll < 0.78) {
      // Abstract precision ruled coursework stripes (clean visual rhythm, zero fake text)
      const row = i % 6;
      const rowY = 0.24 - row * 0.095;
      const rowW = row === 0 ? 0.42 : row === 5 ? 0.28 : 0.48;
      lx = -0.52 + rand() * (rowW * 1.45);
      ly = rowY + (rand() - 0.5) * 0.012;
      lz = 0.05 + (rand() - 0.5) * 0.01;
      lum = 0.55 + (row === 0 ? 0.34 : rand() * 0.22);
      size = 0.68;
    } else {
      // Geometric Verification Rosette Seal in lower-right quadrant
      const a = rand() * Math.PI * 2;
      const ring = rand() < 0.6 ? 0.16 : 0.11 + Math.sin(a * 8) * 0.02;
      lx = 0.40 + Math.cos(a) * ring;
      ly = -0.18 + Math.sin(a) * ring;
      lz = 0.09 + (rand() - 0.5) * 0.02;
      lum = 0.92;
      size = 0.88;
    }
    const [x, y, z] = rotate3D(lx, ly, lz, 0.22, -0.34, 0.06);
    writeParticle(positions, meta, i, x, y + 0.14, z, lum, size, 0.0, rand());
  }

  let lCursor = lcStart;
  const corners = [
    [-0.72, 0.48], [0.72, 0.48], [0.72, -0.48], [-0.72, -0.48],
  ];
  for (let c = 0; c < 4 && lCursor < lineSegs; c++) {
    const a = corners[c];
    const b = corners[(c + 1) % 4];
    const [x1, y1, z1] = rotate3D(a[0], a[1], 0.04, 0.22, -0.34, 0.06);
    const [x2, y2, z2] = rotate3D(b[0], b[1], 0.04, 0.22, -0.34, 0.06);
    const idx = lCursor * 6;
    linePositions[idx] = x1; linePositions[idx + 1] = y1 + 0.14; linePositions[idx + 2] = z1;
    linePositions[idx + 3] = x2; linePositions[idx + 4] = y2 + 0.14; linePositions[idx + 5] = z2;
    lineAlphas[lCursor * 2] = 0.38; lineAlphas[lCursor * 2 + 1] = 0.38;
    lCursor++;
  }
  while (lCursor < lineSegs) {
    const row = lCursor % 6;
    const rowY = 0.24 - row * 0.095;
    const [x1, y1, z1] = rotate3D(-0.52, rowY, 0.05, 0.22, -0.34, 0.06);
    const [x2, y2, z2] = rotate3D(0.16, rowY, 0.05, 0.22, -0.34, 0.06);
    const idx = lCursor * 6;
    linePositions[idx] = x1; linePositions[idx + 1] = y1 + 0.14; linePositions[idx + 2] = z1;
    linePositions[idx + 3] = x2; linePositions[idx + 4] = y2 + 0.14; linePositions[idx + 5] = z2;
    lineAlphas[lCursor * 2] = 0.22; lineAlphas[lCursor * 2 + 1] = 0.22;
    lCursor++;
  }

  return { positions, meta, linePositions, lineAlphas };
}

function buildContinuousLearning(
  count: number,
  lineSegs: number,
  rand: () => number
): Omit<JourneyFormationData, "kind" | "particleCount" | "lineVertexCount"> {
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);
  const linePositions = new Float32Array(lineSegs * 2 * 3);
  const lineAlphas = new Float32Array(lineSegs * 2);

  const { pathCount, lineCursor: lcStart } = writePathwayBaseAndLines(
    count, lineSegs, 0.82, positions, meta, linePositions, lineAlphas, rand
  );

  for (let i = pathCount; i < count; i++) {
    const strand = i % 3;
    const t = rand(); // 0 -> 1 expanding upward
    const theta = t * Math.PI * 5.2 + (strand * Math.PI * 2) / 3;
    const r = 0.12 + Math.pow(t, 0.82) * 0.88 + (rand() - 0.5) * 0.035;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    const y = -0.38 + t * 0.94 + (rand() - 0.5) * 0.025;
    const lum = 0.44 + t * 0.52;
    const size = 0.58 + t * 0.5;
    writeParticle(positions, meta, i, x, y, z, lum, size, 0.0, rand());
  }

  let lCursor = lcStart;
  while (lCursor < lineSegs) {
    const strand = lCursor % 3;
    const s = Math.floor(lCursor / 3) % 48;
    const t0 = s / 48;
    const t1 = (s + 1) / 48;
    const th0 = t0 * Math.PI * 5.2 + (strand * Math.PI * 2) / 3;
    const th1 = t1 * Math.PI * 5.2 + (strand * Math.PI * 2) / 3;
    const r0 = 0.12 + Math.pow(t0, 0.82) * 0.88;
    const r1 = 0.12 + Math.pow(t1, 0.82) * 0.88;
    const idx = lCursor * 6;
    linePositions[idx] = Math.cos(th0) * r0;
    linePositions[idx + 1] = -0.38 + t0 * 0.94;
    linePositions[idx + 2] = Math.sin(th0) * r0;
    linePositions[idx + 3] = Math.cos(th1) * r1;
    linePositions[idx + 4] = -0.38 + t1 * 0.94;
    linePositions[idx + 5] = Math.sin(th1) * r1;
    lineAlphas[lCursor * 2] = 0.24 + t0 * 0.22;
    lineAlphas[lCursor * 2 + 1] = 0.24 + t1 * 0.22;
    lCursor++;
  }

  return { positions, meta, linePositions, lineAlphas };
}

function buildFutureDirection(
  count: number,
  lineSegs: number,
  rand: () => number
): Omit<JourneyFormationData, "kind" | "particleCount" | "lineVertexCount"> {
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);
  const linePositions = new Float32Array(lineSegs * 2 * 3);
  const lineAlphas = new Float32Array(lineSegs * 2);

  const { pathCount, lineCursor: lcStart } = writePathwayBaseAndLines(
    count, lineSegs, 0.96, positions, meta, linePositions, lineAlphas, rand
  );

  for (let i = pathCount; i < count; i++) {
    const roll = rand();
    let x = 0, y = 0, z = 0, lum = 0.6, size = 0.72;
    if (roll < 0.72) {
      // Open fanning horizon trajectory rays opening outward toward the right/upper horizon
      const stream = i % 7;
      const t = Math.pow(rand(), 0.85);
      const spreadY = ((stream - 3) / 3) * 0.62 * t;
      const spreadZ = Math.sin(stream * 1.4 + t * 2.0) * 0.56 * t;
      x = -0.75 + t * 2.35 + (rand() - 0.5) * 0.035;
      y = -0.14 + t * 0.52 + spreadY + (rand() - 0.5) * 0.025;
      z = spreadZ + (rand() - 0.5) * 0.03;
      lum = (0.36 + 0.56 * t) * (1 - Math.max(0, t - 0.82) * 1.6);
      size = 0.55 + t * 0.45;
    } else {
      // Guiding forward star vector at (1.12, 0.36, 0.05) + open horizon dust
      if (rand() < 0.26) {
        const a = rand() * Math.PI * 2;
        const rr = Math.pow(rand(), 0.7) * 0.14;
        x = 1.08 + Math.cos(a) * rr;
        y = 0.34 + (rand() - 0.5) * 0.12;
        z = Math.sin(a) * rr;
        lum = 0.95;
        size = 1.05;
      } else {
        x = -0.5 + rand() * 2.1;
        y = -0.3 + rand() * 1.05;
        z = (rand() - 0.5) * 1.4;
        lum = 0.16 + rand() * 0.28;
        size = 0.45 + rand() * 0.35;
      }
    }
    writeParticle(positions, meta, i, x, y, z, lum, size, 0.0, rand());
  }

  let lCursor = lcStart;
  while (lCursor < lineSegs) {
    const stream = lCursor % 7;
    const s = Math.floor(lCursor / 7) % 18;
    const t0 = s / 18;
    const t1 = (s + 1) / 18;
    const idx = lCursor * 6;
    linePositions[idx] = -0.75 + t0 * 2.25;
    linePositions[idx + 1] = -0.14 + t0 * 0.52 + ((stream - 3) / 3) * 0.62 * t0;
    linePositions[idx + 2] = Math.sin(stream * 1.4 + t0 * 2.0) * 0.56 * t0;
    linePositions[idx + 3] = -0.75 + t1 * 2.25;
    linePositions[idx + 4] = -0.14 + t1 * 0.52 + ((stream - 3) / 3) * 0.62 * t1;
    linePositions[idx + 5] = Math.sin(stream * 1.4 + t1 * 2.0) * 0.56 * t1;
    const fade = 0.30 * (1 - t0 * 0.55);
    lineAlphas[lCursor * 2] = fade;
    lineAlphas[lCursor * 2 + 1] = fade;
    lCursor++;
  }

  return { positions, meta, linePositions, lineAlphas };
}

export function buildAllJourneyFormations(
  isMobile: boolean
): Record<JourneyFormationKind, JourneyFormationData> {
  const particleCount = isMobile ? 8200 : 15500;
  const lineSegs = isMobile ? 260 : 460;

  const builders: Record<
    JourneyFormationKind,
    (
      c: number,
      ls: number,
      r: () => number
    ) => Omit<JourneyFormationData, "kind" | "particleCount" | "lineVertexCount">
  > = {
    "journey-education": buildEducation,
    "journey-projects": buildPracticalProjects,
    "journey-achievement": buildAchievement,
    "journey-hackathons": buildHackathons,
    "journey-certification": buildCertification,
    "journey-learning": buildContinuousLearning,
    "journey-future": buildFutureDirection,
  };

  const seeds: Record<JourneyFormationKind, number> = {
    "journey-education": 1501,
    "journey-projects": 1502,
    "journey-achievement": 1503,
    "journey-hackathons": 1504,
    "journey-certification": 1505,
    "journey-learning": 1506,
    "journey-future": 1507,
  };

  const out = {} as Record<JourneyFormationKind, JourneyFormationData>;
  for (const kind of Object.keys(builders) as JourneyFormationKind[]) {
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

export function snapshotJourneyMorphState(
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

    const delay = seed * 0.2;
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

    const arc = Math.sin(eased * Math.PI);
    const swirlSign = seed < 0.5 ? 1 : -1;
    const swirlAmp = (0.14 + 0.12 * seed) * arc * swirlSign;
    const radialLift = (seed - 0.5) * 0.24 * arc;

    outPos[p3] = ax + dx * eased - dz * swirlAmp;
    outPos[p3 + 1] = ay + dy * eased + radialLift;
    outPos[p3 + 2] = az + dz * eased + dx * swirlAmp;

    outMeta[p4] = fromMeta[p4] + (toMeta[p4] - fromMeta[p4]) * eased;
    outMeta[p4 + 1] = fromMeta[p4 + 1] + (toMeta[p4 + 1] - fromMeta[p4 + 1]) * eased;
    outMeta[p4 + 2] = fromMeta[p4 + 2] + (toMeta[p4 + 2] - fromMeta[p4 + 2]) * eased;
    outMeta[p4 + 3] = fromMeta[p4 + 3] + (toMeta[p4 + 3] - fromMeta[p4 + 3]) * eased;
  }
}
