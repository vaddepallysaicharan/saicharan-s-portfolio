import type { ParticleFormation } from "./formationTypes";
import { createPrng, morton3D } from "./prng";

export interface RawPortraitPixels {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

const WORLD_WIDTH = 3.2;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Samples a portrait ImageData buffer into a deterministic 3D silver-white particle formation.
 * Pure CPU math (no DOM dependency) so it can run inside a Web Worker off the main thread.
 */
export function samplePortraitPixels(
  { width, height, data }: RawPortraitPixels,
  targetCount: number,
  seed = 1703
): ParticleFormation {
  const pixelCount = width * height;
  const luminance = new Float32Array(pixelCount);
  const stride = width + 1;
  const integral = new Float64Array(stride * (height + 1));

  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    const rowOffset = y * width;
    const intRow = (y + 1) * stride;
    const prevIntRow = y * stride;
    for (let x = 0; x < width; x++) {
      const p = rowOffset + x;
      const idx = p * 4;
      const alpha = data[idx + 3] / 255;
      const lum =
        ((0.2126 * data[idx] + 0.7152 * data[idx + 1] + 0.0722 * data[idx + 2]) / 255) * alpha;
      luminance[p] = lum;
      rowSum += lum;
      integral[intRow + x + 1] = rowSum + integral[prevIntRow + x + 1];
    }
  }

  const boxMean = (x: number, y: number, radius: number): number => {
    const l = Math.max(0, x - radius);
    const r = Math.min(width, x + radius + 1);
    const t = Math.max(0, y - radius);
    const b = Math.min(height, y + radius + 1);
    const area = (r - l) * (b - t);
    if (area <= 0) return 0;
    return (
      (integral[b * stride + r] -
        integral[t * stride + r] -
        integral[b * stride + l] +
        integral[t * stride + l]) /
      area
    );
  };

  const cdf = new Float64Array(pixelCount);
  const ridges = new Float32Array(pixelCount);
  let totalWeight = 0;

  for (let p = 0; p < pixelCount; p++) {
    const lum = luminance[p];
    const x = p % width;
    const y = (p - x) / width;
    const fineMean = boxMean(x, y, 2);
    const ridge = Math.max(0, lum - fineMean);
    ridges[p] = ridge;

    const signal = Math.max(0, lum - 0.022);
    if (signal > 0) {
      totalWeight += Math.pow(signal, 0.85) + Math.min(signal, ridge) * 1.45;
    }
    cdf[p] = totalWeight;
  }

  if (totalWeight <= 0) {
    throw new Error("Portrait image contains no visible foreground pixels.");
  }

  const rand = createPrng(seed);
  const aspect = width / height;
  const worldHeight = WORLD_WIDTH / aspect;
  const scale = WORLD_WIDTH / width;
  const broadRadius = Math.max(3, Math.round(height * 0.024));

  const rawPos = new Float32Array(targetCount * 3);
  const rawMeta = new Float32Array(targetCount * 4);
  const mortonCodes = new Uint32Array(targetCount);
  const order = new Uint32Array(targetCount);

  let minZ = Infinity;
  let maxZ = -Infinity;

