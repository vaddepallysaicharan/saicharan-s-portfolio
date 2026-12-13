import type { ParticleFormation } from "./formationTypes";
import { createPrng } from "./prng";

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

/**
 * Generates Scene 3 (Exploration) deterministic 3D Technology Solar System in
 * un-inclined equatorial solar coordinates (tilted & orbited smoothly in shader):
 * - clusterId 0.00: Elliptical orbital pathways, directional telemetry wakes & deep space depth dust
 * - clusterId 0.25: Central technological nucleus ("Sun" / multi-ringed compute core)
 * - clusterId 0.40: Orbit 1 — Silicon & Systems Chip Satellite (r = 0.68)
 * - clusterId 0.56: Orbit 2 — Artificial Intelligence Neural Tensor Cluster (r = 1.00)
 * - clusterId 0.72: Orbit 3 — Modular Software Stack & Node Ring (r = 1.36)
 * - clusterId 0.86: Orbit 4 — Signal & Data Harmonic Ring Array (r = 1.72)
 * - clusterId 1.00: Orbit 5 — Product & Frontier Geodesic Innovation Core (r = 2.06)
 */
export function buildExplorationFormation(
  targetCount: number,
  seed = 7309
): ParticleFormation {
  const rand = createPrng(seed);
  const rawPos = new Float32Array(targetCount * 3);
  const rawMeta = new Float32Array(targetCount * 4);

  const cOrbitsAndDust = Math.round(targetCount * 0.24);
  const cSun = Math.round(targetCount * 0.17);
  const cOrbit1 = Math.round(targetCount * 0.12);
  const cOrbit2 = Math.round(targetCount * 0.13);
  const cOrbit3 = Math.round(targetCount * 0.12);
  const cOrbit4 = Math.round(targetCount * 0.11);
  const cOrbit5 = targetCount - cOrbitsAndDust - cSun - cOrbit1 - cOrbit2 - cOrbit3 - cOrbit4;

  const orbits = [
    { id: 0.40, r: 0.66, ecc: 0.06, tiltX: 0.07, tiltZ: -0.05, az: 2.35 },
    { id: 0.56, r: 0.96, ecc: 0.09, tiltX: -0.09, tiltZ: 0.06, az: 0.52 },
    { id: 0.72, r: 1.28, ecc: 0.10, tiltX: 0.11, tiltZ: 0.04, az: 3.92 },
    { id: 0.86, r: 1.60, ecc: 0.11, tiltX: -0.08, tiltZ: -0.09, az: 5.42 },
    { id: 1.00, r: 1.90, ecc: 0.08, tiltX: 0.09, tiltZ: 0.08, az: 0.96 },
  ] as const;

  let cursor = 0;

  // 0. Refined Keplerian Orbital Tracks & Deep Architectural Depth Specks
  for (let i = 0; i < cOrbitsAndDust; i++) {
    let x = 0;
    let y = 0;
    let z = 0;
    let lum = 0.22;
    let sizeScale = 0.5;
    let layerDepth = 0.5;

    if (rand() < 0.78) {
      const orbIdx = Math.floor(rand() * orbits.length);
      const orb = orbits[orbIdx];
      // Concentrate track density gently around orbital trajectory + subtle trailing wake
      const u = rand() * Math.PI * 2;
      const rx = orb.r * (1.0 + orb.ecc * 0.5);
      const rz = orb.r * (1.0 - orb.ecc * 0.5);
      const bandJitter = (rand() - 0.5) * 0.012;
      const lx = Math.cos(u) * (rx + bandJitter);
      const lz = Math.sin(u) * (rz + bandJitter);
      const ly = (rand() - 0.5) * 0.008;

      [x, y, z] = rotate3D(lx, ly, lz, orb.tiltX, 0, orb.tiltZ);

      // Subtle brightness gradient: bright dotted wakes behind the body's azimuth, whisper quiet elsewhere
      const deltaAz = Math.atan2(Math.sin(u - orb.az), Math.cos(u - orb.az));
      const wake = Math.exp(-Math.pow((deltaAz + 0.55) * 1.4, 2));
      const dash = 0.55 + 0.45 * Math.sin(u * (18 + orbIdx * 6));
      lum = (0.14 + 0.36 * wake) * (0.45 + 0.55 * dash) * (0.75 + 0.25 * rand());
      sizeScale = 0.42 + 0.36 * wake;
      layerDepth = (orbIdx + 1) / orbits.length;
    } else {
      // Sparse deep space micro-particles preserving crisp black negative space
      x = (rand() - 0.5) * 5.2;
      y = (rand() - 0.5) * 2.2;
      z = (rand() - 0.5) * 4.4;
      const radial = Math.hypot(x, z);
      const fadeCenter = radial < 0.5 ? 0.2 : 1.0;
      const near = Math.max(0.1, Math.min(1, (z + 2.2) / 4.4));
      lum = (0.09 + 0.20 * near * rand()) * fadeCenter;
      sizeScale = 0.36 + 0.34 * near;
      layerDepth = near;
    }

    const p3 = cursor * 3;
    rawPos[p3] = x;
    rawPos[p3 + 1] = y;
    rawPos[p3 + 2] = z;

    const p4 = cursor * 4;
    rawMeta[p4] = lum;
    rawMeta[p4 + 1] = sizeScale;
    rawMeta[p4 + 2] = 0.0;
    rawMeta[p4 + 3] = layerDepth;
    cursor++;
  }

  // 1. Central Technological Sun — Geodesic Compute Nucleus & Gyro Rings (clusterId = 0.25)
  {
    const gyroTilts = [
      [0.36, 0.22, -0.18],
      [-0.64, 0.85, 0.32],
      [1.04, -0.45, 0.72],
    ];
    for (let i = 0; i < cSun; i++) {
      let x = 0;
      let y = 0;
      let z = 0;
      let lum = 0.7;
      let sizeScale = 0.8;

      const mode = rand();
      if (mode < 0.34) {
        // Dense structured crystalline compute core (concentric geodesic shells)
        const shell = rand() < 0.45 ? 0.08 : 0.16;
        const theta = rand() * Math.PI * 2;
        const phi = Math.acos(2 * rand() - 1);
        const quantPhi = Math.round(phi * 6) / 6;
        const useLattice = rand() < 0.55;
        const p = useLattice ? quantPhi : phi;
        const r = shell * (0.85 + 0.15 * rand());
        x = r * Math.sin(p) * Math.cos(theta);
        y = r * Math.cos(p);
        z = r * Math.sin(p) * Math.sin(theta);
        lum = shell < 0.1 ? 0.86 + 0.14 * rand() : 0.58 + 0.34 * rand();
        sizeScale = shell < 0.1 ? 1.05 : 0.82;
      } else if (mode < 0.78) {
        // 3 precision concentric gyroscopic computational rings
        const gIdx = Math.floor(rand() * gyroTilts.length);
        const t = rand() * Math.PI * 2;
        const r = 0.22 + gIdx * 0.058 + (rand() - 0.5) * 0.008;
        const tick = Math.pow(0.5 + 0.5 * Math.cos(t * 16), 3);
        const [rx, ry, rz] = rotate3D(
          Math.cos(t) * r,
          (rand() - 0.5) * 0.006,
          Math.sin(t) * r,
          gyroTilts[gIdx][0],
          gyroTilts[gIdx][1],
          gyroTilts[gIdx][2]
        );
        x = rx;
        y = ry;
        z = rz;
        lum = 0.46 + 0.48 * tick * (0.7 + 0.3 * rand());
        sizeScale = 0.68 + 0.38 * tick;
      } else {
        // Fine radial telemetry flare lines extending softly to equatorial corona
        const rayIdx = Math.floor(rand() * 18);
        const az = (rayIdx / 18) * Math.PI * 2 + (rand() - 0.5) * 0.015;
        const el = ((rayIdx % 3) - 1) * 0.28;
        const u = 0.14 + Math.pow(rand(), 1.2) * 0.28;
        x = Math.cos(az) * Math.cos(el) * u;
        y = Math.sin(el) * u;
        z = Math.sin(az) * Math.cos(el) * u;
        lum = Math.max(0.18, (1.0 - (u - 0.14) / 0.28) * 0.72);
        sizeScale = 0.56 + 0.30 * (1.0 - u / 0.42);
      }

      const p3 = cursor * 3;
      rawPos[p3] = x;
      rawPos[p3 + 1] = y;
      rawPos[p3 + 2] = z;

      const p4 = cursor * 4;
      rawMeta[p4] = lum;
      rawMeta[p4 + 1] = sizeScale;
      rawMeta[p4 + 2] = 0.25;
      rawMeta[p4 + 3] = 0.2;
      cursor++;
    }
  }

  // Helper to write each orbiting body directly at its elliptical epoch coordinate
  const emitOrbiterParticle = (
    orbIdx: number,
    lx: number,
    ly: number,
    lz: number,
    lum: number,
    sizeScale: number
  ) => {
    const orb = orbits[orbIdx];
    const rxE = orb.r * (1.0 + orb.ecc * 0.5);
    const rzE = orb.r * (1.0 - orb.ecc * 0.5);
    const [bx, by, bz] = rotate3D(
      Math.cos(orb.az) * rxE,
      0,
      Math.sin(orb.az) * rzE,
      orb.tiltX,
      0,
      orb.tiltZ
    );

    const p3 = cursor * 3;
    rawPos[p3] = bx + lx;
    rawPos[p3 + 1] = by + ly;
    rawPos[p3 + 2] = bz + lz;

    const p4 = cursor * 4;
    rawMeta[p4] = Math.min(1, lum);
    rawMeta[p4 + 1] = sizeScale;
    rawMeta[p4 + 2] = orb.id;
    rawMeta[p4 + 3] = (orbIdx + 1) / orbits.length;
    cursor++;
  };

  // 2. Orbit 1 — Silicon & Systems Chip Satellite (clusterId = 0.40)
  for (let i = 0; i < cOrbit1; i++) {
    const s = 0.13;
    let lx = 0;
    let ly = 0;
    let lz = 0;
    let lum = 0.65;
    let sizeScale = 0.78;
    const mode = rand();
    if (mode < 0.55) {
      // Twin stacked micro-die wafer planes + etched 5x5 orthogonal traces
      const deckY = rand() < 0.5 ? -0.028 : 0.028;
      const line = Math.floor(rand() * 5) - 2;
      const u = (rand() * 2 - 1) * s;
      if (rand() < 0.5) {
        lx = (line / 2) * s * 0.85;
        lz = u;
      } else {
        lx = u;
        lz = (line / 2) * s * 0.85;
      }
      ly = deckY + (rand() - 0.5) * 0.004;
      lum = 0.54 + 0.38 * rand();
      sizeScale = 0.74;
    } else if (mode < 0.85) {
      // Crisp outer pin/frame lattice edges
      const axis = Math.floor(rand() * 2);
      const u = (rand() * 2 - 1) * s * 1.1;
      const edge = (rand() < 0.5 ? -1 : 1) * s * 1.1;
      lx = axis === 0 ? u : edge;
      lz = axis === 0 ? edge : u;
      ly = (rand() - 0.5) * 0.065;
      lum = 0.72 + 0.25 * rand();
      sizeScale = 0.86;
    } else {
      // Precision satellite micro-ring
      const a = rand() * Math.PI * 2;
      lx = Math.cos(a) * 0.21;
      lz = Math.sin(a) * 0.21;
      ly = Math.sin(a * 2) * 0.025;
      lum = 0.42 + 0.28 * rand();
      sizeScale = 0.58;
    }
    const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.35, 0.42, -0.22);
    emitOrbiterParticle(0, rx, ry, rz, lum, sizeScale);
  }

  // 3. Orbit 2 — AI Cognitive Neural Cluster (clusterId = 0.56)
  {
    const ringAxes = [
      [0.45, 0.3, -0.2],
      [-0.85, 0.6, 0.4],
      [0.2, -1.1, 0.75],
    ];
    for (let i = 0; i < cOrbit2; i++) {
      let x = 0;
      let y = 0;
      let z = 0;
      let lum = 0.7;
      let sizeScale = 0.8;
      const mode = rand();
      if (mode < 0.32) {
        // Compact bright inference core
        const th = rand() * Math.PI * 2;
        const ph = Math.acos(2 * rand() - 1);
        const r = Math.pow(rand(), 0.65) * 0.085;
        x = r * Math.sin(ph) * Math.cos(th);
        y = r * Math.cos(ph);
        z = r * Math.sin(ph) * Math.sin(th);
        lum = 0.75 + (1 - r / 0.085) * 0.25;
        sizeScale = 0.94;
      } else if (mode < 0.78) {
        // Intersecting fine tensor halo rings
        const ax = ringAxes[Math.floor(rand() * ringAxes.length)];
        const a = rand() * Math.PI * 2;
        const rad = 0.14 + (Math.floor(rand() * 2) * 0.048);
        [x, y, z] = rotate3D(
          Math.cos(a) * rad,
          (rand() - 0.5) * 0.006,
          Math.sin(a) * rad,
          ax[0],
          ax[1],
          ax[2]
        );
        lum = 0.54 + 0.38 * rand();
        sizeScale = 0.72;
      } else {
        // 10 crisp synaptic satellite vectors
        const nIdx = Math.floor(rand() * 10);
        const ph = Math.acos(1 - (2 * (nIdx + 0.5)) / 10);
        const th = Math.PI * (1 + Math.sqrt(5)) * nIdx;
        const u = rand();
        const rad = 0.22 * u;
        x = rad * Math.sin(ph) * Math.cos(th);
        y = rad * Math.cos(ph);
        z = rad * Math.sin(ph) * Math.sin(th);
        lum = 0.35 + 0.60 * Math.pow(u, 1.5);
        sizeScale = u > 0.88 ? 1.05 : 0.6;
      }
      emitOrbiterParticle(1, x, y, z, lum, sizeScale);
    }
  }

  // 4. Orbit 3 — Modular Software Stack & Node Discs (clusterId = 0.72)
  for (let i = 0; i < cOrbit3; i++) {
    let lx = 0;
    let ly = 0;
    let lz = 0;
    let lum = 0.65;
    let sizeScale = 0.76;
    const mode = rand();
    if (mode < 0.68) {
      // 4 tiered octagonal architecture discs separated vertically
      const tier = Math.floor(rand() * 4);
      const yBase = (tier - 1.5) * 0.052;
      const radBase = 0.17 - Math.abs(tier - 1.5) * 0.025;
      const ringBias = rand() < 0.65 ? radBase : radBase * Math.sqrt(rand());
      const a = rand() * Math.PI * 2;
      // Subtle octagonal chamfer modulation
      const snapA = Math.cos(a * 4) * 0.06;
      const r = ringBias * (0.94 + snapA);
      lx = Math.cos(a) * r;
      lz = Math.sin(a) * r;
      ly = yBase + (rand() - 0.5) * 0.004;
      const rim = ringBias / radBase;
      lum = 0.36 + 0.56 * Math.pow(rim, 1.8);
      sizeScale = 0.62 + 0.36 * rim;
    } else {
      // 6 vertical modular compute columns joining layers
      const col = Math.floor(rand() * 6);
      const a = (col / 6) * Math.PI * 2 + 0.2;
      lx = Math.cos(a) * 0.125 + (rand() - 0.5) * 0.005;
      lz = Math.sin(a) * 0.125 + (rand() - 0.5) * 0.005;
      ly = (rand() - 0.5) * 0.175;
      lum = 0.56 + 0.36 * rand();
      sizeScale = 0.74;
    }
    const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.24, -0.32, 0.14);
    emitOrbiterParticle(2, rx, ry, rz, lum, sizeScale);
  }

  // 5. Orbit 4 — Signal & Data Harmonic Ring Resonator (clusterId = 0.86)
  for (let i = 0; i < cOrbit4; i++) {
    let lx = 0;
    let ly = 0;
    let lz = 0;
    let lum = 0.64;
    let sizeScale = 0.76;
    const ring = Math.floor(rand() * 3);
    const a = rand() * Math.PI * 2;
    if (rand() < 0.78) {
      const r = 0.12 + ring * 0.055;
      const harmonic = 0.022 * Math.sin(a * (4 + ring * 2) + ring);
      lx = Math.cos(a) * r;
      lz = Math.sin(a) * r;
      ly = harmonic + (rand() - 0.5) * 0.005;
      lum = 0.48 + 0.44 * (0.5 + 0.5 * Math.cos(a * 6));
      sizeScale = 0.68 + 0.26 * (1 - ring * 0.2);
    } else {
      // Dense central signal emitter node
      const r = Math.pow(rand(), 0.8) * 0.055;
      const ph = Math.acos(2 * rand() - 1);
      lx = r * Math.sin(ph) * Math.cos(a);
      ly = r * Math.cos(ph);
      lz = r * Math.sin(ph) * Math.sin(a);
      lum = 0.78 + 0.22 * rand();
      sizeScale = 0.96;
    }
    const [rx, ry, rz] = rotate3D(lx, ly, lz, -0.34, 0.28, 0.26);
    emitOrbiterParticle(3, rx, ry, rz, lum, sizeScale);
  }

  // 6. Orbit 5 — Product & Frontier Geodesic Core (clusterId = 1.00)
  {
    const verts: [number, number, number][] = [
      [0, 0.17, 0],
      [0, -0.17, 0],
      [0.16, 0, 0],
      [-0.16, 0, 0],
      [0, 0, 0.16],
      [0, 0, -0.16],
    ];
    const edges: [number, number][] = [
      [0, 2], [0, 3], [0, 4], [0, 5],
      [1, 2], [1, 3], [1, 4], [1, 5],
      [2, 4], [4, 3], [3, 5], [5, 2],
    ];
    for (let i = 0; i < cOrbit5; i++) {
      let lx = 0;
      let ly = 0;
      let lz = 0;
      let lum = 0.68;
      let sizeScale = 0.8;
      const mode = rand();
      if (mode < 0.56) {
        // Faceted octahedron crystal lattice edges + nested inner prism
        const scale = rand() < 0.7 ? 1.0 : 0.56;
        const edge = edges[Math.floor(rand() * edges.length)];
        const v0 = verts[edge[0]];
        const v1 = verts[edge[1]];
        const t = rand();
        lx = (v0[0] + (v1[0] - v0[0]) * t) * scale + (rand() - 0.5) * 0.005;
        ly = (v0[1] + (v1[1] - v0[1]) * t) * scale + (rand() - 0.5) * 0.005;
        lz = (v0[2] + (v1[2] - v0[2]) * t) * scale + (rand() - 0.5) * 0.005;
        lum = 0.62 + 0.34 * Math.abs(t - 0.5) * 2.0;
        sizeScale = scale > 0.8 ? 0.84 : 0.7;
      } else {
        // Counter-tilted precision gimbal rings framing the crystal
        const r = rand() < 0.5 ? 0.21 : 0.25;
        const a = rand() * Math.PI * 2;
        const rx = r < 0.23 ? 0.45 : -0.45;
        const rz = r < 0.23 ? -0.35 : 0.35;
        [lx, ly, lz] = rotate3D(Math.cos(a) * r, 0, Math.sin(a) * r, rx, 0, rz);
        lum = 0.44 + 0.36 * rand();
        sizeScale = 0.64;
      }
      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.28, -0.42, 0.16);
      emitOrbiterParticle(4, rx, ry, rz, lum, sizeScale);
    }
  }

  // Deterministic Fisher-Yates shuffle across particle indices for organic Mind -> Solar dispersion
  const perm = new Uint32Array(targetCount);
  for (let i = 0; i < targetCount; i++) perm[i] = i;
  for (let i = targetCount - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = perm[i];
    perm[i] = perm[j];
    perm[j] = tmp;
  }

  const positions = new Float32Array(targetCount * 3);
  const meta = new Float32Array(targetCount * 4);
  for (let i = 0; i < targetCount; i++) {
    const src = perm[i];
    const s3 = src * 3;
    const d3 = i * 3;
    positions[d3] = rawPos[s3];
    positions[d3 + 1] = rawPos[s3 + 1];
    positions[d3 + 2] = rawPos[s3 + 2];

    const s4 = src * 4;
    const d4 = i * 4;
    meta[d4] = rawMeta[s4];
    meta[d4 + 1] = rawMeta[s4 + 1];
    meta[d4 + 2] = rawMeta[s4 + 2];
    meta[d4 + 3] = rawMeta[s4 + 3];
  }

  return {
    id: "exploration",
    count: targetCount,
    aspect: 5.2 / 3.0,
    worldWidth: 5.2,
    worldHeight: 3.0,
    positions,
    meta,
  };
}
