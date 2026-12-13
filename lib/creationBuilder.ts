import type { NeuralFilamentData, ParticleFormation } from "./formationTypes";
import { createPrng } from "./prng";

interface TechSpline {
  readonly points: Float32Array;
  readonly sampleCount: number;
  readonly buildOrder: number;
  readonly moduleRole: number;
  readonly lum: number;
  readonly seed: number;
}

interface TechManifold {
  readonly moduleRole: number;
  readonly buildOrderBase: number;
  readonly quadrant: "center" | "left" | "lowerRight" | "upperRight";
  readonly sample: (
    u: number,
    vRand: number,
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

function sampleChamferedRectPerimeter(
  t: number,
  hw: number,
  hd: number,
  chamfer: number
): [number, number] {
  const c = Math.min(chamfer, hw * 0.4, hd * 0.4);
  const pts: [number, number][] = [
    [-hw + c, -hd],
    [hw - c, -hd],
    [hw, -hd + c],
    [hw, hd - c],
    [hw - c, hd],
    [-hw + c, hd],
    [-hw, hd - c],
    [-hw, -hd + c],
  ];
  const seg = ((t % 1) + 1) % 1 * pts.length;
  const idx = Math.floor(seg) % pts.length;
  const f = seg - Math.floor(seg);
  const p0 = pts[idx];
  const p1 = pts[(idx + 1) % pts.length];
  return [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f];
}

function buildTechCatalog(seed: number): {
  splines: TechSpline[];
  manifolds: TechManifold[];
} {
  const rand = createPrng(seed);
  const splines: TechSpline[] = [];
  const manifolds: TechManifold[] = [];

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
  // 1. Central Silicon Wafer & Compute Backplane Tower (moduleRole 0.10..0.32)
  //    Stepped chamfered silicon strata + precision orthogonal bus grid + central vertical interconnects.
  // =========================================================================
  const strata = [
    { y: -0.52, hw: 0.48, hd: 0.42, bo: 0.08, grid: 7 },
    { y: -0.28, hw: 0.38, hd: 0.34, bo: 0.16, grid: 6 },
    { y: -0.04, hw: 0.34, hd: 0.30, bo: 0.24, grid: 6 },
    { y: 0.20, hw: 0.38, hd: 0.34, bo: 0.32, grid: 6 },
    { y: 0.44, hw: 0.28, hd: 0.24, bo: 0.40, grid: 5 },
    { y: 0.66, hw: 0.19, hd: 0.17, bo: 0.48, grid: 4 },
  ];

  for (let sIdx = 0; sIdx < strata.length; sIdx++) {
    const st = strata[sIdx];
    const chamfer = Math.min(st.hw, st.hd) * 0.28;

    manifolds.push({
      moduleRole: 0.14 + (sIdx % 3) * 0.04,
      buildOrderBase: st.bo,
      quadrant: "center",
      sample: (u, vRand, jitter) => {
        const sub = jitter();
        let lx = 0;
        let lz = 0;
        let lum = 0.5;
        let sizeScale = 0.7;

        if (sub < 0.42) {
          // Sharp chamfered silicon wafer bezel + corner plated vias
          const [px, pz] = sampleChamferedRectPerimeter(u, st.hw, st.hd, chamfer);
          const inset = vRand < 0.7 ? 1.0 : 0.86;
          lx = px * inset + (jitter() - 0.5) * 0.005;
          lz = pz * inset + (jitter() - 0.5) * 0.005;
          lum = inset > 0.9 ? 0.68 + 0.28 * jitter() : 0.46 + 0.32 * jitter();
          sizeScale = inset > 0.9 ? 0.86 : 0.68;
        } else if (sub < 0.80) {
          // Orthogonal circuit bus micro-grid etched inside wafer
          const line = Math.floor(vRand * st.grid) - Math.floor(st.grid * 0.5);
          const normLine = line / Math.max(1, st.grid * 0.5);
          const along = (u * 2 - 1) * 0.84;
          if (jitter() < 0.5) {
            lx = normLine * st.hw * 0.82;
            lz = along * st.hd;
          } else {
            lx = along * st.hw;
            lz = normLine * st.hd * 0.82;
          }
          lum = 0.34 + 0.42 * (1 - Math.abs(normLine) * 0.4) * (0.65 + 0.35 * jitter());
          sizeScale = 0.62;
        } else {
          // Precision circular clock-bus ring & center compute node
          const ang = u * Math.PI * 2;
          const r = st.hw * (vRand < 0.6 ? 0.46 : 0.18);
          lx = Math.cos(ang) * r;
          lz = Math.sin(ang) * r;
          lum = r < st.hw * 0.25 ? 0.82 + 0.16 * jitter() : 0.54 + 0.34 * jitter();
          sizeScale = r < st.hw * 0.25 ? 0.96 : 0.72;
        }

        const [wx, wy, wz] = rotate3D(lx + 0.02, st.y + (jitter() - 0.5) * 0.005, lz + 0.04, 0.22, 0.16, -0.05);
        return { x: wx, y: wy, z: wz, lum: Math.min(1, lum), sizeScale };
      },
    });

    pushCurve(32, st.bo + 0.04, 0.22, 0.52, (u) => {
      const [px, pz] = sampleChamferedRectPerimeter(u, st.hw, st.hd, chamfer);
      return rotate3D(px + 0.02, st.y, pz + 0.04, 0.22, 0.16, -0.05);
    });
  }

  // Vertical Backplane Bus Interconnect Columns bridging wafer layers cleanly
  const pillarCount = 12;
  manifolds.push({
    moduleRole: 0.26,
    buildOrderBase: 0.18,
    quadrant: "center",
    sample: (u, vRand, jitter) => {
      const idx = Math.floor(vRand * pillarCount);
      const ang = (idx / pillarCount) * Math.PI * 2 + 0.22;
      const rad = idx % 2 === 0 ? 0.18 : 0.27;
      const y = -0.56 + u * 1.28;
      // Bright data packet clusters quantized along bus elevation ticks
      const pulse = Math.pow(0.5 + 0.5 * Math.cos(u * Math.PI * 12), 4);
      const [wx, wy, wz] = rotate3D(
        Math.cos(ang) * rad + 0.02 + (jitter() - 0.5) * 0.005,
        y,
        Math.sin(ang) * rad + 0.04 + (jitter() - 0.5) * 0.005,
        0.22,
        0.16,
        -0.05
      );
      return {
        x: wx,
        y: wy,
        z: wz,
        lum: 0.36 + 0.56 * pulse,
        sizeScale: 0.58 + 0.44 * pulse,
      };
    },
  });

  for (let p = 0; p < 6; p++) {
    const ang = (p / 6) * Math.PI * 2 + 0.22;
    const rad = 0.22;
    pushCurve(24, 0.16 + p * 0.05, 0.28, 0.48, (u) =>
      rotate3D(Math.cos(ang) * rad + 0.02, -0.54 + u * 1.24, Math.sin(ang) * rad + 0.04, 0.22, 0.16, -0.05)
    );
  }

  // =========================================================================
  // 2. Left Logic Blade Matrix & Chamfered PCB Bus Traces (moduleRole 0.40..0.52)
  // =========================================================================
  const blades = [
    { cx: -0.78, cy: 0.36, cz: 0.14, w: 0.54, d: 0.26, bo: 0.22 },
    { cx: -0.92, cy: 0.12, cz: -0.04, w: 0.62, d: 0.30, bo: 0.32 },
    { cx: -0.68, cy: -0.10, cz: 0.20, w: 0.46, d: 0.24, bo: 0.40 },
  ];

  for (let b = 0; b < blades.length; b++) {
    const bl = blades[b];
    const hw = bl.w * 0.5;
    const hd = bl.d * 0.5;
    const ch = 0.06;

    manifolds.push({
      moduleRole: 0.44 + b * 0.02,
      buildOrderBase: bl.bo,
      quadrant: "left",
      sample: (u, vRand, jitter) => {
        const mode = jitter();
        let lx = 0;
        let ly = 0;
        let lz = 0;
        let lum = 0.55;
        let sizeScale = 0.72;

        if (mode < 0.38) {
          // Chamfered silicon blade rail perimeter
          const [px, pz] = sampleChamferedRectPerimeter(u, hw, hd, ch);
          lx = bl.cx + px;
          ly = bl.cy;
          lz = bl.cz + pz;
          lum = 0.68 + 0.26 * jitter();
          sizeScale = 0.84;
        } else if (mode < 0.76) {
          // Dense logic matrix array cells
          const cols = 8;
          const rows = 4;
          const gx = (Math.floor(u * cols) / Math.max(1, cols - 1) - 0.5) * bl.w * 0.82;
          const gz = ((vRand * rows) / rows - 0.5) * bl.d * 0.80;
          lx = bl.cx + gx + (jitter() - 0.5) * 0.008;
          ly = bl.cy + (jitter() - 0.5) * 0.004;
          lz = bl.cz + gz + (jitter() - 0.5) * 0.008;
          lum = 0.36 + 0.44 * jitter();
          sizeScale = 0.64;
        } else {
          // 45-degree chamfered high-speed bus conduit bridging from blade into central backplane
          const startX = bl.cx + hw * 0.92;
          const endX = -0.14;
          const midX = startX + (endX - startX) * 0.55;
          const lane = (Math.floor(vRand * 4) - 1.5) * 0.032;
          const targetY = 0.06 + b * 0.16;
          if (u < 0.45) {
            const p = u / 0.45;
            lx = startX + (midX - startX) * p;
            ly = bl.cy;
            lz = bl.cz + lane;
          } else {
            const p = (u - 0.45) / 0.55;
            lx = midX + (endX - midX) * p;
            ly = bl.cy + (targetY - bl.cy) * p;
            lz = bl.cz + lane + (0.04 - bl.cz) * p;
          }
          lum = 0.56 + 0.38 * Math.pow(Math.sin(u * Math.PI), 0.7);
          sizeScale = 0.74;
        }

        const [wx, wy, wz] = rotate3D(lx, ly, lz, 0.18, 0.20, -0.06);
        return { x: wx, y: wy, z: wz, lum, sizeScale };
      },
    });

    pushCurve(28, bl.bo + 0.06, 0.46, 0.52, (u) => {
      const [px, pz] = sampleChamferedRectPerimeter(u, hw, hd, ch);
      return rotate3D(bl.cx + px, bl.cy, bl.cz + pz, 0.18, 0.20, -0.06);
    });
    // Trace conduit spline
    pushCurve(20, bl.bo + 0.12, 0.48, 0.58, (u) => {
      const sx = bl.cx + hw * 0.92;
      const ex = -0.14;
      const mx = sx + (ex - sx) * 0.55;
      const ty = 0.06 + b * 0.16;
      if (u < 0.45) {
        const p = u / 0.45;
        return rotate3D(sx + (mx - sx) * p, bl.cy, bl.cz, 0.18, 0.20, -0.06);
      }
      const p = (u - 0.45) / 0.55;
      return rotate3D(mx + (ex - mx) * p, bl.cy + (ty - bl.cy) * p, bl.cz + (0.04 - bl.cz) * p, 0.18, 0.20, -0.06);
    });
  }

  // =========================================================================
  // 3. Lower-Right Computational Data Pipeline & Server Matrix (moduleRole 0.60..0.74)
  // =========================================================================
  for (let deck = 0; deck < 3; deck++) {
    const bo = 0.30 + deck * 0.09;
    const deckY = -0.44 + deck * 0.13;
    const deckW = 0.86 - deck * 0.08;
    const deckD = 0.42 - deck * 0.04;

    manifolds.push({
      moduleRole: 0.64 + deck * 0.03,
      buildOrderBase: bo,
      quadrant: "lowerRight",
      sample: (u, vRand, jitter) => {
        let lx = 0;
        let ly = deckY;
        let lz = 0;
        let lum = 0.52;
        let sizeScale = 0.72;
        const mode = jitter();

        if (mode < 0.42) {
          // Chamfered architectural server rack tier outline
          const [px, pz] = sampleChamferedRectPerimeter(u, deckW * 0.5, deckD * 0.5, 0.07);
          lx = 0.68 + px;
          lz = 0.06 + pz;
          lum = 0.64 + 0.28 * jitter();
          sizeScale = 0.82;
        } else if (mode < 0.80) {
          // Parallel quantized telemetry bus lanes
          const track = Math.floor(vRand * 6) - 2.5;
          lx = 0.68 + (u - 0.5) * deckW * 0.88;
          lz = 0.06 + (track / 2.5) * deckD * 0.38;
          const packet = Math.pow(0.5 + 0.5 * Math.cos(u * Math.PI * 10 + track), 3);
          lum = 0.32 + 0.58 * packet;
          sizeScale = 0.60 + 0.34 * packet;
        } else {
          // Vertical data interconnect pins tying tiers cleanly
          const pIdx = Math.floor(vRand * 8);
          lx = 0.36 + (pIdx / 7) * 0.68 + (jitter() - 0.5) * 0.004;
          lz = (pIdx % 2 === 0 ? -0.10 : 0.20) + (jitter() - 0.5) * 0.004;
          ly = -0.48 + u * 0.34;
          lum = 0.56 + 0.34 * jitter();
          sizeScale = 0.74;
        }

        const [wx, wy, wz] = rotate3D(lx, ly, lz, 0.20, -0.18, 0.04);
        return { x: wx, y: wy, z: wz, lum, sizeScale };
      },
    });

    pushCurve(28, bo + 0.05, 0.66, 0.50, (u) => {
      const [px, pz] = sampleChamferedRectPerimeter(u, deckW * 0.5, deckD * 0.5, 0.07);
      return rotate3D(0.68 + px, deckY, 0.06 + pz, 0.20, -0.18, 0.04);
    });
  }

  // =========================================================================
  // 4. Upper-Right Reconfigurable Neural Compute Matrix (moduleRole 0.80..0.90)
  //    Strictly tagged within [0.78..0.92] so shader's learn->fail->improve animation runs cleanly.
  // =========================================================================
  {
    const cx = 0.72;
    const cy = 0.44;
    const cz = 0.14;
    const subCubes = [
      { ox: 0.0, oy: 0.0, oz: 0.0, s: 0.20, bo: 0.46 },
      { ox: -0.18, oy: 0.12, oz: 0.10, s: 0.11, bo: 0.54 },
      { ox: 0.18, oy: -0.08, oz: 0.08, s: 0.11, bo: 0.60 },
      { ox: 0.04, oy: 0.18, oz: -0.12, s: 0.11, bo: 0.66 },
    ];

    for (let c = 0; c < subCubes.length; c++) {
      const cb = subCubes[c];
      manifolds.push({
        moduleRole: 0.81 + c * 0.02,
        buildOrderBase: cb.bo,
        quadrant: "upperRight",
        sample: (u, vRand, jitter) => {
          let lx = 0;
          let ly = 0;
          let lz = 0;
          let lum = 0.62;
          let sizeScale = 0.76;
          const mode = jitter();

          if (mode < 0.58) {
            // Precision wireframe cube edges + internal diagnostic plane
            const s = cb.s;
            const axis = Math.floor(vRand * 3);
            const along = (u * 2 - 1) * s;
            const s1 = jitter() < 0.5 ? -s : s;
            const s2 = jitter() < 0.5 ? -s : s;
            if (axis === 0) {
              lx = along;
              ly = s1;
              lz = s2;
            } else if (axis === 1) {
              lx = s1;
              ly = along;
              lz = s2;
            } else {
              lx = s1;
              ly = s2;
              lz = along;
            }
            lum = 0.58 + 0.36 * jitter();
            sizeScale = 0.80;
          } else if (mode < 0.84) {
            // Precision calibration gimbal ring around compute core
            const ang = u * Math.PI * 2;
            const rad = cb.s * 1.48;
            const [gx, gy, gz] = rotate3D(Math.cos(ang) * rad, 0, Math.sin(ang) * rad, 0.4 + c * 0.5, 0.3 * c, 0.2);
            lx = gx;
            ly = gy;
            lz = gz;
            lum = 0.46 + 0.42 * Math.pow(0.5 + 0.5 * Math.cos(ang * 8), 2);
            sizeScale = 0.66;
          } else {
            // Dense glowing algorithmic core kernel + bus tether to main spire
            if (c === 0 && jitter() < 0.5) {
              // Chamfered trace back into main tower zenith
              const sx = cx - cb.s;
              const ex = 0.08;
              lx = (sx + (ex - sx) * u) - cx;
              ly = (cy + (0.58 - cy) * u) - cy;
              lz = (cz + (0.04 - cz) * u) - cz;
              lum = 0.62 + 0.30 * Math.sin(u * Math.PI);
              sizeScale = 0.74;
            } else {
              const th = u * Math.PI * 2;
              const ph = Math.acos(2 * vRand - 1);
              const r = cb.s * 0.38 * jitter();
              lx = r * Math.sin(ph) * Math.cos(th);
              ly = r * Math.cos(ph);
              lz = r * Math.sin(ph) * Math.sin(th);
              lum = 0.80 + 0.20 * jitter();
              sizeScale = 0.94;
            }
          }

          const [wx, wy, wz] = rotate3D(cx + cb.ox + lx, cy + cb.oy + ly, cz + cb.oz + lz, 0.12, -0.18, 0.06);
          return { x: wx, y: wy, z: wz, lum, sizeScale };
        },
      });

      // Architectural bus bridge from matrix to central spire
      pushCurve(22, cb.bo + 0.08, 0.86, 0.56, (u) => {
        const sx = cx + cb.ox - cb.s * 0.6;
        const sy = cy + cb.oy;
        const sz = cz + cb.oz;
        return rotate3D(
          sx + (0.08 - sx) * u,
          sy + (0.48 - sy) * u,
          sz + (0.04 - sz) * u,
          0.12,
          -0.18,
          0.06
        );
      });
    }
  }

  return { splines, manifolds };
}

/**
 * Generates Scene 5 (Creation) deterministic technology-inspired computational architecture
 * and precision CAD/PCB supporting filaments.
 */
export function buildCreationFormation(
  targetCount: number,
  filamentBudgetScale: number,
  explorationOrConnection?: ParticleFormation,
  seed = 9503
): { creation: ParticleFormation; creationFilaments: NeuralFilamentData } {
  const rand = createPrng(seed);
  const { splines, manifolds } = buildTechCatalog(seed + 31);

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
    if (rolePick <= 0.08) {
      // Restrained architectural depth micro-specks keeping black negative space clean
      const x = (rand() - 0.5) * 4.2;
      const y = (rand() - 0.5) * 2.5;
      const z = -1.4 + rand() * 2.5;
      const near = Math.max(0.15, (z + 1.4) / 2.5);
      let lum = 0.09 + 0.18 * near * rand();
      if (x < -0.68 && y < -0.38) lum *= 0.2;
      rawPos[i * 3] = x;
      rawPos[i * 3 + 1] = y;
      rawPos[i * 3 + 2] = z;
      rawMeta[i * 4] = lum;
      rawMeta[i * 4 + 1] = 0.38 + 0.28 * near;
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
    if (sampled.x < -0.68 && sampled.y < -0.38) {
      lum *= 0.22;
    }

    rawPos[i * 3] = sampled.x;
    rawPos[i * 3 + 1] = sampled.y;
    rawPos[i * 3 + 2] = sampled.z;

    rawMeta[i * 4] = lum;
    rawMeta[i * 4 + 1] = sampled.sizeScale;
    rawMeta[i * 4 + 2] = manifold.moduleRole;
    rawMeta[i * 4 + 3] = Math.min(0.95, manifold.buildOrderBase + u * 0.26);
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
