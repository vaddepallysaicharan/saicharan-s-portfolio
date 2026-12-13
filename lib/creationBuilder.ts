import type { NeuralFilamentData, ParticleFormation } from "./formationTypes";
import { createPrng } from "./prng";

interface ArchSpline {
  readonly points: Float32Array;
  readonly sampleCount: number;
  readonly buildOrder: number;
  readonly moduleRole: number;
  readonly lum: number;
  readonly seed: number;
}

interface SculptManifold {
  readonly moduleRole: number;
  readonly buildOrderBase: number;
  readonly quadrant: "center" | "left" | "lowerRight" | "upperRight";
  readonly sample: (
    u: number,
    v: number,
    jitter: () => number
  ) => { x: number; y: number; z: number; lum: number; sizeScale: number };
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

function buildSculptureCatalog(seed: number): {
  splines: ArchSpline[];
  manifolds: SculptManifold[];
} {
  const rand = createPrng(seed);
  const splines: ArchSpline[] = [];
  const manifolds: SculptManifold[] = [];

  const pushCurve = (
    sampleCount: number,
    buildOrder: number,
    moduleRole: number,
    lum: number,
    fn: (u: number) => [number, number, number]
  ) => {
    const pts = new Float32Array(sampleCount * 3);
    for (let s = 0; s < sampleCount; s++) {
      const u = s / (sampleCount - 1);
      const [x, y, z] = fn(u);
      pts[s * 3] = x;
      pts[s * 3 + 1] = y;
      pts[s * 3 + 2] = z;
    }
    splines.push({
      points: pts,
      sampleCount,
      buildOrder,
      moduleRole,
      lum,
      seed: rand(),
    });
  };

  // =========================================================================
  // 1. Central Flowing Helix-Sail Core (moduleRole 0.08..0.30)
  //    Layered double-curved sweeping ribbons + stippled radial terraces.
  // =========================================================================
  const sailConfigs = [
    { az0: 0.2, twist: 2.35, width: 0.24, height: 1.62, rBase: 0.34, bo: 0.08 },
    { az0: 2.25, twist: 2.15, width: 0.22, height: 1.50, rBase: 0.31, bo: 0.16 },
    { az0: 4.35, twist: 2.45, width: 0.20, height: 1.38, rBase: 0.28, bo: 0.24 },
  ];

  for (let sIdx = 0; sIdx < sailConfigs.length; sIdx++) {
    const cfg = sailConfigs[sIdx];
    const evalSail = (u: number, v: number): [number, number, number] => {
      // v in [-1..1] across ribbon width; u in [0..1] vertically along spiral sail
      const taper = Math.sin(u * Math.PI);
      const y = -0.62 + u * cfg.height + v * 0.055 * (0.4 + taper);
      const pinch = 0.42 + 0.58 * Math.pow(Math.abs(u - 0.46) * 2.0, 1.35);
      const ang = cfg.az0 + u * cfg.twist + v * 0.26 * (0.5 + 0.5 * taper);
      const r = cfg.rBase * pinch + v * cfg.width * 0.5 * (0.35 + 0.65 * taper);
      const lx = Math.cos(ang) * r + 0.04;
      const lz = Math.sin(ang) * r * 0.86 + 0.06;
      return rotate3D(lx, y, lz, 0.15, 0.08, -0.06);
    };

    manifolds.push({
      moduleRole: 0.14 + sIdx * 0.04,
      buildOrderBase: cfg.bo,
      quadrant: "center",
      sample: (u, vRand, jitter) => {
        // Focus particle density near crest edge (v -> ±0.75) & center spine (v -> 0)
        const ridgeBias = jitter() < 0.42 ? (jitter() - 0.5) * 0.34 : (vRand - 0.5) * 2.0;
        const v = Math.max(-1, Math.min(1, ridgeBias));
        const [bx, by, bz] = evalSail(u, v);
        const thick = 0.022 * (1.0 - Math.abs(v) * 0.45);
        const crestWeight = Math.exp(-Math.pow((Math.abs(v) - 0.82) * 3.4, 2)) + 0.45 * Math.exp(-v * v * 8.0);
        const lum = Math.min(0.98, 0.24 + 0.64 * Math.min(1, crestWeight) * (0.55 + 0.45 * Math.sin(u * Math.PI)));
        return {
          x: bx + (jitter() - 0.5) * thick,
          y: by + (jitter() - 0.5) * thick,
          z: bz + (jitter() - 0.5) * thick,
          lum,
          sizeScale: 0.56 + 0.52 * Math.min(1, crestWeight),
        };
      },
    });

    // Subtle delicate spline filaments strictly along the outer sculptural crest & spine
    for (const vCurve of [-0.9, 0.0, 0.9]) {
      pushCurve(40, cfg.bo + Math.abs(vCurve) * 0.12, 0.18, vCurve === 0 ? 0.56 : 0.64, (u) =>
        evalSail(u, vCurve)
      );
    }
  }

  // Sweeping Sculptural Contour Terraces (curved volumetric rings with radial density falloff)
  const ringConfigs = [
    { y: -0.44, rx: 0.54, rz: 0.46, w: 0.15, tiltX: 0.18, tiltZ: -0.08, bo: 0.16 },
    { y: -0.10, rx: 0.42, rz: 0.36, w: 0.13, tiltX: 0.10, tiltZ: 0.09, bo: 0.26 },
    { y: 0.24, rx: 0.38, rz: 0.32, w: 0.12, tiltX: 0.20, tiltZ: -0.06, bo: 0.34 },
    { y: 0.58, rx: 0.28, rz: 0.24, w: 0.10, tiltX: 0.14, tiltZ: 0.07, bo: 0.44 },
  ];
  for (let rIdx = 0; rIdx < ringConfigs.length; rIdx++) {
    const rc = ringConfigs[rIdx];
    manifolds.push({
      moduleRole: 0.26,
      buildOrderBase: rc.bo,
      quadrant: "center",
      sample: (u, vRand, jitter) => {
        const ang = u * Math.PI * 2;
        const ripple = 1.0 + 0.08 * Math.sin(ang * 3.0 + rIdx * 1.4);
        // Concentrate particles toward inner & outer sculpted edge + airy interior stipple
        const radial = Math.pow(vRand, 0.55);
        const band = 1.0 - (1.0 - radial) * (rc.w / Math.max(0.18, rc.rx));
        const yWave = Math.sin(ang * 2.0 + rIdx) * 0.045;
        const [wx, wy, wz] = rotate3D(
          Math.cos(ang) * rc.rx * ripple * band + 0.03,
          rc.y + yWave + (jitter() - 0.5) * 0.018,
          Math.sin(ang) * rc.rz * ripple * band + 0.04,
          rc.tiltX,
          0.06,
          rc.tiltZ
        );
        const edgeGlow = 0.28 + 0.62 * Math.pow(radial, 2.2);
        return {
          x: wx,
          y: wy,
          z: wz,
          lum: Math.min(0.92, edgeGlow * (0.72 + 0.28 * jitter())),
          sizeScale: 0.54 + 0.42 * radial,
        };
      },
    });
    pushCurve(44, rc.bo + 0.05, 0.26, 0.52, (u) => {
      const ang = u * Math.PI * 2;
      const ripple = 1.0 + 0.08 * Math.sin(ang * 3.0 + rIdx * 1.4);
      const yWave = Math.sin(ang * 2.0 + rIdx) * 0.045;
      return rotate3D(
        Math.cos(ang) * rc.rx * ripple + 0.03,
        rc.y + yWave,
        Math.sin(ang) * rc.rz * ripple + 0.04,
        rc.tiltX,
        0.06,
        rc.tiltZ
      );
    });
  }

  // =========================================================================
  // 2. Sweeping Asymmetric Cantilevered Canopy — Left (moduleRole 0.40..0.52)
  //    Smooth undulating volumetric ribbon shells instead of boxy wireframes.
  // =========================================================================
  const leftWings = [
    { cx: -0.68, cy: 0.34, cz: 0.14, span: 0.88, width: 0.24, arc: 0.14, bo: 0.22 },
    { cx: -0.82, cy: 0.10, cz: -0.04, span: 0.98, width: 0.28, arc: 0.18, bo: 0.30 },
    { cx: -0.58, cy: -0.14, cz: 0.20, span: 0.76, width: 0.20, arc: 0.12, bo: 0.38 },
  ];

  for (let k = 0; k < leftWings.length; k++) {
    const wg = leftWings[k];
    const evalLeftWing = (u: number, v: number): [number, number, number] => {
      // u: 0 (outer sweeping wingtip) -> 1 (anchored smoothly into central spire)
      const taper = Math.sin(Math.pow(u, 0.75) * Math.PI * 0.92 + 0.15);
      const x = wg.cx - wg.span * 0.48 + u * wg.span + v * 0.04;
      const y = wg.cy + Math.sin(u * Math.PI) * wg.arc + v * 0.045 * Math.cos(u * 3.1 + k);
      const z = wg.cz + Math.sin(u * Math.PI * 1.4 + k) * 0.16 + v * wg.width * 0.5 * taper;
      return rotate3D(x, y, z, 0.10, 0.16, -0.07);
    };

    manifolds.push({
      moduleRole: 0.44 + k * 0.02,
      buildOrderBase: wg.bo,
      quadrant: "left",
      sample: (u, vRand, jitter) => {
        const v = (vRand - 0.5) * 2.0;
        const [bx, by, bz] = evalLeftWing(u, v);
        const ridge = Math.exp(-Math.pow((Math.abs(v) - 0.78) * 3.2, 2)) + 0.35 * Math.exp(-v * v * 6.0);
        const lum = Math.min(0.90, 0.20 + 0.58 * ridge * (0.65 + 0.35 * jitter()));
        return {
          x: bx + (jitter() - 0.5) * 0.020,
          y: by + (jitter() - 0.5) * 0.024,
          z: bz + (jitter() - 0.5) * 0.020,
          lum,
          sizeScale: 0.52 + 0.46 * Math.min(1, ridge),
        };
      },
    });

    for (const vEdge of [-0.88, 0.88]) {
      pushCurve(34, wg.bo + 0.08, 0.46, 0.54, (u) => evalLeftWing(u, vEdge));
    }
  }

  // =========================================================================
  // 3. Layered Harmonic Wave Basin & Terraces — Lower-Right (moduleRole 0.60..0.74)
  // =========================================================================
  for (let b = 0; b < 3; b++) {
    const bo = 0.30 + b * 0.09;
    const evalBasin = (u: number, v: number): [number, number, number] => {
      const rSpan = 0.12 + u * 1.12;
      const archY =
        -0.46 +
        Math.sin(u * Math.PI) * (0.36 - b * 0.04) -
        b * 0.07 +
        v * 0.06 * Math.sin(u * Math.PI * 2.0 + b);
      const zSpread = -0.14 + b * 0.15 + v * 0.22 * Math.sin(u * Math.PI * 0.85 + 0.25);
      return rotate3D(rSpan, archY, zSpread, 0.12, -0.14, 0.05);
    };

    manifolds.push({
      moduleRole: 0.64 + b * 0.03,
      buildOrderBase: bo,
      quadrant: "lowerRight",
      sample: (u, vRand, jitter) => {
        const v = (vRand - 0.5) * 2.0;
        const [bx, by, bz] = evalBasin(u, v);
        // Subtle vertical caustic mist drifting slightly beneath the wave shell
        const drop = jitter() < 0.24 ? -jitter() * 0.16 * Math.sin(u * Math.PI) : 0;
        const ridge = Math.exp(-Math.pow(v * 2.2, 2)) * 0.55 + Math.exp(-Math.pow((Math.abs(v) - 0.82) * 3.5, 2));
        const lum = Math.min(0.90, (drop < 0 ? 0.18 : 0.22 + 0.58 * ridge) * (0.68 + 0.32 * jitter()));
        return {
          x: bx + (jitter() - 0.5) * 0.022,
          y: by + drop + (jitter() - 0.5) * 0.018,
          z: bz + (jitter() - 0.5) * 0.022,
          lum,
          sizeScale: drop < 0 ? 0.48 : 0.56 + 0.42 * Math.min(1, ridge),
        };
      },
    });

    pushCurve(34, bo + 0.06, 0.66, 0.56, (u) => evalBasin(u, 0));
  }

  // =========================================================================
  // 4. "Learn -> Fail -> Improve -> Create" Sculptural Crown — Upper-Right (moduleRole 0.80..0.90)
  //    Strictly tagged within [0.78..0.92] so shader's fail/improve pulse animates cleanly.
  // =========================================================================
  for (let p = 0; p < 4; p++) {
    const phi = (p / 4) * Math.PI * 1.45 - 0.35;
    const bo = 0.44 + p * 0.09;
    const evalPetal = (u: number, v: number): [number, number, number] => {
      const ang = u * Math.PI;
      const shellW = 0.24 * Math.sin(ang);
      const rad = 0.30 + 0.14 * Math.sin(phi * 1.8) + v * shellW * 0.5;
      const lx = 0.66 + Math.cos(ang) * rad * Math.cos(phi * 0.55);
      const ly = 0.36 + Math.sin(ang) * 0.44 + v * 0.055;
      const lz = 0.12 + Math.sin(phi) * 0.24 * Math.sin(ang) + v * shellW * 0.45;
      return rotate3D(lx, ly, lz, 0.08, -0.15, 0.08);
    };

    manifolds.push({
      moduleRole: 0.82 + p * 0.02,
      buildOrderBase: bo,
      quadrant: "upperRight",
      sample: (u, vRand, jitter) => {
        const v = (vRand - 0.5) * 2.0;
        const [bx, by, bz] = evalPetal(u, v);
        const ridge = Math.exp(-Math.pow((Math.abs(v) - 0.80) * 3.0, 2)) + 0.42 * Math.exp(-v * v * 7.0);
        const lum = Math.min(0.95, 0.22 + 0.64 * ridge * (0.65 + 0.35 * jitter()));
        return {
          x: bx + (jitter() - 0.5) * 0.020,
          y: by + (jitter() - 0.5) * 0.020,
          z: bz + (jitter() - 0.5) * 0.020,
          lum,
          sizeScale: 0.54 + 0.48 * Math.min(1, ridge),
        };
      },
    });

    pushCurve(30, bo + 0.08, 0.85, 0.62, (u) => evalPetal(u, 0.82));
    pushCurve(30, bo + 0.12, 0.86, 0.52, (u) => evalPetal(u, -0.82));
  }

  return { splines, manifolds };
}

/**
 * Generates Scene 5 (Creation) deterministic volumetric particle sculpture and supporting filaments.
 */
export function buildCreationFormation(
  targetCount: number,
  filamentBudgetScale: number,
  explorationOrConnection?: ParticleFormation,
  seed = 9503
): { creation: ParticleFormation; creationFilaments: NeuralFilamentData } {
  const rand = createPrng(seed);
  const { splines, manifolds } = buildSculptureCatalog(seed + 31);

  let totalSegments = 0;
  for (const sp of splines) {
    totalSegments += Math.max(8, Math.round((sp.sampleCount - 1) * filamentBudgetScale));
  }

  const linePos = new Float32Array(totalSegments * 6);
  const lineMeta = new Float32Array(totalSegments * 8);
  let segCursor = 0;

  for (const sp of splines) {
    const pts = sp.points;
    const origSegs = sp.sampleCount - 1;
    const outSegs = Math.max(8, Math.round(origSegs * filamentBudgetScale));

    for (let s = 0; s < outSegs; s++) {
      const u0 = s / outSegs;
      const u1 = (s + 1) / outSegs;
      const sampleAt = (u: number): [number, number, number] => {
        const f = u * origSegs;
        const idx = Math.min(origSegs - 1, Math.floor(f));
        const t = f - idx;
        const a = idx * 3;
        const b = (idx + 1) * 3;
        return [
          pts[a] + (pts[b] - pts[a]) * t,
          pts[a + 1] + (pts[b + 1] - pts[a + 1]) * t,
          pts[a + 2] + (pts[b + 2] - pts[a + 2]) * t,
        ];
      };
      const [x0, y0, z0] = sampleAt(u0);
      const [x1, y1, z1] = sampleAt(u1);

      const v0 = segCursor * 6;
      linePos[v0] = x0;
      linePos[v0 + 1] = y0;
      linePos[v0 + 2] = z0;
      linePos[v0 + 3] = x1;
      linePos[v0 + 4] = y1;
      linePos[v0 + 5] = z1;

      const m0 = segCursor * 8;
      lineMeta[m0] = sp.lum;
      lineMeta[m0 + 1] = sp.buildOrder;
      lineMeta[m0 + 2] = sp.moduleRole;
      lineMeta[m0 + 3] = sp.seed;

      lineMeta[m0 + 4] = sp.lum;
      lineMeta[m0 + 5] = sp.buildOrder;
      lineMeta[m0 + 6] = sp.moduleRole;
      lineMeta[m0 + 7] = sp.seed;

      segCursor++;
    }
  }

  const centerPool = manifolds.filter((m) => m.quadrant === "center");
  const leftPool = manifolds.filter((m) => m.quadrant === "left");
  const lowerRightPool = manifolds.filter((m) => m.quadrant === "lowerRight");
  const upperRightPool = manifolds.filter((m) => m.quadrant === "upperRight");

  const rawPos = new Float32Array(targetCount * 3);
  const rawMeta = new Float32Array(targetCount * 4);

  for (let i = 0; i < targetCount; i++) {
    const srcX = explorationOrConnection ? explorationOrConnection.positions[i * 3] : 0;
    const srcY = explorationOrConnection ? explorationOrConnection.positions[i * 3 + 1] : 0;

    const rolePick = rand();
    if (rolePick <= 0.11) {
      // Sparse volumetric framing atmosphere & subtle floating particle dust
      const x = (rand() - 0.5) * 4.2;
      const y = (rand() - 0.5) * 2.5;
      const z = -1.5 + rand() * 2.6;
      const near = Math.max(0.15, (z + 1.5) / 2.6);
      let lum = 0.12 + 0.22 * near * rand();
      // Restrain dust behind lower-left negative-space dialogue area
      if (x < -0.68 && y < -0.40) lum *= 0.22;
      rawPos[i * 3] = x;
      rawPos[i * 3 + 1] = y;
      rawPos[i * 3 + 2] = z;
      rawMeta[i * 4] = lum;
      rawMeta[i * 4 + 1] = 0.48 + 0.34 * near;
      rawMeta[i * 4 + 2] = 0.96;
      rawMeta[i * 4 + 3] = 0.22 + rand() * 0.6;
      continue;
    }

    let pool = centerPool;
    if (srcX < -0.35 && srcY > -0.15) {
      pool = rand() < 0.72 ? leftPool : centerPool;
    } else if (srcX > 0.30 && srcY > 0.12) {
      pool = rand() < 0.72 ? upperRightPool : centerPool;
    } else if (srcX > 0.18 && srcY <= 0.12) {
      pool = rand() < 0.74 ? lowerRightPool : centerPool;
    } else {
      pool = rand() < 0.68 ? centerPool : manifolds;
    }

    const manifold = pool[Math.floor(rand() * pool.length)] ?? centerPool[0];
    const u = rand();
    const vRand = rand();
    const sampled = manifold.sample(u, vRand, rand);

    let lum = sampled.lum;
    // Keep lower-left caption reading zone calm & legible
    if (sampled.x < -0.68 && sampled.y < -0.40) {
      lum *= 0.25;
    }

    rawPos[i * 3] = sampled.x;
    rawPos[i * 3 + 1] = sampled.y;
    rawPos[i * 3 + 2] = sampled.z;

    rawMeta[i * 4] = lum;
    rawMeta[i * 4 + 1] = sampled.sizeScale;
    rawMeta[i * 4 + 2] = manifold.moduleRole;
    rawMeta[i * 4 + 3] = Math.min(0.95, manifold.buildOrderBase + u * 0.28);
  }

  return {
    creation: {
      id: "creation",
      count: targetCount,
      aspect: 3.4 / 2.2,
      worldWidth: 3.4,
      worldHeight: 2.2,
      positions: rawPos,
      meta: rawMeta,
    },
    creationFilaments: {
      segmentCount: totalSegments,
      positions: linePos,
      meta: lineMeta,
    },
  };
}
