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
 * Generates Scene 3 (Exploration) deterministic 3D particle target coordinates:
 * - Expansive multi-depth laminar exploratory streams with generous black negative space
 * - 4 distinct sculptural abstract clusters representing:
 *   0.25: Software development (architectural modular lattices)
 *   0.50: Artificial intelligence (synaptic orbital web & dense core)
 *   0.75: Emerging technologies (helical wave ribbons & frontier parametric surface)
 *   1.00: Product imagination (unfolding crystalline sculptural contours)
 *
 * Notice particles are deterministically shuffled across indices so that particles
 * from across The Mind unravel smoothly into every layer of the Exploration field.
 */
export function buildExplorationFormation(
  targetCount: number,
  seed = 7309
): ParticleFormation {
  const rand = createPrng(seed);
  const rawPos = new Float32Array(targetCount * 3);
  const rawMeta = new Float32Array(targetCount * 4);

  const cAmbient = Math.round(targetCount * 0.26);
  const cSoftware = Math.round(targetCount * 0.19);
  const cAi = Math.round(targetCount * 0.19);
  const cEmerging = Math.round(targetCount * 0.18);
  const cProduct = targetCount - cAmbient - cSoftware - cAi - cEmerging;

  let cursor = 0;

  // 0. Infinite Exploration Ambient Streams & Deep Negative-Space Depth Field
  const streamCount = 24;
  for (let i = 0; i < cAmbient; i++) {
    const isStream = rand() < 0.84;
    let x = 0;
    let y = 0;
    let z = 0;
    let lum = 0.25;
    let sizeScale = 0.65;

    if (isStream) {
      const sIdx = Math.floor(rand() * streamCount);
      const u = rand() * Math.PI * 2;
      const lanePhase = (sIdx / streamCount) * Math.PI * 2;
      const depthBand = ((sIdx % 6) - 2.5) * 0.42;
      const rx = 1.75 + (sIdx % 4) * 0.40;
      const ry = 0.68 + ((sIdx * 3) % 5) * 0.20;
      const twist = 0.32 * Math.sin(u * 2.0 + lanePhase);

      const lx = Math.cos(u + lanePhase * 0.5) * rx + twist * 0.45;
      const ly = Math.sin(u * 1.0 + lanePhase) * ry + Math.cos(u * 2.0) * 0.16;
      const lz = Math.sin(u + lanePhase * 1.3) * 0.62 + depthBand;

      [x, y, z] = rotate3D(lx, ly, lz, 0.24 * Math.sin(lanePhase), lanePhase * 0.3, 0.18 * Math.cos(lanePhase));
      x += (rand() - 0.5) * 0.024;
      y += (rand() - 0.5) * 0.024;
      z += (rand() - 0.5) * 0.024;

      const depthAtten = Math.max(0.22, Math.min(1.0, (z + 2.4) / 3.8));
      lum = (0.17 + 0.34 * depthAtten) * (0.78 + 0.22 * rand());
      sizeScale = 0.54 + 0.40 * depthAtten;
    } else {
      // Sparse deep architectural background dust preserving negative space
      x = (rand() - 0.5) * 5.6;
      y = (rand() - 0.5) * 3.2;
      z = -2.3 + rand() * 3.8;
      const near = Math.max(0, (z + 2.3) / 3.8);
      lum = 0.11 + 0.22 * near * rand();
      sizeScale = 0.48 + 0.42 * near;
    }

    // Keep bottom-left dialogue sanctuary quiet and clear
    if (x < -0.78 && y < -0.45) {
      lum *= 0.32;
    }

    const p3 = cursor * 3;
    rawPos[p3] = x;
    rawPos[p3 + 1] = y;
    rawPos[p3 + 2] = z;

    const p4 = cursor * 4;
    rawMeta[p4] = lum;
    rawMeta[p4 + 1] = sizeScale;
    rawMeta[p4 + 2] = 0.0; // clusterId 0: ambient universe
    rawMeta[p4 + 3] = Math.max(0, Math.min(1, (z + 2.4) / 4.2));
    cursor++;
  }

  // 1. Cluster 1 — Software Development (Modular Layered Architectural Lattice)
  // Positioned upper-left: (-1.04, 0.54, 0.22)
  {
    const cx = -1.04;
    const cy = 0.54;
    const cz = 0.22;
    const cubeHalf = 0.34;
    const layers = [-1, 0, 1];

    for (let i = 0; i < cSoftware; i++) {
      let lx = 0;
      let ly = 0;
      let lz = 0;
      let lum = 0.65;

      const mode = rand();
      if (mode < 0.52) {
        // Crisp 12-edge architectural lattice + nested sub-frame
        const s = rand() < 0.66 ? cubeHalf : cubeHalf * 0.54;
        const axis = Math.floor(rand() * 3);
        const edge = (rand() * 2 - 1) * s;
        const s1 = rand() < 0.5 ? -s : s;
        const s2 = rand() < 0.5 ? -s : s;
        if (axis === 0) {
          lx = edge;
          ly = s1;
          lz = s2;
        } else if (axis === 1) {
          lx = s1;
          ly = edge;
          lz = s2;
        } else {
          lx = s1;
          ly = s2;
          lz = edge;
        }
        lx += (rand() - 0.5) * 0.012;
        ly += (rand() - 0.5) * 0.012;
        lz += (rand() - 0.5) * 0.012;
        lum = 0.62 + rand() * 0.34;
      } else if (mode < 0.84) {
        // Orthogonal grid slice planes suggesting modular layers
        const layerZ = layers[Math.floor(rand() * layers.length)] * 0.16;
        const gridLine = Math.floor(rand() * 7) - 3;
        const along = (rand() * 2 - 1) * cubeHalf * 0.94;
        if (rand() < 0.5) {
          lx = (gridLine / 3) * cubeHalf * 0.88;
          ly = along;
        } else {
          lx = along;
          ly = (gridLine / 3) * cubeHalf * 0.88;
        }
        lz = layerZ + (rand() - 0.5) * 0.01;
        lum = 0.36 + rand() * 0.38;
      } else {
        // Fine orbiting structural vector arcs around the lattice
        const ang = rand() * Math.PI * 2;
        const r = cubeHalf * (1.12 + rand() * 0.25);
        lx = Math.cos(ang) * r;
        ly = Math.sin(ang) * r * 0.62;
        lz = Math.sin(ang * 2.0) * 0.12;
        lum = 0.3 + rand() * 0.28;
      }

      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.42, -0.56, 0.24);
      const p3 = cursor * 3;
      rawPos[p3] = cx + rx;
      rawPos[p3 + 1] = cy + ry;
      rawPos[p3 + 2] = cz + rz;

      const p4 = cursor * 4;
      rawMeta[p4] = lum;
      rawMeta[p4 + 1] = 0.72 + rand() * 0.38;
      rawMeta[p4 + 2] = 0.25;
      rawMeta[p4 + 3] = 0.62;
      cursor++;
    }
  }

  // 2. Cluster 2 — Artificial Intelligence (Synaptic Orbital Web & Dense Core)
  // Positioned upper-right: (1.06, 0.42, -0.26)
  {
    const cx = 1.06;
    const cy = 0.42;
    const cz = -0.26;
    const ringTilts = [
      [0.3, 0.2, 0.1],
      [-0.7, 0.9, 0.4],
      [1.1, -0.5, -0.6],
      [0.15, -1.2, 0.85],
      [-1.0, -0.4, 1.1],
      [0.85, 0.85, -0.9],
    ];

    for (let i = 0; i < cAi; i++) {
      let x = 0;
      let y = 0;
      let z = 0;
      let lum = 0.7;

      const mode = rand();
      if (mode < 0.28) {
        // Dense luminous cognitive core knot
        const theta = rand() * Math.PI * 2;
        const phi = Math.acos(2 * rand() - 1);
        const r = Math.pow(rand(), 0.7) * 0.17;
        x = r * Math.sin(phi) * Math.cos(theta);
        y = r * Math.sin(phi) * Math.sin(theta);
        z = r * Math.cos(phi);
        lum = 0.68 + (1 - r / 0.17) * 0.32;
      } else if (mode < 0.78) {
        // Multi-axis intersecting synaptic rings
        const ring = ringTilts[Math.floor(rand() * ringTilts.length)];
        const t = rand() * Math.PI * 2;
        const rad = 0.24 + (Math.floor(rand() * 3) * 0.085);
        const wave = 1 + 0.08 * Math.sin(t * 3 + ring[0]);
        const lx = Math.cos(t) * rad * wave + (rand() - 0.5) * 0.014;
        const ly = Math.sin(t) * rad * 0.78 * wave + (rand() - 0.5) * 0.014;
        const lz = Math.sin(t * 2) * 0.06 + (rand() - 0.5) * 0.014;
        [x, y, z] = rotate3D(lx, ly, lz, ring[0], ring[1], ring[2]);
        lum = 0.48 + rand() * 0.44;
      } else {
        // Radiating synaptic axons to peripheral inference nodes
        const nodeIdx = Math.floor(rand() * 14);
        const nPhi = Math.acos(1 - (2 * (nodeIdx + 0.5)) / 14);
        const nTheta = Math.PI * (1 + Math.sqrt(5)) * nodeIdx;
        const nr = 0.41;
        const nx = nr * Math.sin(nPhi) * Math.cos(nTheta);
        const ny = nr * Math.sin(nPhi) * Math.sin(nTheta);
        const nz = nr * Math.cos(nPhi);
        const u = rand();
        const bend = Math.sin(u * Math.PI) * 0.05;
        x = nx * u + bend * Math.cos(nTheta) + (rand() - 0.5) * 0.01;
        y = ny * u + bend * Math.sin(nPhi) + (rand() - 0.5) * 0.01;
        z = nz * u + (rand() - 0.5) * 0.01;
        lum = 0.34 + u * 0.46;
      }

      const p3 = cursor * 3;
      rawPos[p3] = cx + x;
      rawPos[p3 + 1] = cy + y;
      rawPos[p3 + 2] = cz + z;

      const p4 = cursor * 4;
      rawMeta[p4] = lum;
      rawMeta[p4 + 1] = 0.74 + rand() * 0.36;
      rawMeta[p4 + 2] = 0.5;
      rawMeta[p4 + 3] = 0.5;
      cursor++;
    }
  }

  // 3. Cluster 3 — Emerging Technologies (Kinetic Double-Helix & Wave Surface)
  // Positioned lower-right foreground: (0.94, -0.44, 0.42)
  {
    const cx = 0.94;
    const cy = -0.44;
    const cz = 0.42;

    for (let i = 0; i < cEmerging; i++) {
      let lx = 0;
      let ly = 0;
      let lz = 0;
      let lum = 0.6;

      const mode = rand();
      if (mode < 0.62) {
        // Intertwined triple-ribbon parametric torus-helix
        const strand = Math.floor(rand() * 3);
        const u = (rand() * 2 - 1) * Math.PI * 1.15;
        const rad = 0.28 + 0.07 * Math.cos(u * 2.0);
        const phase = (strand * Math.PI * 2) / 3;
        lx = u * 0.145 + (rand() - 0.5) * 0.012;
        ly = Math.sin(u * 2.2 + phase) * rad * 0.75 + (rand() - 0.5) * 0.012;
        lz = Math.cos(u * 2.2 + phase) * rad * 0.75 + (rand() - 0.5) * 0.012;
        lum = 0.52 + 0.42 * (0.5 + 0.5 * Math.cos(u * 1.4));
      } else {
        // Delicate wave-interference parametric lattice
        const gx = (rand() * 2 - 1) * 0.42;
        const line = (Math.floor(rand() * 9) - 4) * 0.08;
        const gy = Math.sin(gx * 7.5 + line * 6.0) * 0.085 + line * 0.35;
        const gz = Math.cos(gx * 6.0 - line * 5.0) * 0.16;
        lx = gx;
        ly = gy + (rand() - 0.5) * 0.008;
        lz = gz + (rand() - 0.5) * 0.008;
        lum = 0.36 + rand() * 0.42;
      }

      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.28, -0.44, 0.38);
      const p3 = cursor * 3;
      rawPos[p3] = cx + rx;
      rawPos[p3 + 1] = cy + ry;
      rawPos[p3 + 2] = cz + rz;

      const p4 = cursor * 4;
      rawMeta[p4] = lum;
      rawMeta[p4 + 1] = 0.72 + rand() * 0.38;
      rawMeta[p4 + 2] = 0.75;
      rawMeta[p4 + 3] = 0.78;
      cursor++;
    }
  }

  // 4. Cluster 4 — Product Imagination (Unfolding Kinetic Parabolic Ribbons & Core)
  // Positioned lower-mid center: (-0.08, -0.26, 0.16) keeping lower-left free for text
  {
    const cx = -0.08;
    const cy = -0.26;
    const cz = 0.16;
    const shellCount = 6;

    for (let i = 0; i < cProduct; i++) {
      let lx = 0;
      let ly = 0;
      let lz = 0;
      let lum = 0.62;

      const mode = rand();
      if (mode < 0.68) {
        // Layered cantilevered hyperbolic/elliptical architectural ribbon shells
        const sIdx = Math.floor(rand() * shellCount);
        const u = rand() * Math.PI * 2;
        const v = (rand() - 0.5) * 0.18;
        const shellScale = 0.16 + sIdx * 0.044;
        const tiltX = 0.42 * (sIdx - 2.5);
        const tiltY = 0.52 * sIdx;
        const twist = 0.5 * u + sIdx * 0.6;
        const sx = Math.cos(u) * shellScale + v * Math.cos(twist) * 0.35;
        const sy = Math.sin(u) * shellScale * 0.64 + v * Math.sin(twist) * 0.35;
        const sz = Math.sin(u * 2.0 + sIdx) * 0.085;
        [lx, ly, lz] = rotate3D(sx, sy, sz, tiltX, tiltY, sIdx * 0.35);
        lx += (rand() - 0.5) * 0.008;
        ly += (rand() - 0.5) * 0.008;
        lz += (rand() - 0.5) * 0.008;
        lum = 0.44 + (shellCount - sIdx) * 0.08 + (Math.abs(v) > 0.06 ? 0.14 : 0);
      } else {
        // Fine golden-spiral volumetric filaments radiating into a sculptural dome
        const k = rand() * Math.PI * 5.2;
        const growth = k / (Math.PI * 5.2);
        const rad = 0.04 + growth * 0.38;
        const h = (growth - 0.4) * 0.24;
        const angOffset = Math.floor(rand() * 3) * ((Math.PI * 2) / 3);
        lx = Math.cos(k + angOffset) * rad + (rand() - 0.5) * 0.01;
        ly = Math.sin(k + angOffset) * rad * 0.78 + h + (rand() - 0.5) * 0.01;
        lz = Math.sin(k * 0.5 + angOffset) * 0.14 + (rand() - 0.5) * 0.01;
        lum = 0.46 + (1 - growth * 0.45) * 0.44;
      }

      const [rx, ry, rz] = rotate3D(lx, ly, lz, 0.32, 0.28, -0.16);
      const p3 = cursor * 3;
      rawPos[p3] = cx + rx;
      rawPos[p3 + 1] = cy + ry;
      rawPos[p3 + 2] = cz + rz;

      const p4 = cursor * 4;
      rawMeta[p4] = Math.min(1, lum);
      rawMeta[p4 + 1] = 0.7 + rand() * 0.38;
      rawMeta[p4 + 2] = 1.0;
      rawMeta[p4 + 3] = 0.66;
      cursor++;
    }
  }

  // Deterministic Fisher-Yates shuffle across particle indices so particles disperse
  // organically across the entire Exploration universe instead of teleporting in chunks.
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
    aspect: 5.4 / 3.2,
    worldWidth: 5.4,
    worldHeight: 3.2,
    positions,
    meta,
  };
}