  for (let i = 0, p = 0; i < targetCount; i++) {
    const target = (totalWeight * (i + rand())) / targetCount;
    while (p < pixelCount - 1 && cdf[p] <= target) p++;

    const x = p % width;
    const y = (p - x) / width;
    const lum = luminance[p];
    const ridge = ridges[p];
    const broad = boxMean(x, y, broadRadius);

    let dx = 0;
    let dy = 0;
    let escapeAmount = 0;

    // Gentle outward silhouette particle escape along crisp rim edges
    if (broad < 0.095 && lum > broad * 1.85 && rand() < 0.075) {
      const gx =
        boxMean(Math.min(width - 1, x + broadRadius), y, broadRadius) -
        boxMean(Math.max(0, x - broadRadius), y, broadRadius);
      const gy =
        boxMean(x, Math.min(height - 1, y + broadRadius), broadRadius) -
        boxMean(x, Math.max(0, y - broadRadius), broadRadius);
      const gradMag = Math.max(0.025, Math.hypot(gx, gy));
      const dist = (Math.pow(rand(), 2.1) * broadRadius * 2.1) / gradMag;
      dx = -gx * dist;
      dy = -gy * dist;
      escapeAmount = 0.25 + rand() * 0.75;
    }

    const wx = (x + (rand() - 0.5) + dx - width * 0.5) * scale;
    const wy = (height * 0.5 - (y + (rand() - 0.5) + dy)) * scale;

    // Anatomical ellipsoidal depth prior + local contour relief
    const nx = wx / 0.85;
    const ny = (wy - 0.08) / 0.85;
    const headProfile = Math.max(0, 1 - (nx * nx * 1.12 + ny * ny * 0.74));
    const headDepth = Math.pow(headProfile, 0.75) * 0.34;
    const shoulderMask = smoothstep(-0.18, -0.82, wy);
    const collarDepth = Math.exp(-wx * wx * 0.85) * 0.17 * shoulderMask;
    const relief = 0.075 * Math.sqrt(broad) + 0.04 * ridge + (rand() - 0.5) * 0.012;
    const escapeBack = escapeAmount * (0.04 + rand() * 0.08);
    const wz = headDepth + collarDepth + relief - escapeBack - 0.14;

    if (wz < minZ) minZ = wz;
    if (wz > maxZ) maxZ = wz;

    const p3 = i * 3;
    rawPos[p3] = wx;
    rawPos[p3 + 1] = wy;
    rawPos[p3 + 2] = wz;

    const p4 = i * 4;
    const tone = Math.min(1, 0.14 + 0.86 * Math.pow(lum, 0.78) + 0.14 * ridge);
    const pSeed = rand();
    rawMeta[p4] = escapeAmount > 0 ? tone * (0.45 + 0.35 * (1 - escapeAmount)) : tone;
    rawMeta[p4 + 1] =
      escapeAmount > 0
        ? 0.58 + rand() * 0.28
        : 0.74 + 0.48 * Math.pow(lum, 0.9) + 0.22 * ridge;
    rawMeta[p4 + 2] = escapeAmount;

    // Smooth, overlapping anatomical formation hierarchy (0..1) using continuous radial/elliptical fields
    // so facial regions coalesce organically with zero hard rectangular boundaries:
    // silhouette/hair -> cheeks/nose -> eyes -> mouth -> neck/shoulders -> escaping details
    const crownDist = Math.hypot(wx / 0.62, (wy - 0.16) / 0.68);
    const leftEye = Math.exp(-(((wx + 0.23) ** 2) / 0.032 + ((wy - 0.15) ** 2) / 0.018));
    const rightEye = Math.exp(-(((wx - 0.23) ** 2) / 0.032 + ((wy - 0.15) ** 2) / 0.018));
    const mouthRegion = Math.exp(-((wx ** 2) / 0.042 + ((wy + 0.14) ** 2) / 0.022));
    const shoulderBlend = smoothstep(-0.14, -0.72, wy);
    const rimBias = broad < 0.16 && wy > -0.22 ? (0.16 - broad) / 0.16 : 0;

    let hierarchy = 0.28 + 0.14 * Math.max(0, 1 - crownDist * 0.65);
    hierarchy -= 0.18 * rimBias;
    hierarchy -= 0.1 * smoothstep(0.24, 0.68, wy);
    hierarchy += 0.14 * Math.max(leftEye, rightEye);
    hierarchy += 0.2 * mouthRegion;
    hierarchy += 0.34 * shoulderBlend;
    if (escapeAmount > 0) {
      hierarchy = 0.82 + 0.12 * escapeAmount;
    }
    rawMeta[p4 + 3] = Math.max(0, Math.min(1, hierarchy + (pSeed - 0.5) * 0.24));

    order[i] = i;
  }

  const zSpan = Math.max(0.001, maxZ - minZ);
  for (let i = 0; i < targetCount; i++) {
    const p3 = i * 3;
    const normX = (rawPos[p3] + WORLD_WIDTH * 0.55) / (WORLD_WIDTH * 1.1);
    const normY = (rawPos[p3 + 1] + worldHeight * 0.55) / (worldHeight * 1.1);
    const normZ = (rawPos[p3 + 2] - minZ) / zSpan;
    mortonCodes[i] = morton3D(normX, normY, normZ);
  }

  order.sort((a, b) => mortonCodes[a] - mortonCodes[b]);

  const positions = new Float32Array(targetCount * 3);
  const meta = new Float32Array(targetCount * 4);
  const shardPivots = new Float32Array(targetCount * 3);
  const shardMeta = new Float32Array(targetCount * 4);

