import type {
  NeuralFilamentData,
  ParticleFormation,
} from "./formationTypes";
import { createPrng, morton3D } from "./prng";

export interface ReferenceDensityField {
  readonly size: number;
  readonly data: Float32Array;
}

interface CurveSpec {
  readonly family: "cranium" | "crown" | "nexus" | "bust" | "lower";
  readonly points: Float32Array; // closed or open 3D polyline (samples * 3)
  readonly sampleCount: number;
  readonly coreWeight: number;
  readonly baseLuminance: number;
  readonly particleWeight: number;
  readonly dashFrequency: number;
  readonly scatterRadius: number;
  readonly seed: number;
}

function sampleDensityField(
  field: ReferenceDensityField | undefined,
  x: number,
  y: number
): number {
  if (!field) return 0.5;
  const u = Math.max(0, Math.min(0.999, x / 1.85 + 0.5));
  const v = Math.max(0, Math.min(0.999, 0.5 - y / 2.15));
  const gx = u * (field.size - 1);
  const gy = v * (field.size - 1);
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const x1 = Math.min(field.size - 1, x0 + 1);
  const y1 = Math.min(field.size - 1, y0 + 1);
  const tx = gx - x0;
  const ty = gy - y0;

  const s = field.size;
  const a = field.data[y0 * s + x0];
  const b = field.data[y0 * s + x1];
  const c = field.data[y1 * s + x0];
  const d = field.data[y1 * s + x1];
  return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
}

function rotatePoint(
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number
): [number, number, number] {
  // X rotation
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;
  // Y rotation
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x2 = x * cy + z1 * sy;
  const z2 = -x * sy + z1 * cy;
  // Z rotation
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const x3 = x2 * cz - y1 * sz;
  const y3 = x2 * sz + y1 * cz;
  return [x3, y3, z2];
}

