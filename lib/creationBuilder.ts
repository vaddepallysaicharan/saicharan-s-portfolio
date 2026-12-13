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

function buildArchitecturalCatalog(seed: number): ArchSpline[] {
  const rand = createPrng(seed);
  const splines: ArchSpline[] = [];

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

  // 1. Central Atrium & Spire Ribbing (moduleRole 0.08..0.30, buildOrder 0.08..0.52)
  // Sweeping catenary architectural ribs rising from base plinth through focal zenith.
  const ribCount = 16;
  for (let i = 0; i < ribCount; i++) {
    const az = (i / ribCount) * Math.PI * 2 + 0.18;
    const tilt = 0.22 + (i % 3) * 0.08;
    const height = 1.48 + (i % 2) * 0.22;
    pushCurve(38, 0.08 + (i / ribCount) * 0.36, 0.16, 0.62 + (i % 3) * 0.11, (u) => {
      const y = -0.58 + u * height;
      const waist = 0.16 + 0.30 * Math.pow(Math.abs(u - 0.42), 1.25);
      const ang = az + u * tilt;
      const lx = Math.cos(ang) * waist;
      const lz = Math.sin(ang) * waist * 0.88;
      return rotate3D(lx + 0.02, y, lz + 0.05, 0.14, 0.08, -0.05);
    });
  }

  // Horizontal Terraced Concentric Atrium Decks (6 subtle layered architectural planes)
  const deckHeights = [-0.46, -0.20, 0.06, 0.30, 0.56, 0.78];
  const deckRadii = [0.46, 0.34, 0.28, 0.32, 0.24, 0.16];
  for (let d = 0; d < deckHeights.length; d++) {
    const dy = deckHeights[d];
    const dr = deckRadii[d];
    pushCurve(44, 0.14 + d * 0.08, 0.24, 0.56 + (d % 2) * 0.16, (u) => {
      const ang = u * Math.PI * 2;
      const mod = 1.0 + 0.06 * Math.cos(ang * 4.0 + d);
      return rotate3D(
        Math.cos(ang) * dr * mod + 0.02,
        dy,
        Math.sin(ang) * dr * mod + 0.05,
        0.14,
        0.08,
        -0.05
      );
    });
  }

  // 2. Cantilevered Modular Wing — Left (moduleRole 0.42, buildOrder 0.22..0.68)
  // Layered suspended decks + diagonal tension chords bridging into central spire.
  const leftDecks = [
    { cx: -0.78, cy: 0.36, cz: 0.14, w: 0.56, d: 0.28, bo: 0.24 },
    { cx: -0.94, cy: 0.16, cz: -0.04, w: 0.64, d: 0.32, bo: 0.32 },
    { cx: -0.66, cy: -0.04, cz: 0.22, w: 0.48, d: 0.24, bo: 0.40 },
  ];
  for (let k = 0; k < leftDecks.length; k++) {
    const dk = leftDecks[k];
    // Perimeter wireframe deck + internal ribs
    for (let loop = 0; loop < 2; loop++) {
      const s = loop === 0 ? 1.0 : 0.62;
      pushCurve(36, dk.bo + loop * 0.08, 0.44, 0.58 - loop * 0.12, (u) => {
        const seg = u * 4;
        const side = Math.min(3, Math.floor(seg));
        const t = seg - side;
        const hw = dk.w * 0.5 * s;
        const hd = dk.d * 0.5 * s;
        let lx = 0;
        let lz = 0;
        if (side === 0) {
          lx = -hw + t * 2 * hw;
          lz = -hd;
        } else if (side === 1) {
          lx = hw;
          lz = -hd + t * 2 * hd;
        } else if (side === 2) {
          lx = hw - t * 2 * hw;
          lz = hd;
        } else {
          lx = -hw;
          lz = hd - t * 2 * hd;
        }
        return rotate3D(dk.cx + lx, dk.cy, dk.cz + lz, 0.12, 0.18, -0.08);
      });
    }
    // Sweeping structural tension bridge from left deck inward to atrium column
    pushCurve(28, dk.bo + 0.14, 0.48, 0.68, (u) => {
      const x = dk.cx + dk.w * 0.35 + u * (0.04 - (dk.cx + dk.w * 0.35));
      const y = dk.cy + (0.08 - dk.cy) * u + Math.sin(u * Math.PI) * 0.12;
      const z = dk.cz + (0.06 - dk.cz) * u + Math.sin(u * Math.PI) * 0.08;
      return [x, y, z];
    });
  }

  // 3. Suspended Parabolic Bridge & Modular Basin — Lower-Right (moduleRole 0.65, buildOrder 0.30..0.78)
  for (let b = 0; b < 8; b++) {
    const bo = 0.30 + b * 0.05;
    const zOff = -0.26 + b * 0.085;
    pushCurve(34, bo, 0.66, 0.56 + (b % 3) * 0.12, (u) => {
      const x = 0.12 + u * 1.08;
      const y = -0.34 + Math.sin(u * Math.PI) * (0.34 - b * 0.015) - b * 0.025;
      const z = zOff + Math.sin(u * Math.PI * 2) * 0.07;
      return rotate3D(x, y, z, 0.10, -0.14, 0.04);
    });
  }
  // Suspension cable trajectories & modular base piers on right
  for (let p = 0; p < 5; p++) {
    const px = 0.42 + p * 0.18;
    const pz = -0.14 + (p % 2) * 0.28;
    pushCurve(24, 0.46 + p * 0.06, 0.70, 0.64, (u) => [
      px,
      -0.56 + u * 0.66,
      pz,
    ]);
  }

  // 4. Experimental "Learn -> Fail -> Improve" Cantilever Lattice Wing — Upper-Right (moduleRole 0.84)
  // Tagged specifically in [0.78..0.92] so shader loosens slightly during "fail" & refines during "improve -> create".
  for (let r = 0; r < 10; r++) {
    const phi = (r / 10) * Math.PI * 2;
    pushCurve(32, 0.44 + (r / 10) * 0.36, 0.84, 0.64 + (r % 2) * 0.16, (u) => {
      const ang = u * Math.PI;
      const rad = 0.28 + 0.10 * Math.sin(phi * 2);
      const lx = 0.72 + Math.cos(ang) * rad * Math.cos(phi * 0.5);
      const ly = 0.38 + Math.sin(ang) * 0.38;
      const lz = 0.16 + Math.sin(phi) * 0.24 * Math.sin(ang);
      return rotate3D(lx, ly, lz, 0.08, -0.16, 0.10);
    });
  }
  // Interlocking refine arcs joining upper-right crown into the central spire (learn/improve conduits)
  for (let c = 0; c < 6; c++) {
    pushCurve(28, 0.62 + c * 0.05, 0.88, 0.74, (u) => {
      const startX = 0.72 + (c - 2.5) * 0.08;
      const startY = 0.48 + (c % 2) * 0.14;
      const x = startX + (0.04 - startX) * u;
      const y = startY + (0.62 - startY) * u + Math.sin(u * Math.PI) * 0.18;
      const z = 0.14 * (1 - u) + Math.sin(u * Math.PI) * 0.10;
      return [x, y, z];
    });
  }

  return splines;
}

