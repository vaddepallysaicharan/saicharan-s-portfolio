import { createPrng } from "./prng";

export interface AboutSculptureData {
  readonly particleCount: number;
  /** Interleaved XYZ (length = particleCount * 3). */
  readonly positions: Float32Array;
  /**
   * Per-particle metadata (length = particleCount * 4):
   * [0] luminance (0..1 silver-white)
   * [1] sizeScale
   * [2] layerRole (0..1; higher = central cognitive nexus, lower = outer curiosity arches)
   * [3] seed (0..1)
   */
  readonly meta: Float32Array;
  readonly filamentSegments: number;
  /** Paired line-segment XYZ vertices (length = filamentSegments * 6). */
  readonly filamentPositions: Float32Array;
  /** Per-vertex metadata [lum, layerRole, arcU, seed] (length = filamentSegments * 8). */
  readonly filamentMeta: Float32Array;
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

interface CuriosityPath {
  readonly pts: Float32Array;
  readonly samples: number;
  readonly lum: number;
  readonly layerRole: number;
  readonly seed: number;
}

/**
 * Generates an editorial, Mind-inspired curiosity and cognition sculpture:
 * lighter and more spacious than the intro climax so typography reads comfortably beside it,
 * combining a luminous inner thought core, braided orbital neural trajectories,
 * layered asymmetric wings, and hairline filament pathways.
 */
export function buildAboutSculpture(
  particleCount: number,
  isMobile: boolean,
  seed = 1207
): AboutSculptureData {
  const rand = createPrng(seed);
  const paths: CuriosityPath[] = [];

  const pushPath = (
    samples: number,
    lum: number,
    layerRole: number,
    fn: (u: number) => [number, number, number]
  ) => {
    const pts = new Float32Array(samples * 3);
    for (let s = 0; s < samples; s++) {
      const u = s / (samples - 1);
      const [x, y, z] = fn(u);
      pts[s * 3] = x;
      pts[s * 3 + 1] = y;
      pts[s * 3 + 2] = z;
    }
    paths.push({ pts, samples, lum, layerRole, seed: rand() });
  };

  // 1. Inner Cognitive Core Ribbon Loops (high clarity, asymmetric fluid mind silhouette)
  const coreLoops = isMobile ? 22 : 34;
  for (let i = 0; i < coreLoops; i++) {
    const rx = 0.22 + rand() * 0.16;
    const ry = 0.28 + rand() * 0.18;
    const rz = 0.20 + rand() * 0.16;
    const rotX = (rand() - 0.5) * 1.1;
    const rotY = (rand() - 0.5) * Math.PI;
    const rotZ = (rand() - 0.5) * 0.85;
    const waveFreq = 2 + Math.floor(rand() * 3);
    const waveAmp = 0.03 + rand() * 0.04;
    const offsetY = 0.08 + (rand() - 0.5) * 0.14;
    const offsetX = (rand() - 0.5) * 0.08;

    pushPath(42, 0.56 + rand() * 0.34, 0.78 + rand() * 0.22, (u) => {
      const a = u * Math.PI * 2;
      const mod = 1 + waveAmp * Math.sin(a * waveFreq + i);
      return rotate3D(
        Math.cos(a) * rx * mod + offsetX,
        Math.sin(a) * ry * mod + offsetY,
        Math.sin(a * 2 + i * 0.3) * rz * 0.55,
        rotX,
        rotY,
        rotZ
      );
    });
  }

  // 2. Braided Neural Inquiry Arcs radiating delicately outward (Explore / Learn pathways)
  const sweepLoops = isMobile ? 16 : 26;
  for (let i = 0; i < sweepLoops; i++) {
    const tiltX = (rand() - 0.5) * 1.35;
    const tiltY = (rand() - 0.5) * Math.PI * 1.4;
    const tiltZ = (rand() - 0.5) * 1.1;
    const maj = 0.42 + rand() * 0.28;
    const min = 0.24 + rand() * 0.22;
    const yBias = (rand() - 0.5) * 0.28;

    pushPath(38, 0.36 + rand() * 0.36, 0.35 + rand() * 0.40, (u) => {
      const a = u * Math.PI * 2;
      const pinch = 0.85 + 0.15 * Math.cos(a * 3 + i);
      return rotate3D(
        Math.cos(a) * maj * pinch,
        Math.sin(a) * min * pinch + yBias,
        Math.sin(a * 2.0 + i * 0.7) * 0.18,
        tiltX,
        tiltY,
        tiltZ
      );
    });
  }

  // 3. Open Curiosity Orbitals & Vertical Ascension Trails
  const openArcs = isMobile ? 10 : 16;
  for (let i = 0; i < openArcs; i++) {
    const az = (i / openArcs) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const spanR = 0.55 + rand() * 0.34;
    const h = 0.72 + rand() * 0.35;
    pushPath(28, 0.26 + rand() * 0.28, 0.08 + rand() * 0.24, (u) => {
      const a = az + (u - 0.5) * 1.85;
      const r = spanR * (0.45 + 0.55 * Math.sin(u * Math.PI));
      const y = (u - 0.5) * h;
      return [Math.cos(a) * r, y, Math.sin(a) * r * 0.85];
    });
  }

  // Build wireframe filament line segments from spline subsets
  let filamentSegments = 0;
  for (const p of paths) {
    filamentSegments += p.samples - 1;
  }

  const filamentPositions = new Float32Array(filamentSegments * 6);
  const filamentMeta = new Float32Array(filamentSegments * 8);
  let segCursor = 0;

  for (const p of paths) {
    const segs = p.samples - 1;
    for (let s = 0; s < segs; s++) {
      const a = s * 3;
      const b = (s + 1) * 3;
      const v0 = segCursor * 6;
      filamentPositions[v0] = p.pts[a];
      filamentPositions[v0 + 1] = p.pts[a + 1];
      filamentPositions[v0 + 2] = p.pts[a + 2];
      filamentPositions[v0 + 3] = p.pts[b];
      filamentPositions[v0 + 4] = p.pts[b + 1];
      filamentPositions[v0 + 5] = p.pts[b + 2];

      const u0 = s / segs;
      const u1 = (s + 1) / segs;
      const m0 = segCursor * 8;
      filamentMeta[m0] = p.lum;
      filamentMeta[m0 + 1] = p.layerRole;
      filamentMeta[m0 + 2] = u0;
      filamentMeta[m0 + 3] = p.seed;

      filamentMeta[m0 + 4] = p.lum;
      filamentMeta[m0 + 5] = p.layerRole;
      filamentMeta[m0 + 6] = u1;
      filamentMeta[m0 + 7] = p.seed;
      segCursor++;
    }
  }

  // Distribute crisp HD particles across the core knot, neural curves, and quiet halo dust
  const positions = new Float32Array(particleCount * 3);
  const meta = new Float32Array(particleCount * 4);

  for (let i = 0; i < particleCount; i++) {
    const roll = rand();
    let x = 0;
    let y = 0;
    let z = 0;
    let lum = 0.5;
    let sizeScale = 0.72;
    let layerRole = 0.5;
    const pSeed = rand();

    if (roll < 0.76) {
      // Sample tightly along sculptural cognitive & neural splines
      const pIdx = Math.floor(rand() * paths.length);
      const path = paths[pIdx];
      const segs = path.samples - 1;
      const f = rand() * segs;
      const idx = Math.min(segs - 1, Math.floor(f));
      const t = f - idx;
      const a = idx * 3;
      const b = (idx + 1) * 3;
      const scatter = path.layerRole > 0.7 ? 0.011 : 0.016;
      x = path.pts[a] + (path.pts[b] - path.pts[a]) * t + (rand() - 0.5) * scatter;
      y = path.pts[a + 1] + (path.pts[b + 1] - path.pts[a + 1]) * t + (rand() - 0.5) * scatter;
      z = path.pts[a + 2] + (path.pts[b + 2] - path.pts[a + 2]) * t + (rand() - 0.5) * scatter;
      lum = Math.min(1, path.lum * (0.68 + 0.38 * rand()));
      sizeScale = 0.58 + 0.48 * path.layerRole + rand() * 0.14;
      layerRole = path.layerRole;
    } else if (roll < 0.90) {
      // Soft concentrated central core mass (higher volume without harsh orb)
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      const r = Math.pow(rand(), 1.25) * 0.26;
      x = r * Math.sin(ph) * Math.cos(th);
      y = r * Math.cos(ph) * 1.15 + 0.08;
      z = r * Math.sin(ph) * Math.sin(th) * 0.85;
      lum = 0.44 + (1 - r / 0.26) * 0.48;
      sizeScale = 0.70 + (1 - r / 0.26) * 0.34;
      layerRole = 0.92;
    } else {
      // Restrained negative-space depth motes around the silhouette
      const th = rand() * Math.PI * 2;
      const r = 0.62 + rand() * 0.46;
      x = Math.cos(th) * r;
      y = (rand() - 0.5) * 1.45;
      z = Math.sin(th) * r * 0.85;
      lum = 0.14 + 0.24 * rand();
      sizeScale = 0.44 + 0.28 * rand();
      layerRole = 0.12;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    meta[i * 4] = lum;
    meta[i * 4 + 1] = sizeScale;
    meta[i * 4 + 2] = layerRole;
    meta[i * 4 + 3] = pSeed;
  }

  return {
    particleCount,
    positions,
    meta,
    filamentSegments,
    filamentPositions,
    filamentMeta,
  };
}