function buildCurveCatalog(
  budgetScale: number,
  seed: number
): CurveSpec[] {
  const rand = createPrng(seed);
  const curves: CurveSpec[] = [];
  const scaleCount = (n: number) => Math.max(8, Math.round(n * budgetScale));

  const craniumCount = scaleCount(96);
  const crownCount = scaleCount(38);
  const nexusCount = scaleCount(34);
  const bustCount = scaleCount(78);
  const lowerCount = scaleCount(26);

  // 1. Cranial Core Loops (dense overlapping vertical/diagonal ovoid scribbles)
  for (let i = 0; i < craniumCount; i++) {
    const sampleCount = 52;
    const pts = new Float32Array(sampleCount * 3);
    const rx = 0.16 + rand() * 0.13;
    const ry = 0.23 + rand() * 0.13;
    const rz = 0.15 + rand() * 0.13;
    const ox = (rand() - 0.5) * 0.09;
    const oy = 0.45 + (rand() - 0.5) * 0.08;
    const oz = (rand() - 0.5) * 0.06;
    const rotX = (rand() - 0.5) * 0.9;
    const rotY = (rand() - 0.5) * Math.PI;
    const rotZ = (rand() - 0.5) * 0.75;
    const h1 = 0.12 + rand() * 0.1;
    const h2 = 0.06 + rand() * 0.06;
    const p1 = rand() * Math.PI * 2;
    const p2 = rand() * Math.PI * 2;
    const figure8 = rand() < 0.35 ? 1 : 0;

    for (let s = 0; s < sampleCount; s++) {
      const t = (s / (sampleCount - 1)) * Math.PI * 2;
      const wobble = 1 + h1 * Math.sin(2 * t + p1) + h2 * Math.cos(3 * t + p2);
      const lx = Math.cos(t) * rx * wobble * (figure8 ? Math.cos(t * 0.5 + 0.4) : 1);
      const ly = Math.sin(t) * ry * wobble;
      const lz = Math.sin(t + p1) * rz * 0.85;
      const [wx, wy, wz] = rotatePoint(lx, ly, lz, rotX, rotY, rotZ);
      pts[s * 3] = wx + ox;
      pts[s * 3 + 1] = wy + oy;
      pts[s * 3 + 2] = wz + oz;
    }

    const coreWeight = 0.84 + rand() * 0.16;
    curves.push({
      family: "cranium",
      points: pts,
      sampleCount,
      coreWeight,
      baseLuminance: 0.56 + rand() * 0.4,
      particleWeight: 1.25,
      dashFrequency: 0,
      scatterRadius: 0.004,
      seed: rand(),
    });
  }

  // 2. Expressive Asymmetric Crown Aura Loops (wide horizontal-sweeping cognitive aura)
  for (let i = 0; i < crownCount; i++) {
    const sampleCount = 56;
    const pts = new Float32Array(sampleCount * 3);
    const sideBias = rand() < 0.5 ? -1 : 1;
    const rx = 0.28 + rand() * 0.34;
    const ry = 0.11 + rand() * 0.16;
    const rz = 0.14 + rand() * 0.2;
    const ox = sideBias * (0.06 + rand() * 0.18);
    const oy = 0.44 + (rand() - 0.3) * 0.24;
    const oz = (rand() - 0.5) * 0.14;
    const rotX = (rand() - 0.5) * 0.65;
    const rotY = (rand() - 0.5) * 1.3;
    const rotZ = sideBias * (0.08 + rand() * 0.36);
    const p1 = rand() * Math.PI * 2;
    const h1 = 0.14 + rand() * 0.12;

    for (let s = 0; s < sampleCount; s++) {
      const t = (s / (sampleCount - 1)) * Math.PI * 2;
      const mod = 1 + h1 * Math.sin(2 * t + p1) + 0.08 * Math.cos(3 * t - p1);
      const lx = Math.cos(t) * rx * mod;
      const ly = Math.sin(t) * ry * mod;
      const lz = Math.sin(t + p1 * 0.5) * rz;
      const [wx, wy, wz] = rotatePoint(lx, ly, lz, rotX, rotY, rotZ);
      pts[s * 3] = wx + ox;
      pts[s * 3 + 1] = wy + oy;
      pts[s * 3 + 2] = wz + oz;
    }

    curves.push({
      family: "crown",
      points: pts,
      sampleCount,
      coreWeight: 0.14 + rand() * 0.24,
      baseLuminance: 0.32 + rand() * 0.34,
      particleWeight: 0.9,
      dashFrequency: 18 + rand() * 20,
      scatterRadius: 0.0012,
      seed: rand(),
    });
  }

  // 3. Throat / Neck Nexus Conduits (high-density focal intersection)
  for (let i = 0; i < nexusCount; i++) {
    const sampleCount = 48;
    const pts = new Float32Array(sampleCount * 3);
    const phase = rand() * Math.PI * 2;
    const ampX = 0.11 + rand() * 0.15;
    const ampZ = 0.1 + rand() * 0.14;
    const yTop = 0.36 + rand() * 0.14;
    const yBot = -0.18 - rand() * 0.12;
    const twist = 1.2 + rand() * 1.3;

    for (let s = 0; s < sampleCount; s++) {
      const t = (s / (sampleCount - 1)) * Math.PI * 2;
      const yNorm = Math.sin(t);
      const wy = (yTop + yBot) * 0.5 + yNorm * ((yTop - yBot) * 0.5);
      // Pinched hourglass profile around throat y ≈ 0.16
      const neckPinch = 0.42 + 0.58 * Math.min(1, Math.abs(wy - 0.16) / 0.24);
      const wx = Math.cos(t * twist + phase) * ampX * neckPinch;
      const wz = Math.sin(t * twist + phase + 0.8) * ampZ * neckPinch;
      pts[s * 3] = wx;
      pts[s * 3 + 1] = wy;
      pts[s * 3 + 2] = wz;
    }

    curves.push({
      family: "nexus",
      points: pts,
      sampleCount,
      coreWeight: 0.9 + rand() * 0.1,
      baseLuminance: 0.68 + rand() * 0.32,
      particleWeight: 1.35,
      dashFrequency: 0,
      scatterRadius: 0.0035,
      seed: rand(),
    });
  }

  // 4. Bust / Chest Volumetric Loops (sweeping shoulder-to-ribcage sculptural contours)
  for (let i = 0; i < bustCount; i++) {
    const sampleCount = 56;
    const pts = new Float32Array(sampleCount * 3);
    const rx = 0.32 + rand() * 0.38;
    const ry = 0.2 + rand() * 0.24;
    const rz = 0.16 + rand() * 0.18;
    const ox = (rand() - 0.5) * 0.12;
    const oy = -0.25 + (rand() - 0.5) * 0.22;
    const oz = (rand() - 0.5) * 0.08;
    const rotX = (rand() - 0.5) * 0.55;
    const rotY = (rand() - 0.5) * 1.0;
    const rotZ = (rand() < 0.5 ? -1 : 1) * (0.28 + rand() * 0.52);
    const p1 = rand() * Math.PI * 2;
    const h1 = 0.14 + rand() * 0.12;
    const isFigure8 = rand() < 0.32;

    for (let s = 0; s < sampleCount; s++) {
      const t = (s / (sampleCount - 1)) * Math.PI * 2;
      const mod = 1 + h1 * Math.sin(2 * t + p1);
      // Taper width slightly toward bottom of bust for natural shoulder-to-torso V-contour
      const sinT = Math.sin(t);
      const bustTaper = 0.86 + 0.18 * sinT;
      const lx = Math.cos(t) * rx * mod * bustTaper;
      const ly = (isFigure8 ? Math.sin(2 * t) * 0.78 : sinT) * ry * mod;
      const lz = Math.sin(t + p1) * rz;
      const [wx, wy, wz] = rotatePoint(lx, ly, lz, rotX, rotY, rotZ);
      pts[s * 3] = wx + ox;
      pts[s * 3 + 1] = wy + oy;
      pts[s * 3 + 2] = wz + oz;
    }

    curves.push({
      family: "bust",
      points: pts,
      sampleCount,
      coreWeight: 0.52 + rand() * 0.3,
      baseLuminance: 0.44 + rand() * 0.48,
      particleWeight: 1.2,
      dashFrequency: rand() < 0.35 ? 16 + rand() * 14 : 0,
      scatterRadius: 0.004,
      seed: rand(),
    });
  }

  // 5. Descending Lower Bust Trailing Loops
  for (let i = 0; i < lowerCount; i++) {
    const sampleCount = 52;
    const pts = new Float32Array(sampleCount * 3);
    const rx = 0.16 + rand() * 0.28;
    const ry = 0.24 + rand() * 0.26;
    const rz = 0.12 + rand() * 0.16;
    const ox = (rand() - 0.5) * 0.14;
    const oy = -0.46 - rand() * 0.14;
    const oz = (rand() - 0.5) * 0.08;
    const rotX = (rand() - 0.5) * 0.5;
    const rotY = (rand() - 0.5) * 0.9;
    const rotZ = (rand() - 0.5) * 0.55;
    const p1 = rand() * Math.PI * 2;

    for (let s = 0; s < sampleCount; s++) {
      const t = (s / (sampleCount - 1)) * Math.PI * 2;
      // Teardrop taper downward
      const taper = 0.72 + 0.28 * Math.sin(t);
      const lx = Math.cos(t) * rx * taper;
      const ly = Math.sin(t) * ry;
      const lz = Math.sin(t + p1) * rz * taper;
      const [wx, wy, wz] = rotatePoint(lx, ly, lz, rotX, rotY, rotZ);
      pts[s * 3] = wx + ox;
      pts[s * 3 + 1] = wy + oy;
      pts[s * 3 + 2] = wz + oz;
    }

    curves.push({
      family: "lower",
      points: pts,
      sampleCount,
      coreWeight: 0.1 + rand() * 0.22,
      baseLuminance: 0.26 + rand() * 0.36,
      particleWeight: 0.85,
      dashFrequency: 20 + rand() * 18,
      scatterRadius: 0.0014,
      seed: rand(),
    });
  }

  return curves;
}