/**
 * Generates Scene 5 (Creation) deterministic architectural particle sculpture and spline filaments.
 */
export function buildCreationFormation(
  targetCount: number,
  filamentBudgetScale: number,
  explorationOrConnection?: ParticleFormation,
  seed = 9503
): { creation: ParticleFormation; creationFilaments: NeuralFilamentData } {
  const rand = createPrng(seed);
  const splines = buildArchitecturalCatalog(seed + 31);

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

  // Group splines cleanly into Spatial Quadrants so Connection particles migrate smoothly
  const upperLeftSplines = splines.filter((s) => s.moduleRole >= 0.35 && s.moduleRole <= 0.55);
  const upperRightSplines = splines.filter((s) => s.moduleRole > 0.78);
  const lowerRightSplines = splines.filter((s) => s.moduleRole >= 0.56 && s.moduleRole <= 0.76);
  const centerSplines = splines.filter((s) => s.moduleRole < 0.35);

  const rawPos = new Float32Array(targetCount * 3);
  const rawMeta = new Float32Array(targetCount * 4);

  for (let i = 0; i < targetCount; i++) {
    const srcX = explorationOrConnection ? explorationOrConnection.positions[i * 3] : 0;
    const srcY = explorationOrConnection ? explorationOrConnection.positions[i * 3 + 1] : 0;

    let pool: ArchSpline[] = centerSplines;
    const rolePick = rand();
    if (rolePick > 0.14) {
      if (srcX < -0.35 && srcY > -0.15) {
        pool = rand() < 0.75 ? upperLeftSplines : centerSplines;
      } else if (srcX > 0.32 && srcY > 0.10) {
        pool = rand() < 0.72 ? upperRightSplines : centerSplines;
      } else if (srcX > 0.18 && srcY <= 0.10) {
        pool = rand() < 0.75 ? lowerRightSplines : centerSplines;
      } else {
        pool = rand() < 0.65 ? centerSplines : splines;
      }
    } else {
      // Sparse framing depth dust
      const x = (rand() - 0.5) * 4.4;
      const y = (rand() - 0.5) * 2.6;
      const z = -1.6 + rand() * 2.8;
      const near = Math.max(0.15, (z + 1.6) / 2.8);
      let lum = 0.14 + 0.22 * near * rand();
      if (x < -0.70 && y < -0.42) lum *= 0.25;
      rawPos[i * 3] = x;
      rawPos[i * 3 + 1] = y;
      rawPos[i * 3 + 2] = z;
      rawMeta[i * 4] = lum;
      rawMeta[i * 4 + 1] = 0.52 + 0.34 * near;
      rawMeta[i * 4 + 2] = 0.96;
      rawMeta[i * 4 + 3] = 0.25 + rand() * 0.6;
      continue;
    }

    const sp = pool[Math.floor(rand() * pool.length)] ?? splines[0];
    const origSegs = sp.sampleCount - 1;
    const f = rand() * origSegs;
    const idx = Math.min(origSegs - 1, Math.floor(f));
    const t = f - idx;
    const a = idx * 3;
    const b = (idx + 1) * 3;
    const scatter = sp.moduleRole < 0.35 ? 0.004 : 0.005;

    const x = sp.points[a] + (sp.points[b] - sp.points[a]) * t + (rand() - 0.5) * scatter;
    const y = sp.points[a + 1] + (sp.points[b + 1] - sp.points[a + 1]) * t + (rand() - 0.5) * scatter;
    const z = sp.points[a + 2] + (sp.points[b + 2] - sp.points[a + 2]) * t + (rand() - 0.5) * scatter;

    let lum = Math.min(1, sp.lum * (0.64 + 0.42 * rand()));
    if (x < -0.70 && y < -0.42) lum *= 0.25;

    rawPos[i * 3] = x;
    rawPos[i * 3 + 1] = y;
    rawPos[i * 3 + 2] = z;

    rawMeta[i * 4] = lum;
    rawMeta[i * 4 + 1] = 0.60 + 0.38 * (sp.moduleRole < 0.35 ? 0.9 : 0.65) + rand() * 0.12;
    rawMeta[i * 4 + 2] = sp.moduleRole;
    rawMeta[i * 4 + 3] = sp.buildOrder;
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
