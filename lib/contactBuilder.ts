import { createPrng } from "./prng";

export interface ContactFormationData {
  readonly particleCount: number;
  readonly positions: Float32Array; // vec3 * N (Connection sculpture)
  readonly driftTargets: Float32Array; // vec3 * N (Footer dispersion / void field)
  readonly meta: Float32Array; // vec4(lum, sizeScale, sparkKeep, seed) * N
  readonly lineVertexCount: number;
  readonly linePositions: Float32Array; // vec3 * lineVertexCount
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

export function buildContactFormation(
  isMobile: boolean,
  seed = 1601
): ContactFormationData {
  const rand = createPrng(seed);
  const particleCount = isMobile ? 7800 : 14500;
  const lineSegs = isMobile ? 240 : 420;

  const positions = new Float32Array(particleCount * 3);
  const driftTargets = new Float32Array(particleCount * 3);
  const meta = new Float32Array(particleCount * 4);
  const linePositions = new Float32Array(lineSegs * 2 * 3);
  const lineAlphas = new Float32Array(lineSegs * 2);

  for (let i = 0; i < particleCount; i++) {
    let x = 0;
    let y = 0;
    let z = 0;
    let dx = 0;
    let dy = 0;
    let dz = 0;
    let lum = 0.65;
    let sizeScale = 0.76;
    let sparkKeep = 0.0; // 1.0 = final luminous residual particle / spark halo

    if (i === 0) {
      // Single final guiding particle bridging back to the origin
      x = 0;
      y = 0.02;
      z = 0;
      dx = 0;
      dy = 0.05;
      dz = 0.2;
      lum = 1.0;
      sizeScale = 1.65;
      sparkKeep = 1.0;
    } else if (i < 16) {
      // Tight soft inner halo around the final luminous spark
      const a = (i / 15) * Math.PI * 2;
      const r = 0.025 + rand() * 0.03;
      x = Math.cos(a) * r;
      y = 0.02 + (rand() - 0.5) * 0.03;
      z = Math.sin(a) * r;
      dx = Math.cos(a) * r * 0.65;
      dy = 0.05 + (rand() - 0.5) * 0.025;
      dz = 0.2 + Math.sin(a) * r * 0.65;
      lum = 0.85;
      sizeScale = 0.88;
      sparkKeep = 0.85;
    } else {
      const roll = rand();
      if (roll < 0.17) {
        // Central harmonic lattice core
        const ribbon = i % 5;
        const a = rand() * Math.PI * 2;
        const r = 0.22 + Math.sin(a * 3 + ribbon) * 0.04 + (rand() - 0.5) * 0.025;
        [x, y, z] = rotate3D(
          Math.cos(a) * r,
          (rand() - 0.5) * 0.025,
          Math.sin(a) * r,
          ribbon * 0.58 + 0.3,
          ribbon * 0.42,
          -0.25
        );
        lum = 0.72 + rand() * 0.25;
        sizeScale = 0.78 + rand() * 0.36;
      } else if (roll < 0.72) {
        // Twin converging conversation / connection streams + layered harmonic rings
        const ring = i % 4;
        const u = rand() * Math.PI * 2;
        const rx = 0.66 + ring * 0.19 + (rand() - 0.5) * 0.035;
        const rz = 0.48 + ring * 0.14 + (rand() - 0.5) * 0.035;
        const waveY = Math.sin(u * 2 + ring) * 0.14 + (rand() - 0.5) * 0.025;
        const tilts = [
          [0.42, 0.2, 0.38],
          [-0.48, 0.72, -0.32],
          [0.24, -0.65, 0.62],
          [-0.18, 0.15, -0.45],
        ][ring];
        [x, y, z] = rotate3D(
          Math.cos(u) * rx,
          waveY,
          Math.sin(u) * rz,
          tilts[0],
          tilts[1],
          tilts[2]
        );
        lum = 0.48 + (0.42 * (1 - ring * 0.16)) + rand() * 0.16;
        sizeScale = 0.64 + rand() * 0.42;
      } else if (roll < 0.86) {
        // Delicate radial communication bridges linking center nucleus to outer rings
        const spoke = i % 8;
        const a = (spoke / 8) * Math.PI * 2;
        const t = rand();
        const r = 0.18 + t * 0.82;
        const arc = Math.sin(t * Math.PI) * 0.18 * (spoke % 2 === 0 ? 1 : -1);
        [x, y, z] = rotate3D(
          Math.cos(a) * r + (rand() - 0.5) * 0.02,
          arc,
          Math.sin(a) * r + (rand() - 0.5) * 0.02,
          0.32,
          -0.25,
          0.16
        );
        lum = 0.44 + Math.sin(t * Math.PI) * 0.42;
        sizeScale = 0.58 + rand() * 0.32;
      } else {
        // Generous atmospheric negative-space perimeter particles
        const phi = rand() * Math.PI * 2;
        const cosT = rand() * 2 - 1;
        const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
        const r = 0.95 + rand() * 0.85;
        x = r * sinT * Math.cos(phi);
        y = r * cosT * 0.72;
        z = r * sinT * Math.sin(phi);
        lum = 0.14 + rand() * 0.24;
        sizeScale = 0.44 + rand() * 0.34;
      }

      // Closing Dispersion Target: gently expands outward into infinite space dust
      const radialLen = Math.hypot(x, y, z) || 0.4;
      const push = 1.45 + rand() * 1.4;
      dx = (x / radialLen) * (radialLen + push * 0.62) + (rand() - 0.5) * 1.1;
      dy = y * 1.25 + (rand() - 0.5) * 1.15;
      dz = (z / radialLen) * (radialLen + push * 0.55) + (rand() - 0.5) * 1.0;
    }

    const p3 = i * 3;
    positions[p3] = x;
    positions[p3 + 1] = y;
    positions[p3 + 2] = z;

    driftTargets[p3] = dx;
    driftTargets[p3 + 1] = dy;
    driftTargets[p3 + 2] = dz;

    const p4 = i * 4;
    meta[p4] = lum;
    meta[p4 + 1] = sizeScale;
    meta[p4 + 2] = sparkKeep;
    meta[p4 + 3] = rand();
  }

  // Structural delicate filament arcs around nucleus and converging loops
  let lCursor = 0;
  const pushSeg = (
    x1: number, y1: number, z1: number,
    x2: number, y2: number, z2: number,
    alpha: number
  ) => {
    if (lCursor >= lineSegs) return;
    const b = lCursor * 6;
    linePositions[b] = x1; linePositions[b + 1] = y1; linePositions[b + 2] = z1;
    linePositions[b + 3] = x2; linePositions[b + 4] = y2; linePositions[b + 5] = z2;
    lineAlphas[lCursor * 2] = alpha;
    lineAlphas[lCursor * 2 + 1] = alpha;
    lCursor++;
  };

  const rings = 3;
  const perRing = Math.floor(lineSegs / rings);
  for (let r = 0; r < rings; r++) {
    const tilts = [
      [0.42, 0.2, 0.38],
      [-0.48, 0.72, -0.32],
      [0.24, -0.65, 0.62],
    ][r];
    const rx = 0.66 + r * 0.19;
    const rz = 0.48 + r * 0.14;
    for (let s = 0; s < perRing; s++) {
      const u0 = (s / perRing) * Math.PI * 2;
      const u1 = ((s + 1) / perRing) * Math.PI * 2;
      const [x1, y1, z1] = rotate3D(Math.cos(u0) * rx, Math.sin(u0 * 2 + r) * 0.14, Math.sin(u0) * rz, tilts[0], tilts[1], tilts[2]);
      const [x2, y2, z2] = rotate3D(Math.cos(u1) * rx, Math.sin(u1 * 2 + r) * 0.14, Math.sin(u1) * rz, tilts[0], tilts[1], tilts[2]);
      pushSeg(x1, y1, z1, x2, y2, z2, 0.22 - r * 0.04);
    }
  }

  return {
    particleCount,
    positions,
    driftTargets,
    meta,
    lineVertexCount: lCursor * 2,
    linePositions,
    lineAlphas,
  };
}
