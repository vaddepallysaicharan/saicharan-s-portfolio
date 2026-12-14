import { createPrng } from "./prng";

export interface AboutSculptureData {
  readonly particleCount: number;
  /** Interleaved XYZ (length = particleCount * 3). */
  readonly positions: Float32Array;
  /**
   * Per-particle metadata (length = particleCount * 4):
   * [0] luminance (0..1 silver-white)
   * [1] sizeScale
   * [2] role (0.0..0.64 = concentric vortex rings & threads, 0.68..1.0 = steady human bust anatomy)
   * [3] seed (0..1)
   */
  readonly meta: Float32Array;
  readonly filamentSegments: number;
  /** Paired line-segment XYZ vertices (length = filamentSegments * 6). */
  readonly filamentPositions: Float32Array;
  /** Per-vertex metadata [lum, role, arcU, seed] (length = filamentSegments * 8). */
  readonly filamentMeta: Float32Array;
}

const HEAD_CENTER_Y = 0.35;
const HEAD_CENTER_Z = -0.04;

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

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Evaluates a continuous 3D anatomical surface point on the human bust (head, neck, shoulders).
 * Designed with dark, mysterious inner face tone + crisper luminous rims, jawline, nose bridge,
 * cheekbones, and shoulder contours matching the Human-Consciousness Vortex artistic direction.
 */
function sampleHumanBustPoint(
  rand: () => number,
  biasContour: boolean
): { x: number; y: number; z: number; lum: number; size: number; role: number } {
  const region = rand();
  let x = 0;
  let y = 0;
  let z = 0;
  let lum = 0.55;
  let size = 0.72;
  let role = 0.85;

  if (region < 0.56) {
    // 1. Head & Cranium (y = 0.05..0.68, centered around y = 0.36)
    const uY = rand(); // 0 = chin base, 1 = vertex of crown
    y = 0.05 + uY * 0.63;
    const ny = (y - 0.36) / 0.315; // -1..1

    // Cranial width profile: narrow chin -> flared cheekbones/parietal -> domed top
    const jawTaper = smoothstep(-0.98, -0.18, ny);
    const crownTaper = Math.sqrt(Math.max(0.04, 1 - ny * ny * 0.92));
    const rx = (0.135 + 0.125 * jawTaper) * crownTaper;
    const rz = (0.155 + 0.105 * jawTaper) * crownTaper;

    // Slight bias toward silhouette rims & orbital contour edges for eerie dark-face readability
    let theta = (rand() - 0.5) * Math.PI * 2;
    if (biasContour && rand() < 0.62) {
      theta = (rand() < 0.5 ? 1 : -1) * (Math.PI * 0.42 + (rand() - 0.5) * 0.55);
    }

    const frontMask = clamp(Math.cos(theta), 0, 1);
    const noseBump =
      frontMask *
      Math.exp(-Math.pow((y - 0.31) / 0.085, 2)) *
      Math.exp(-Math.pow(Math.sin(theta) / 0.16, 2)) *
      0.038;
    const browRidge =
      frontMask *
      Math.exp(-Math.pow((y - 0.42) / 0.045, 2)) *
      0.016;
    const orbitHollow =
      frontMask *
      Math.exp(-Math.pow((y - 0.36) / 0.05, 2)) *
      Math.exp(-Math.pow((Math.abs(Math.sin(theta)) - 0.34) / 0.16, 2)) *
      -0.022;

    const rScale = 0.96 + rand() * 0.06;
    x = Math.sin(theta) * rx * rScale;
    z = Math.cos(theta) * rz * rScale + noseBump + browRidge + orbitHollow + HEAD_CENTER_Z;

    // Silhouette rim highlight + serene shadowed inner face cavity
    const rim = Math.pow(1 - Math.abs(Math.cos(theta)), 1.55);
    const crownGlow = smoothstep(0.38, 0.96, ny) * 0.28;
    const jawRim =
      Math.exp(-Math.pow((y - 0.12) / 0.075, 2)) * (0.28 + 0.35 * Math.abs(Math.sin(theta)));
    const featureLight = (noseBump * 7.5 + browRidge * 9.0) * 0.42;

    lum = clamp(0.14 + rim * 0.68 + crownGlow + jawRim + featureLight + rand() * 0.16, 0.10, 0.96);
    size = 0.58 + rim * 0.36 + rand() * 0.25;
    role = 0.90;
  } else if (region < 0.72) {
    // 2. Sculpted Neck (y = -0.14..0.11)
    const t = rand();
    y = -0.14 + t * 0.25;
    const baseR = 0.112 + (1 - t) * 0.024;
    const theta = (rand() - 0.5) * Math.PI * 2;
    x = Math.sin(theta) * baseR * (0.94 + rand() * 0.08);
    z = Math.cos(theta) * baseR * 0.98 + HEAD_CENTER_Z - 0.015;

    const rim = Math.pow(1 - Math.abs(Math.cos(theta)), 1.4);
    const sternoLine =
      Math.exp(-Math.pow((Math.abs(Math.sin(theta)) - 0.48) / 0.22, 2)) * 0.22;
    lum = clamp(0.14 + rim * 0.58 + sternoLine + rand() * 0.14, 0.10, 0.86);
    size = 0.56 + rim * 0.28 + rand() * 0.22;
    role = 0.86;
  } else {
    // 3. Shoulders, Clavicle Ridge & Upper Torso (y = -0.62..-0.12)
    const uX = (rand() - 0.5) * 2; // -1..1 across shoulders
    const shoulderSpan = 0.68;
    const absX = Math.abs(uX);
    x = uX * shoulderSpan;

    // Anatomical shoulder drop from neck base down into broad trapezius slope
    const slopeTop = -0.12 - Math.pow(absX, 1.38) * 0.24;
    const chestDrop = smoothstep(0.0, 0.95, rand());
    y = slopeTop - chestDrop * (0.48 - absX * 0.14);

    // Rounded shoulder deltoid + torso front-back depth
    const torsoDepth = Math.sqrt(Math.max(0.04, 1 - absX * absX * 0.88)) * 0.18;
    const sideAngle = (rand() - 0.5) * Math.PI * 2;
    z = Math.cos(sideAngle) * torsoDepth + HEAD_CENTER_Z;

    // Crisp illuminated shoulder ridge + collarbones + soft fade toward lower bottom cut
    const onShoulderRidge = Math.exp(-Math.pow((y - slopeTop) / 0.048, 2));
    const onClavicle =
      Math.cos(sideAngle) > 0.2 &&
      Math.exp(-Math.pow((y + 0.17 - absX * 0.05) / 0.032, 2)) > 0.45
        ? 0.26
        : 0;
    const rimSide = Math.pow(absX, 1.2) * 0.42 + Math.pow(1 - Math.abs(Math.cos(sideAngle)), 1.6) * 0.35;
    const bottomFade = smoothstep(-0.70, -0.40, y);

    lum = clamp(
      (0.12 + onShoulderRidge * 0.56 + onClavicle + rimSide + rand() * 0.14) * bottomFade,
      0.04,
      0.90
    );
    size = (0.54 + onShoulderRidge * 0.30 + rand() * 0.22) * (0.65 + 0.35 * bottomFade);
    role = 0.78;
  }

  return { x, y, z, lum, size, role };
}