  // 28 deterministic anatomical Voronoi seeds for chiseled 3D sculptural fracture
  const SHARD_SEEDS: readonly [number, number, number, number][] = [
    [-0.36, 0.56, 0.08, 0.12],
    [0.0, 0.64, 0.14, 0.24],
    [0.38, 0.54, 0.08, 0.36],
    [-0.48, 0.32, 0.04, 0.48],
    [0.48, 0.30, 0.04, 0.60],
    [-0.22, 0.38, 0.18, 0.72],
    [0.22, 0.38, 0.18, 0.84],
    [-0.18, 0.22, 0.24, 0.15],
    [0.18, 0.22, 0.24, 0.29],
    [-0.26, 0.10, 0.22, 0.43],
    [0.26, 0.10, 0.22, 0.57],
    [0.0, 0.12, 0.29, 0.71],
    [-0.22, -0.04, 0.23, 0.85],
    [0.22, -0.04, 0.23, 0.19],
    [0.0, -0.10, 0.27, 0.33],
    [-0.34, -0.16, 0.14, 0.47],
    [0.34, -0.16, 0.14, 0.61],
    [0.0, -0.26, 0.22, 0.75],
    [-0.18, -0.32, 0.14, 0.89],
    [0.18, -0.32, 0.14, 0.22],
    [0.0, -0.46, 0.12, 0.38],
    [-0.28, -0.48, 0.08, 0.52],
    [0.28, -0.48, 0.08, 0.66],
    [-0.56, -0.60, 0.02, 0.79],
    [0.56, -0.60, 0.02, 0.93],
    [-0.98, -0.74, -0.06, 0.41],
    [0.98, -0.74, -0.06, 0.55],
    [0.0, -0.72, 0.04, 0.68],
  ];

  for (let i = 0; i < targetCount; i++) {
    const src = order[i];
    const s3 = src * 3;
    const d3 = i * 3;
    const px = rawPos[s3];
    const py = rawPos[s3 + 1];
    const pz = rawPos[s3 + 2];
    positions[d3] = px;
    positions[d3 + 1] = py;
    positions[d3 + 2] = pz;

    const s4 = src * 4;
    const d4 = i * 4;
    meta[d4] = rawMeta[s4];
    meta[d4 + 1] = rawMeta[s4 + 1];
    meta[d4 + 2] = rawMeta[s4 + 2];
    meta[d4 + 3] = rawMeta[s4 + 3];

    // Assign chiseled Voronoi fragment with subtle faceted edge irregularity
    const edgeNoise = (rawMeta[s4 + 3] - 0.5) * 0.024;
    let bestIdx = 0;
    let bestD2 = Infinity;
    let secondD2 = Infinity;

    for (let k = 0; k < SHARD_SEEDS.length; k++) {
      const [sx, sy, sz] = SHARD_SEEDS[k];
      const dx = px - sx + edgeNoise;
      const dy = py - sy - edgeNoise * 0.7;
      const dz = (pz - sz) * 0.6;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < bestD2) {
        secondD2 = bestD2;
        bestD2 = d2;
        bestIdx = k;
      } else if (d2 < secondD2) {
        secondD2 = d2;
      }
    }

    const chosen = SHARD_SEEDS[bestIdx];
    shardPivots[d3] = chosen[0];
    shardPivots[d3 + 1] = chosen[1];
    shardPivots[d3 + 2] = chosen[2];

    const crackWidth = Math.sqrt(secondD2) - Math.sqrt(bestD2);
    const crackProximity = Math.max(0, Math.min(1, 1 - crackWidth / 0.055));
    const shardRadius = Math.hypot(chosen[0], chosen[1] - 0.06);
    const shardDelay = Math.max(0, Math.min(1, 0.58 - shardRadius * 0.42 + chosen[3] * 0.24));

    shardMeta[d4] = chosen[3];
    shardMeta[d4 + 1] = crackProximity;
    shardMeta[d4 + 2] = shardDelay;
    shardMeta[d4 + 3] = bestIdx / SHARD_SEEDS.length;
  }

  return {
    id: "portrait-emergence",
    count: targetCount,
    aspect,
    worldWidth: WORLD_WIDTH,
    worldHeight,
    positions,
    meta,
    shardPivots,
    shardMeta,
  };
}