/**
 * Generates both the Scene 2 particle target formation and the GPU filament lineSegments
 * from deterministic 3D neural trajectories, modulated by the reference density envelope.
 */
export function buildMindFormation(
  targetCount: number,
  filamentBudgetScale: number,
  referenceField?: ReferenceDensityField,
  seed = 4209
): { mind: ParticleFormation; filaments: NeuralFilamentData } {
  const rand = createPrng(seed);
  const curves = buildCurveCatalog(filamentBudgetScale, seed + 17);

  // Build lineSegments geometry across all curves
  let totalSegments = 0;
  for (const curve of curves) {
    totalSegments += curve.sampleCount - 1;
  }

  const linePositions = new Float32Array(totalSegments * 6);
  const lineMeta = new Float32Array(totalSegments * 8);
  let segOffset = 0;

  for (const curve of curves) {
    const pts = curve.points;
    const count = curve.sampleCount;
    for (let s = 0; s < count - 1; s++) {
      const p0 = s * 3;
      const p1 = (s + 1) * 3;
      const v0 = segOffset * 6;
      const m0 = segOffset * 8;

      const x0 = pts[p0];
      const y0 = pts[p0 + 1];
      const z0 = pts[p0 + 2];
      const x1 = pts[p1];
      const y1 = pts[p1 + 1];
      const z1 = pts[p1 + 2];

      linePositions[v0] = x0;
      linePositions[v0 + 1] = y0;
      linePositions[v0 + 2] = z0;
      linePositions[v0 + 3] = x1;
      linePositions[v0 + 4] = y1;
      linePositions[v0 + 5] = z1;

      const d0 = sampleDensityField(referenceField, x0, y0);
      const d1 = sampleDensityField(referenceField, x1, y1);
      const u0 = s / (count - 1);
      const u1 = (s + 1) / (count - 1);

      lineMeta[m0] = Math.min(1, curve.baseLuminance * (0.65 + 0.55 * d0));
      lineMeta[m0 + 1] = curve.coreWeight;
      lineMeta[m0 + 2] = u0;
      lineMeta[m0 + 3] = curve.seed;

      lineMeta[m0 + 4] = Math.min(1, curve.baseLuminance * (0.65 + 0.55 * d1));
      lineMeta[m0 + 5] = curve.coreWeight;
      lineMeta[m0 + 6] = u1;
      lineMeta[m0 + 7] = curve.seed;

      segOffset++;
    }
  }

  // Distribute targetCount particles strictly along the 3D spline paths
  let weightSum = 0;
  for (const c of curves) weightSum += c.particleWeight;

  const rawPos = new Float32Array(targetCount * 3);
  const rawMeta = new Float32Array(targetCount * 4);
  const mortonCodes = new Uint32Array(targetCount);
  const order = new Uint32Array(targetCount);

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  let cursor = 0;
  for (let cIdx = 0; cIdx < curves.length; cIdx++) {
    const curve = curves[cIdx];
    const isLast = cIdx === curves.length - 1;
    const countForCurve = isLast
      ? targetCount - cursor
      : Math.min(
          targetCount - cursor,
          Math.max(1, Math.round((curve.particleWeight / weightSum) * targetCount))
        );

    const pts = curve.points;
    const segs = curve.sampleCount - 1;

    for (let k = 0; k < countForCurve && cursor < targetCount; k++) {
      // Stratified progression along curve, with optional dashed clustering
      let u = (k + rand()) / countForCurve;
      if (curve.dashFrequency > 0) {
        const dash = Math.sin(u * curve.dashFrequency * Math.PI * 2);
        if (dash < -0.35 && rand() < 0.72) {
          u = (u + 0.5 / curve.dashFrequency) % 1;
        }
      }

      const fSeg = u * segs;
      const seg = Math.min(segs - 1, Math.floor(fSeg));
      const local = fSeg - seg;

      const a = seg * 3;
      const b = (seg + 1) * 3;

      const px =
        pts[a] + (pts[b] - pts[a]) * local + (rand() - 0.5) * curve.scatterRadius;
      const py =
        pts[a + 1] +
        (pts[b + 1] - pts[a + 1]) * local +
        (rand() - 0.5) * curve.scatterRadius;
      const pz =
        pts[a + 2] +
        (pts[b + 2] - pts[a + 2]) * local +
        (rand() - 0.5) * curve.scatterRadius;

      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
      if (pz < minZ) minZ = pz;
      if (pz > maxZ) maxZ = pz;

      const d = sampleDensityField(referenceField, px, py);
      const lum = Math.min(
        1,
        Math.max(0.14, curve.baseLuminance * (0.64 + 0.56 * d) + (rand() - 0.5) * 0.12)
      );

      const p3 = cursor * 3;
      rawPos[p3] = px;
      rawPos[p3 + 1] = py;
      rawPos[p3 + 2] = pz;

      const p4 = cursor * 4;
      rawMeta[p4] = lum;
      rawMeta[p4 + 1] = 0.62 + 0.45 * curve.coreWeight + rand() * 0.18;
      rawMeta[p4 + 2] = curve.coreWeight;
      rawMeta[p4 + 3] = u;

      order[cursor] = cursor;
      cursor++;
    }
  }

  const xSpan = Math.max(0.01, maxX - minX);
  const ySpan = Math.max(0.01, maxY - minY);
  const zSpan = Math.max(0.01, maxZ - minZ);

  for (let i = 0; i < targetCount; i++) {
    const p3 = i * 3;
    mortonCodes[i] = morton3D(
      (rawPos[p3] - minX) / xSpan,
      (rawPos[p3 + 1] - minY) / ySpan,
      (rawPos[p3 + 2] - minZ) / zSpan
    );
  }

  order.sort((a, b) => mortonCodes[a] - mortonCodes[b]);

  const positions = new Float32Array(targetCount * 3);
  const meta = new Float32Array(targetCount * 4);
  for (let i = 0; i < targetCount; i++) {
    const src = order[i];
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

  const worldWidth = maxX - minX;
  const worldHeight = maxY - minY;

  return {
    mind: {
      id: "the-mind",
      count: targetCount,
      aspect: worldWidth / Math.max(0.01, worldHeight),
      worldWidth,
      worldHeight,
      positions,
      meta,
    },
    filaments: {
      segmentCount: totalSegments,
      positions: linePositions,
      meta: lineMeta,
    },
  };
}