interface VortexThread {
  readonly pts: Float32Array;
  readonly samples: number;
  readonly lum: number;
  readonly role: number;
  readonly seed: number;
}

/**
 * Generates the Task 19 Human-Consciousness Vortex artwork:
 * - Sculpted 3D human head, neck & shoulder bust silhouette (with dark mysterious interior contrast)
 * - Deep layered concentric vortex & fine orbital filament paths centered around the head
 * - Pure monochromatic white & silver palette with coordinated internal orbital life
 */
export function buildAboutSculpture(
  particleCount: number,
  isMobile: boolean,
  seed = 1901,
  reference?: ImageData
): AboutSculptureData {
  const rand = createPrng(seed);
  const threads: VortexThread[] = [];

  const pushThread = (
    samples: number,
    lum: number,
    role: number,
    fn: (u: number) => [number, number, number]
  ) => {
    const pts = new Float32Array(samples * 3);
    for (let s = 0; s < samples; s++) {
      const u = s / (samples - 1);
      const [px, py, pz] = fn(u);
      pts[s * 3] = px;
      pts[s * 3 + 1] = py;
      pts[s * 3 + 2] = pz;
    }
    threads.push({ pts, samples, lum, role, seed: rand() });
  };

  // 1. Concentric Layered Circular Vortex Rings & Sweeping Orbital Threads centered on the Cranium
  const ringCount = isMobile ? 23 : 39;
  for (let i = 0; i < ringCount; i++) {
    const tier = i / Math.max(1, ringCount - 1); // 0 = tightest inner cranial vortex -> 1 = wide outer aura
    const baseR = 0.21 + Math.pow(tier, 1.08) * 0.50 + (rand() - 0.5) * 0.035;
    const zTunnel = -0.02 - tier * 0.42 + (rand() - 0.5) * 0.14;
    const tiltX = (rand() - 0.5) * (0.28 + tier * 0.22);
    const tiltY = (rand() - 0.5) * (0.34 + tier * 0.25);
    const tiltZ = (rand() - 0.5) * 0.22;
    const ecc = 0.94 + rand() * 0.14;
    const arcSpan = rand() < 0.72 ? Math.PI * 2 : Math.PI * (0.85 + rand() * 1.15);
    const arcOffset = rand() * Math.PI * 2;
    const harmonicAmp = 0.008 + rand() * 0.018;
    const harmonicFreq = 2 + (i % 4);
    const ringRole = clamp(tier * 0.62, 0.02, 0.62); // strictly < 0.65 so shader orbits these threads around head
    const lum = clamp(0.44 - tier * 0.26 + (rand() - 0.5) * 0.18, 0.18, 0.92);

    pushThread(isMobile ? 34 : 46, lum, ringRole, (u) => {
      const a = arcOffset + u * arcSpan;
      const r = baseR * (1 + harmonicAmp * Math.sin(a * harmonicFreq + i * 0.7));
      const [rx, ry, rz] = rotate3D(
        Math.cos(a) * r * ecc,
        Math.sin(a) * r,
        Math.sin(a * 2 + i) * 0.035,
        tiltX,
        tiltY,
        tiltZ
      );
      return [rx, HEAD_CENTER_Y + ry, zTunnel + rz];
    });
  }

  // 2. Cranial Surface Contour Swirls wrapping softly around hairline, jaw & collar
  const contourThreads = isMobile ? 14 : 24;
  for (let i = 0; i < contourThreads; i++) {
    const startAngle = rand() * Math.PI * 2;
    const ySpan = 0.14 + (i / contourThreads) * 0.46;
    const rBand = 0.22 + Math.sin((ySpan / 0.6) * Math.PI) * 0.06;
    pushThread(26, 0.42 + rand() * 0.34, 0.84, (u) => {
      const a = startAngle + (u - 0.5) * Math.PI * 1.35;
      const y = 0.12 + ySpan + Math.sin(u * Math.PI * 2 + i) * 0.024;
      const rad = rBand * (1 - 0.12 * Math.abs(u - 0.5));
      return [
        Math.sin(a) * rad,
        y,
        Math.cos(a) * rad * 0.96 + HEAD_CENTER_Z,
      ];
    });
  }

  // Oblique latitude bands follow the collar, shoulder caps and tapered lower chest.
  const bodyBands = isMobile ? 32 : 58;
  for (let i = 0; i < bodyBands; i++) {
    const t = i / (bodyBands - 1);
    const phase = rand() * Math.PI * 2;
    const radius = 0.15 + 0.48 * Math.sin(Math.PI * Math.pow(t, 0.84));
    pushThread(64, 0.35 + 0.32 * Math.sin(t * Math.PI), 0.82, (u) => {
      const a = phase + u * Math.PI * 2;
      return [radius * Math.cos(a),
        0.03 - t * 0.94 + 0.09 * Math.sin(2 * a + phase) + 0.1 * Math.cos(a),
        0.27 * Math.sin(a) - 0.05];
    });
  }

  // Build filament line segments
  let filamentSegments = 0;
  for (const t of threads) {
    filamentSegments += t.samples - 1;
  }

  const filamentPositions = new Float32Array(filamentSegments * 6);
  const filamentMeta = new Float32Array(filamentSegments * 8);
  let segCursor = 0;

  for (const t of threads) {
    const segs = t.samples - 1;
    for (let s = 0; s < segs; s++) {
      const a = s * 3;
      const b = (s + 1) * 3;
      const v0 = segCursor * 6;
      filamentPositions[v0] = t.pts[a];
      filamentPositions[v0 + 1] = t.pts[a + 1];
      filamentPositions[v0 + 2] = t.pts[a + 2];
      filamentPositions[v0 + 3] = t.pts[b];
      filamentPositions[v0 + 4] = t.pts[b + 1];
      filamentPositions[v0 + 5] = t.pts[b + 2];

      const u0 = s / segs;
      const u1 = (s + 1) / segs;
      const m0 = segCursor * 8;
      filamentMeta[m0] = t.lum;
      filamentMeta[m0 + 1] = t.role;
      filamentMeta[m0 + 2] = u0;
      filamentMeta[m0 + 3] = t.seed;

      filamentMeta[m0 + 4] = t.lum;
      filamentMeta[m0 + 5] = t.role;
      filamentMeta[m0 + 6] = u1;
      filamentMeta[m0 + 7] = t.seed;
      segCursor++;
    }
  }

  // Distribute crisp HD particles across Human Bust anatomy (46%) & Concentric Vortex (54%)
  const positions = new Float32Array(particleCount * 3);
  const meta = new Float32Array(particleCount * 4);

  // A luminance integral lets each thread in the supplied photograph contribute
  // in proportion to its brightness. Sampling is bounded even on pure black.
  const weights = new Float64Array(reference ? reference.width * reference.height : 0);
  let totalWeight = 0;
  if (reference) {
    for (let i = 0; i < weights.length; i++) {
      totalWeight += Math.pow(Math.max(0, reference.data[i * 4] - 10), 1.25);
      weights[i] = totalWeight;
    }
  }

  for (let i = 0; i < particleCount; i++) {
    const roll = rand();
    let x = 0;
    let y = 0;
    let z = 0;
    let lum = 0.55;
    let sizeScale = 0.72;
    let role = 0.5;
    const pSeed = rand();

    if (reference && totalWeight && roll < 0.74) {
      const threshold = rand() * totalWeight;
      let lo = 0, hi = weights.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (weights[mid] <= threshold) lo = mid + 1;
        else hi = mid;
      }
      x = ((lo % reference.width + rand()) / reference.width - 0.5) * 2.26;
      y = (0.5 - (Math.floor(lo / reference.width) + rand()) / reference.height) * 2.26;
      const radius = y > 0.04 ? 0.34 : 0.65;
      z = 0.24 * Math.sqrt(Math.max(0, 1 - (x / radius) ** 2)) + 0.035 * Math.sin(y * 27 + x * 9);
      lum = 0.45 + 0.55 * Math.sqrt(reference.data[lo * 4] / 255);
      sizeScale = 0.95 + rand() * 0.38;
      role = 0.88;
    } else if (roll < 0.81) {
      // Sculpted human head, neck & shoulders bust surface (anatomically anchored)
      const pt = sampleHumanBustPoint(rand, roll < 0.24);
      x = pt.x;
      y = pt.y;
      z = pt.z;
      lum = pt.lum;
      sizeScale = pt.size;
      role = pt.role;
    } else if (roll < 0.93) {
      // Flowing particles tracing concentric vortex rings around the cranial core
      const idx = Math.floor(rand() * threads.length);
      const t = threads[idx] ?? threads[0];
      const seg = Math.floor(rand() * (t.samples - 1));
      const frac = rand();
      const i0 = seg * 3;
      const i1 = (seg + 1) * 3;
      const spread = (rand() - 0.5) * (0.012 + (1 - t.role) * 0.008);
      x = t.pts[i0] + (t.pts[i1] - t.pts[i0]) * frac + spread;
      y = t.pts[i0 + 1] + (t.pts[i1 + 1] - t.pts[i0 + 1]) * frac + spread;
      z = t.pts[i0 + 2] + (t.pts[i1 + 2] - t.pts[i0 + 2]) * frac + (rand() - 0.5) * 0.014;
      lum = clamp(t.lum * (0.78 + rand() * 0.42), 0.16, 0.98);
      sizeScale = 0.48 + rand() * 0.56 + (t.role < 0.18 ? 0.2 : 0);
      role = t.role;
    } else {
      // Delicate spiraling consciousness sparks drifting near outer corona
      const a = rand() * Math.PI * 2;
      const r = 0.34 + rand() * 0.78;
      x = Math.cos(a) * r;
      y = HEAD_CENTER_Y + Math.sin(a) * r * 0.92;
      z = -0.18 - rand() * 0.48;
      lum = 0.14 + rand() * 0.26;
      sizeScale = 0.42 + rand() * 0.36;
      role = clamp((r - 0.28) * 0.55, 0.04, 0.62);
    }

    const p3 = i * 3;
    positions[p3] = x;
    positions[p3 + 1] = y;
    positions[p3 + 2] = z;

    const p4 = i * 4;
    meta[p4] = lum;
    meta[p4 + 1] = sizeScale;
    meta[p4 + 2] = role;
    meta[p4 + 3] = pSeed;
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
