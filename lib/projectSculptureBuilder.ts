import type { ProjectSculptureKind } from "../config/portfolioContent";

export interface ProjectFormationData {
  readonly kind: ProjectSculptureKind;
  readonly particleCount: number;
  readonly lineVertexCount: number;
  /** Interleaved xyz positions (`particleCount * 3`). */
  readonly positions: Float32Array;
  /** Interleaved `[luminance, size, seed, role]` (`particleCount * 4`). */
  readonly meta: Float32Array;
  /** Interleaved line endpoint pairs (`lineVertexCount * 3`). */
  readonly linePositions: Float32Array;
  /** Per-vertex brightness (`lineVertexCount`). */
  readonly lineAlphas: Float32Array;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class FormationWriter {
  readonly positions: Float32Array;
  readonly meta: Float32Array;
  readonly linePositions: Float32Array;
  readonly lineAlphas: Float32Array;
  readonly pCount: number;
  readonly lSegMax: number;
  pIdx = 0;
  lIdx = 0;
  readonly rand: () => number;

  constructor(particleCount: number, lineSegments: number, seed: number) {
    this.pCount = particleCount;
    this.lSegMax = lineSegments;
    this.positions = new Float32Array(particleCount * 3);
    this.meta = new Float32Array(particleCount * 4);
    this.linePositions = new Float32Array(lineSegments * 6);
    this.lineAlphas = new Float32Array(lineSegments * 2);
    this.rand = mulberry32(seed);
  }

  addPoint(
    x: number,
    y: number,
    z: number,
    lum: number,
    size: number,
    role = 0.5
  ) {
    if (this.pIdx >= this.pCount) return;
    const i3 = this.pIdx * 3;
    const i4 = this.pIdx * 4;
    this.positions[i3] = x;
    this.positions[i3 + 1] = y;
    this.positions[i3 + 2] = z;
    this.meta[i4] = lum;
    this.meta[i4 + 1] = size;
    this.meta[i4 + 2] = this.rand();
    this.meta[i4 + 3] = role;
    this.pIdx++;
  }

  addSeg(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    alpha: number
  ) {
    if (this.lIdx >= this.lSegMax) return;
    const i6 = this.lIdx * 6;
    const i2 = this.lIdx * 2;
    this.linePositions[i6] = x0;
    this.linePositions[i6 + 1] = y0;
    this.linePositions[i6 + 2] = z0;
    this.linePositions[i6 + 3] = x1;
    this.linePositions[i6 + 4] = y1;
    this.linePositions[i6 + 5] = z1;
    this.lineAlphas[i2] = alpha;
    this.lineAlphas[i2 + 1] = alpha;
    this.lIdx++;
  }

  addDotLine(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    dots: number,
    lum: number,
    size: number,
    role = 0.65,
    jitter = 0.004,
    withSeg = false,
    segAlpha = 0.24
  ) {
    if (withSeg) this.addSeg(x0, y0, z0, x1, y1, z1, segAlpha);
    const n = Math.max(2, dots);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      this.addPoint(
        x0 + (x1 - x0) * t + (this.rand() - 0.5) * jitter,
        y0 + (y1 - y0) * t + (this.rand() - 0.5) * jitter,
        z0 + (z1 - z0) * t + (this.rand() - 0.5) * jitter,
        lum * (0.9 + this.rand() * 0.16),
        size * (0.92 + this.rand() * 0.16),
        role
      );
    }
  }

  addWireBox(
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    dotsPerEdge: number,
    lum: number,
    size: number,
    role = 0.6,
    withSegs = true,
    segAlpha = 0.26
  ) {
    const hw = w * 0.5;
    const hh = h * 0.5;
    const hd = d * 0.5;
    const corners: [number, number, number][] = [
      [cx - hw, cy - hh, cz - hd],
      [cx + hw, cy - hh, cz - hd],
      [cx + hw, cy + hh, cz - hd],
      [cx - hw, cy + hh, cz - hd],
      [cx - hw, cy - hh, cz + hd],
      [cx + hw, cy - hh, cz + hd],
      [cx + hw, cy + hh, cz + hd],
      [cx - hw, cy + hh, cz + hd],
    ];
    const edges: [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 4],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ];
    for (const [a, b] of edges) {
      this.addDotLine(
        corners[a][0],
        corners[a][1],
        corners[a][2],
        corners[b][0],
        corners[b][1],
        corners[b][2],
        dotsPerEdge,
        lum,
        size,
        role,
        0.003,
        withSegs,
        segAlpha
      );
    }
  }

  addWindowUnit(
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    normalAxis: "z+" | "z-" | "x+" | "x-",
    dotsPerSide: number,
    lum: number,
    size: number
  ) {
    const hw = w * 0.5;
    const hh = h * 0.5;
    if (normalAxis === "z+" || normalAxis === "z-") {
      this.addDotLine(cx - hw, cy - hh, cz, cx + hw, cy - hh, cz, dotsPerSide, lum, size, 0.85, 0.002);
      this.addDotLine(cx - hw, cy + hh, cz, cx + hw, cy + hh, cz, dotsPerSide, lum, size, 0.85, 0.002);
      this.addDotLine(cx - hw, cy - hh, cz, cx - hw, cy + hh, cz, dotsPerSide, lum * 0.94, size, 0.85, 0.002);
      this.addDotLine(cx + hw, cy - hh, cz, cx + hw, cy + hh, cz, dotsPerSide, lum * 0.94, size, 0.85, 0.002);
      // Center vertical mullion + horizontal transom
      this.addDotLine(cx, cy - hh, cz, cx, cy + hh, cz, Math.max(3, dotsPerSide - 1), lum * 0.72, size * 0.85, 0.82, 0.002);
      this.addDotLine(cx - hw, cy + hh * 0.15, cz, cx + hw, cy + hh * 0.15, cz, Math.max(3, dotsPerSide - 1), lum * 0.68, size * 0.82, 0.82, 0.002);
    } else {
      this.addDotLine(cx, cy - hh, cz - hw, cx, cy - hh, cz + hw, dotsPerSide, lum, size, 0.85, 0.002);
      this.addDotLine(cx, cy + hh, cz - hw, cx, cy + hh, cz + hw, dotsPerSide, lum, size, 0.85, 0.002);
      this.addDotLine(cx, cy - hh, cz - hw, cx, cy + hh, cz - hw, dotsPerSide, lum * 0.94, size, 0.85, 0.002);
      this.addDotLine(cx, cy - hh, cz + hw, cx, cy + hh, cz + hw, dotsPerSide, lum * 0.94, size, 0.85, 0.002);
      this.addDotLine(cx, cy - hh, cz, cx, cy + hh, cz, Math.max(3, dotsPerSide - 1), lum * 0.7, size * 0.85, 0.82, 0.002);
    }
  }

  addCylinderShell(
    cx: number,
    yBottom: number,
    cz: number,
    rBottom: number,
    rTop: number,
    height: number,
    rings: number,
    ptsPerRing: number,
    lum: number,
    size: number,
    role = 0.7,
    fluteCount = 0
  ) {
    for (let r = 0; r < rings; r++) {
      const vt = rings === 1 ? 0.5 : r / (rings - 1);
      const y = yBottom + vt * height;
      const rad = rBottom + (rTop - rBottom) * vt;
      for (let i = 0; i < ptsPerRing; i++) {
        const ang = (i / ptsPerRing) * Math.PI * 2 + (r % 2) * (Math.PI / ptsPerRing);
        const fluteMod =
          fluteCount > 0 ? 1 + Math.cos(ang * fluteCount) * 0.06 : 1;
        this.addPoint(
          cx + Math.cos(ang) * rad * fluteMod,
          y,
          cz + Math.sin(ang) * rad * fluteMod,
          lum * (0.86 + this.rand() * 0.18),
          size,
          role
        );
      }
    }
  }

  addSurfaceGrid(
    xMin: number,
    xMax: number,
    yMin: number,
    yMax: number,
    zMin: number,
    zMax: number,
    nx: number,
    ny: number,
    lum: number,
    size: number,
    role = 0.45,
    jitter = 0.012
  ) {
    for (let ix = 0; ix < nx; ix++) {
      const u = nx === 1 ? 0.5 : ix / (nx - 1);
      for (let iy = 0; iy < ny; iy++) {
        const v = ny === 1 ? 0.5 : iy / (ny - 1);
        this.addPoint(
          xMin + (xMax - xMin) * u + (this.rand() - 0.5) * jitter,
          yMin + (yMax - yMin) * v + (this.rand() - 0.5) * jitter,
          zMin + (zMax - zMin) * ((u + v) * 0.5) + (this.rand() - 0.5) * jitter,
          lum * (0.84 + this.rand() * 0.2),
          size,
          role
        );
      }
    }
  }

  finishSurface() {
    // Complete the fixed morph budget on subject surfaces, preserving feature density.
    const sampled = this.pIdx;
    while (this.pIdx < this.pCount) {
      const source = Math.floor(this.rand() * sampled);
      const p = source * 3, m = source * 4;
      this.addPoint(this.positions[p] + (this.rand() - 0.5) * 0.014,
        this.positions[p + 1] + (this.rand() - 0.5) * 0.014,
        this.positions[p + 2] + (this.rand() - 0.5) * 0.012,
        this.meta[m] * 0.78, this.meta[m + 1] * 0.85, this.meta[m + 3]);
    }
  }

  toResult(kind: ProjectSculptureKind): ProjectFormationData {
    return {
      kind,
      particleCount: this.pCount,
      lineVertexCount: this.lSegMax * 2,
      positions: this.positions,
      meta: this.meta,
      linePositions: this.linePositions,
      lineAlphas: this.lineAlphas,
    };
  }
}

/**
 * 1) COLLEGIAX — Unmistakable multi-story classical-modern college campus building:
 * - 3-story symmetrical academic central hall + 2-story flanking wings
 * - Projecting front entrance portico with 4 fluted classical columns & triangular pediment
 * - Grand descending front entrance steps & central arched doors
 * - Rooftop clock cupola & spire
 * - Repeating bays of framed mullioned classroom windows across every facade
 * - Campus courtyard plaza, pathways, and subtle tree canopies flanking wings
 */
function buildCollegiax(
  pCount: number,
  lSegs: number,
  seed: number,
  isMobile: boolean
): ProjectFormationData {
  const w = new FormationWriter(pCount, lSegs, seed);
  const dense = isMobile ? 10 : 18;
  const winDot = isMobile ? 4 : 6;

  // Main central academic hall (3 stories: x [-0.88..0.88], y [-0.60..0.60], z [-0.42..0.42])
  w.addWireBox(0, 0.0, 0, 1.76, 1.2, 0.84, dense + 4, 0.86, 1.18, 0.72, true, 0.3);
  // Horizontal floor cornices & roof balustrade
  for (const fy of [-0.6, -0.2, 0.2, 0.58, 0.64]) {
    w.addDotLine(-0.92, fy, 0.435, 0.92, fy, 0.435, dense + 6, 0.9, 1.14, 0.85, 0.002, true, 0.28);
    w.addDotLine(-0.92, fy, -0.435, 0.92, fy, -0.435, dense, 0.68, 0.98, 0.7, 0.003);
    w.addDotLine(-0.92, fy, -0.435, -0.92, fy, 0.435, Math.floor(dense * 0.65), 0.72, 1.0, 0.72, 0.003);
    w.addDotLine(0.92, fy, -0.435, 0.92, fy, 0.435, Math.floor(dense * 0.65), 0.72, 1.0, 0.72, 0.003);
  }

  // Symmetrical 2-story left & right academic wings (x [±0.88..±1.72], y [-0.60..0.24], z [-0.34..0.28])
  for (const side of [-1, 1] as const) {
    const wx = side * 1.3;
    w.addWireBox(wx, -0.18, -0.03, 0.84, 0.84, 0.62, dense, 0.82, 1.12, 0.68, true, 0.26);
    // Cornices on wings
    for (const fy of [-0.6, -0.2, 0.22, 0.28]) {
      w.addDotLine(wx - 0.44, fy, 0.295, wx + 0.44, fy, 0.295, dense, 0.88, 1.1, 0.82, 0.002, true, 0.24);
      w.addDotLine(wx - 0.44, fy, -0.355, wx + 0.44, fy, -0.355, dense - 3, 0.64, 0.92, 0.65, 0.003);
    }
    // Exterior bay windows on wing front & back (4 columns x 2 stories)
    const bayOffsets = [-0.3, -0.1, 0.1, 0.3];
    for (const bx of bayOffsets) {
      for (const wy of [-0.4, 0.02]) {
        w.addWindowUnit(wx + bx, wy, 0.29, 0.13, 0.22, "z+", winDot, 0.92, 1.04);
        w.addWindowUnit(wx + bx, wy, -0.345, 0.13, 0.22, "z-", Math.max(3, winDot - 1), 0.66, 0.9);
      }
      // Pilaster strip between window bays
      w.addDotLine(wx + bx + 0.1, -0.6, 0.29, wx + bx + 0.1, 0.22, 0.29, dense - 3, 0.72, 0.94, 0.62, 0.002);
    }
    // Outer wing end windows
    const endX = side * 1.725;
    for (const wz of [-0.14, 0.08]) {
      for (const wy of [-0.4, 0.02]) {
        w.addWindowUnit(endX, wy, wz, 0.14, 0.22, side > 0 ? "x+" : "x-", Math.max(3, winDot - 1), 0.78, 0.96);
      }
    }
  }

  // Central Hall windows flanking portico (left & right of center portico on 3 floors)
  for (const wx of [-0.74, -0.58, 0.58, 0.74]) {
    for (const wy of [-0.4, 0.0, 0.4]) {
      w.addWindowUnit(wx, wy, 0.43, 0.11, 0.22, "z+", winDot, 0.94, 1.06);
      w.addWindowUnit(wx, wy, -0.43, 0.11, 0.22, "z-", Math.max(3, winDot - 1), 0.66, 0.9);
    }
  }
  // Third floor windows above portico roof
  for (const wx of [-0.34, -0.17, 0, 0.17, 0.34]) {
    w.addWindowUnit(wx, 0.4, 0.43, 0.11, 0.2, "z+", winDot, 0.94, 1.06);
  }

  // Projecting Portico Base + 4 Classical Columns + Pediment (z [0.42..0.74])
  const colXs = [-0.42, -0.15, 0.15, 0.42];
  for (const cx of colXs) {
    // Fluted column shaft
    w.addCylinderShell(cx, -0.56, 0.68, 0.044, 0.038, 0.76, isMobile ? 8 : 13, isMobile ? 8 : 12, 0.96, 1.14, 0.9, 6);
    // Column plinth & capital ring
    w.addWireBox(cx, -0.58, 0.68, 0.11, 0.06, 0.11, 3, 0.94, 1.06, 0.88, false);
    w.addWireBox(cx, 0.21, 0.68, 0.12, 0.05, 0.12, 3, 0.96, 1.1, 0.88, false);
  }
  // Portico entablature & triangular pediment
  w.addDotLine(-0.5, 0.25, 0.72, 0.5, 0.25, 0.72, dense + 4, 0.96, 1.18, 0.9, 0.002, true, 0.36);
  w.addDotLine(-0.5, 0.25, 0.43, -0.5, 0.25, 0.72, 6, 0.86, 1.05, 0.82, 0.002, true, 0.28);
  w.addDotLine(0.5, 0.25, 0.43, 0.5, 0.25, 0.72, 6, 0.86, 1.05, 0.82, 0.002, true, 0.28);
  // Triangular pediment gable front & ridge back
  w.addDotLine(-0.52, 0.26, 0.72, 0, 0.54, 0.72, dense, 0.98, 1.2, 0.92, 0.002, true, 0.36);
  w.addDotLine(0.52, 0.26, 0.72, 0, 0.54, 0.72, dense, 0.98, 1.2, 0.92, 0.002, true, 0.36);
  w.addDotLine(-0.44, 0.28, 0.71, 0, 0.49, 0.71, dense - 3, 0.76, 1.0, 0.84, 0.002);
  w.addDotLine(0.44, 0.28, 0.71, 0, 0.49, 0.71, dense - 3, 0.76, 1.0, 0.84, 0.002);
  w.addDotLine(0, 0.54, 0.72, 0, 0.54, 0.43, 8, 0.9, 1.1, 0.86, 0.002, true, 0.3);

  // Grand arched main entrance doors inside portico
  w.addDotLine(-0.14, -0.6, 0.435, -0.14, -0.22, 0.435, 8, 0.96, 1.14, 0.9);
  w.addDotLine(0.14, -0.6, 0.435, 0.14, -0.22, 0.435, 8, 0.96, 1.14, 0.9);
  w.addDotLine(0, -0.6, 0.435, 0, -0.12, 0.435, 9, 0.82, 1.0, 0.85);
  for (let a = 0; a <= 12; a++) {
    const th = (a / 12) * Math.PI;
    w.addPoint(Math.cos(th) * 0.14, -0.22 + Math.sin(th) * 0.12, 0.435, 0.98, 1.12, 0.9);
  }

  // Rooftop Clock Cupola / Lantern & Spire (y [0.64..1.42])
  w.addWireBox(0, 0.74, 0, 0.46, 0.2, 0.46, 8, 0.9, 1.12, 0.82, true, 0.3);
  w.addWireBox(0, 0.94, 0, 0.32, 0.2, 0.32, 7, 0.92, 1.14, 0.86, true, 0.32);
  // Clock face ring on front & sides of cupola
  const clockPts = isMobile ? 14 : 20;
  for (let i = 0; i < clockPts; i++) {
    const a = (i / clockPts) * Math.PI * 2;
    w.addPoint(Math.cos(a) * 0.075, 0.94 + Math.sin(a) * 0.075, 0.168, 0.98, 1.08, 0.94);
  }
  w.addDotLine(0, 0.94, 0.17, 0.04, 0.97, 0.17, 4, 0.98, 1.0, 0.94);
  w.addDotLine(0, 0.94, 0.17, 0, 0.99, 0.17, 4, 0.98, 1.0, 0.94);
  // Dome ribs + Spire
  for (let rib = 0; rib < 6; rib++) {
    const ra = (rib / 6) * Math.PI * 2;
    for (let s = 0; s <= 7; s++) {
      const vt = s / 7;
      const rr = Math.cos(vt * Math.PI * 0.5) * 0.16;
      const ry = 1.04 + Math.sin(vt * Math.PI * 0.5) * 0.18;
      w.addPoint(Math.cos(ra) * rr, ry, Math.sin(ra) * rr, 0.94, 1.08, 0.88);
    }
  }
  w.addDotLine(0, 1.22, 0, 0, 1.44, 0, 7, 1.0, 1.24, 0.95, 0.001, true, 0.38);

  // 5 Descending Grand Entrance Steps + Campus Grounds & Courtyard Walkways
  for (let st = 0; st < 5; st++) {
    const sy = -0.61 - st * 0.036;
    const sz = 0.72 + st * 0.075;
    const sw = 0.54 + st * 0.045;
    w.addDotLine(-sw, sy, sz, sw, sy, sz, dense + 4, 0.92 - st * 0.05, 1.06, 0.82, 0.002, true, 0.24);
  }
  // Plaza courtyard perimeter & converging student walkway axis
  w.addDotLine(-1.95, -0.78, 1.15, 1.95, -0.78, 1.15, dense * 2, 0.52, 0.9, 0.35, 0.004, true, 0.18);
  w.addDotLine(-1.95, -0.78, -0.58, 1.95, -0.78, -0.58, dense + 6, 0.38, 0.82, 0.28, 0.005);
  w.addDotLine(-0.34, -0.78, 1.04, -0.52, -0.78, 1.48, 10, 0.68, 0.96, 0.45, 0.003, true, 0.2);
  w.addDotLine(0.34, -0.78, 1.04, 0.52, -0.78, 1.48, 10, 0.68, 0.96, 0.45, 0.003, true, 0.2);

  // Architectural wall & roof particle grain fill so building mass reads solidly in 3D
  w.addSurfaceGrid(-0.84, 0.84, -0.56, 0.54, 0.42, 0.42, isMobile ? 18 : 28, isMobile ? 10 : 15, 0.46, 0.92, 0.4, 0.012);
  for (const side of [-1, 1] as const) {
    w.addSurfaceGrid(side * 0.9, side * 1.7, -0.56, 0.2, 0.28, 0.28, isMobile ? 11 : 17, isMobile ? 7 : 11, 0.42, 0.88, 0.38, 0.012);
    // Subtle campus tree cluster flanking the outer corner of each wing
    const tx = side * 1.92;
    const tz = 0.42;
    w.addDotLine(tx, -0.78, tz, tx, -0.32, tz, 7, 0.58, 0.94, 0.42, 0.004);
    const canopyPts = isMobile ? 85 : 155;
    for (let c = 0; c < canopyPts; c++) {
      const th = w.rand() * Math.PI * 2;
      const ph = Math.acos(2 * w.rand() - 1);
      const cr = 0.1 + Math.pow(w.rand(), 0.55) * 0.18;
      w.addPoint(
        tx + Math.sin(ph) * Math.cos(th) * cr,
        -0.14 + Math.cos(ph) * cr * 0.88,
        tz + Math.sin(ph) * Math.sin(th) * cr,
        0.5 + w.rand() * 0.28,
        0.82 + w.rand() * 0.42,
        0.34
      );
    }
  }

  // Sample masonry courses and roof planes. Recesses leave dark window openings.
  const masonry = Math.floor((pCount - w.pIdx) * 0.88);
  for (let i = 0; i < masonry; i++) {
    const x = (w.rand() - 0.5) * 3.42;
    const central = Math.abs(x) < 0.88;
    const height = central ? 0.60 : 0.24;
    const front = central ? 0.42 : 0.28;
    if (w.rand() < 0.22) {
      w.addPoint(x, height, front - w.rand() * (central ? 0.84 : 0.62), 0.61, 1, 0.6);
      continue;
    }
    const y = -0.58 + (height + 0.58) * Math.floor(w.rand() * 70) / 69;
    const wingX = Math.abs(x) - 1.3;
    const bays = central ? [0.58, 0.74] : [-0.3, -0.1, 0.1, 0.3];
    const inBay = bays.some(bay => Math.abs((central ? Math.abs(x) : wingX) - bay) < 0.065);
    const windowOpening = inBay && [-0.4, central ? 0 : 0.02, 0.4].some(row => Math.abs(y-row) < 0.11);
    if (windowOpening || (central && Math.abs(x) < 0.45 && y < 0.51)) continue;
    w.addPoint(x, y, front - 0.008, 0.48 + w.rand() * 0.2, 1.04, 0.41);
  }
  w.finishSurface();
  return w.toResult("collegiax-campus");
}

/**
 * 2) AI SOCIAL OS — Clear 4-stage multi-agent workflow sculpture:
 * Research Intake Funnel -> Central AI Compute Chip/Lattice -> Visual Deck + Approval Gate -> 3 Scheduled Output Nodes
 */
function buildAISocialOS(
  pCount: number,
  lSegs: number,
  seed: number,
  isMobile: boolean
): ProjectFormationData {
  const w = new FormationWriter(pCount, lSegs, seed);
  const segPts = isMobile ? 12 : 20;

  // All faces point toward the visitor. Branches separate the research, draft,
  // review and publication stages spatially, like traces on a circuit board.
  const stroke = (x: number, y: number, x2: number, y2: number, z = 0.12, light = 0.85) =>
    w.addDotLine(x, y, z, x2, y2, z, Math.max(5, Math.ceil(Math.hypot(x2-x, y2-y) * 75)),
      light, 1.08, 0.82, 0.003, true, light * 0.28);
  const card = (x: number, y: number, width: number, height: number) =>
    w.addWireBox(x, y, 0, width, height, 0.15, segPts, 0.79, 1, 0.73, true, 0.22);
  // A ceramic processor package with inset die, forty gull-wing pins, and AI engraving.
  const chipX = -0.47;
  w.addWireBox(chipX, 0, 0, 0.84, 0.83, 0.24, segPts, 0.9, 1.1);
  w.addWireBox(chipX, 0, 0.15, 0.61, 0.60, 0.09, segPts, 0.94, 1.14);
  for (let i = 0; i < 10; i++) {
    const t = (i-4.5)*0.077;
    for (const side of [-1,1]) {
      stroke(chipX+t, side*0.415, chipX+t, side*0.52, 0.04);
      stroke(chipX+side*0.42,t,chipX+side*0.53,t,0.04);
    }
  }
  stroke(-0.69,-0.13,-0.59,0.14,0.21,1); stroke(-0.59,0.14,-0.49,-0.13,0.21,1);
  stroke(-0.65,-0.025,-0.53,-0.025,0.21,1); stroke(-0.36,-0.13,-0.36,0.14,0.21,1);
  // Stacked research sheets, draft thumbnail and a text document.
  for (let i=0;i<3;i++) card(-1.57+i*0.045,0.27+i*0.05,0.47,0.58);
  for (let i=0;i<4;i++) stroke(-1.64,0.52-i*0.11,-1.34,0.52-i*0.11);
  for (const y of [-0.62,0.63]) card(0.46,y,0.56,0.39);
  stroke(0.23,0.49,0.40,0.68); stroke(0.40,0.68,0.49,0.58);stroke(0.49,0.58,0.58,0.66);stroke(0.58,0.66,0.69,0.51);
  for (let i=0;i<3;i++) stroke(0.24,-0.52-i*0.10,0.65-i*0.03,-0.52-i*0.10);
  // The approval seal is a checkmark in a raised circular bezel.
  for(let i=0;i<48;i++){
    const t=i*Math.PI/24, t2=(i+1)*Math.PI/24;
    stroke(1.08+0.19*Math.cos(t),0.19*Math.sin(t),1.08+0.19*Math.cos(t2),0.19*Math.sin(t2));
  }
  stroke(0.96,0,1.04,-0.08); stroke(1.04,-0.08,1.20,0.10);
  for(const y of [-0.50,0,0.50]){
    card(1.76,y,0.32,0.24);
    stroke(1.42,0,1.42,y,-0.04,0.58);stroke(1.42,y,1.60,y,-0.04,0.63);
    stroke(1.65,y+0.045,1.86,y+0.045);stroke(1.65,y-0.045,1.80,y-0.045);
  }
  stroke(1.27,0,1.42,0,-0.04);
  for(const y of [-0.62,0.63]){
    stroke(-0.06,y*0.29,0.08,y*0.29,-0.035);stroke(0.08,y*0.29,0.08,y,-0.035);
    stroke(0.08,y,0.18,y,-0.035);stroke(0.74,y,0.88,y,-0.035);stroke(0.88,y,1.08,Math.sign(y)*0.19,-0.035);
  }
  stroke(-1.24,0.30,-1.10,0.30);stroke(-1.10,0.30,-1.10,0.08);stroke(-1.10,0.08,-0.94,0.08);
  const fill = Math.floor((pCount-w.pIdx)*0.60);
  for(let i=0;i<fill;i++){
    const dx=(w.rand()-0.5)*0.83, y=(w.rand()-0.5)*0.82;
    const lid=Math.abs(dx)<0.30 && Math.abs(y)<0.29;
    w.addPoint(chipX+dx,y,lid ? 0.19 : 0.12,lid ? 0.30 : 0.48,0.92,0.45);
  }
  w.finishSurface();
  return w.toResult("ai-social-workflow");
}

/**
 * 3) PROPERTYHUB — Detailed cantilevered contemporary two-story modern house & villa:
 * - Wide stepped plinth, stone terrace & reflective courtyard pool
 * - Floor-to-ceiling glass curtain lower pavilion with crisp dark panes & mullions
 * - Cantilevered overhanging upper living volume with glass balcony balustrade
 * - Flat overhanging architectural roof + warm skylight band + open-riser staircase
 */
function buildPropertyHubVilla(
  pCount: number,
  lSegs: number,
  seed: number,
  isMobile: boolean
): ProjectFormationData {
  const w = new FormationWriter(pCount, lSegs, seed);
  const segPts = isMobile ? 11 : 18;
  const winDot = isMobile ? 4 : 6;

  // Ground terrace plinth & stepping stones (y = -0.74)
  w.addWireBox(0, -0.71, 0.12, 3.1, 0.07, 1.85, segPts + 4, 0.66, 1.0, 0.48, true, 0.24);

  // Foreground reflecting pool & ripple lines (left courtyard: x [-1.35..-0.12], z [0.35..0.95])
  w.addWireBox(-0.74, -0.67, 0.66, 1.18, 0.02, 0.56, segPts, 0.78, 1.04, 0.65, true, 0.28);
  for (let rz = 0; rz < 6; rz++) {
    const zPos = 0.44 + rz * 0.088;
    w.addDotLine(-1.26, -0.66, zPos, -0.22, -0.66, zPos, segPts, 0.48 + (rz % 2) * 0.18, 0.88, 0.55, 0.004);
  }

  // Lower Floor Living Pavilion (x [-1.20..1.18], y [-0.67..-0.02], z [-0.46..0.28])
  w.addWireBox(0, -0.345, -0.09, 2.38, 0.65, 0.74, segPts + 2, 0.86, 1.14, 0.74, true, 0.3);
  // Floor-to-ceiling sliding glass curtain wall bays on front facade
  const lowerMullions = [-1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05];
  for (const mx of lowerMullions) {
    w.addDotLine(mx, -0.66, 0.285, mx, -0.02, 0.285, segPts - 2, 0.9, 1.08, 0.84, 0.002, true, 0.26);
  }
  w.addDotLine(-1.18, -0.34, 0.285, 1.18, -0.34, 0.285, segPts * 2, 0.58, 0.9, 0.72, 0.002);
  // Welcoming entrance steps on front right (z [0.28..0.84], x [0.22..0.88])
  for (let st = 0; st < 4; st++) {
    const sy = -0.67 + st * 0.032;
    const sz = 0.78 - st * 0.12;
    w.addDotLine(0.24, sy, sz, 0.88, sy, sz, 10, 0.84, 1.02, 0.76, 0.002, true, 0.22);
  }

  // Cantilevered Mid Slab Fascia (prominent horizontal modernist plane at y = 0.02)
  w.addWireBox(0.18, 0.02, 0.06, 2.86, 0.085, 1.16, segPts + 4, 0.96, 1.22, 0.9, true, 0.34);

  // Cantilevered Upper Volume (x [-0.45..1.42], y [0.06..0.68], z [-0.46..0.60])
  w.addWireBox(0.485, 0.37, 0.07, 1.87, 0.62, 1.06, segPts + 3, 0.92, 1.18, 0.86, true, 0.34);
  // Upper panoramic windows & corner glass corner wrapping right side
  for (const ux of [-0.15, 0.25, 0.65, 1.05]) {
    w.addWindowUnit(ux, 0.37, 0.605, 0.32, 0.42, "z+", winDot, 0.94, 1.08);
  }
  for (const uz of [-0.12, 0.28]) {
    w.addWindowUnit(1.425, 0.37, uz, 0.28, 0.42, "x+", winDot, 0.92, 1.06);
  }

  // Left Rooftop Glass Balcony Terrace over lower left roof (x [-1.25..-0.45], z [0.0..0.62])
  w.addDotLine(-1.25, 0.28, 0.62, -0.45, 0.28, 0.62, 12, 0.9, 1.08, 0.86, 0.002, true, 0.28);
  w.addDotLine(-1.25, 0.28, -0.42, -1.25, 0.28, 0.62, 12, 0.86, 1.04, 0.82, 0.002, true, 0.26);
  for (const bx of [-1.25, -1.05, -0.85, -0.65, -0.45]) {
    w.addDotLine(bx, 0.06, 0.62, bx, 0.28, 0.62, 5, 0.84, 1.0, 0.8, 0.002);
  }

  // Thin Overhanging Flat Architectural Roof & Skylight Band (y = 0.72)
  w.addWireBox(0.48, 0.72, 0.08, 2.12, 0.06, 1.32, segPts + 4, 0.98, 1.24, 0.92, true, 0.36);
  w.addWireBox(0.45, 0.77, 0.04, 0.92, 0.035, 0.42, 8, 0.84, 1.02, 0.82, true, 0.24);

  // Diagonal Interior Architectural Feature Staircase inside glass pavilion
  for (let st = 0; st < 9; st++) {
    const stT = st / 8;
    const sx = -0.3 + stT * 0.66;
    const sy = -0.62 + stT * 0.6;
    w.addDotLine(sx, sy, -0.18, sx, sy, 0.04, 5, 0.88, 1.04, 0.84, 0.002);
  }

  // Architectural wall & ceiling facade particle grain
  w.addSurfaceGrid(0.485 - 0.9, 1.38, 0.08, 0.66, 0.6, 0.6, isMobile ? 16 : 26, isMobile ? 8 : 13, 0.44, 0.9, 0.38, 0.012);
  w.addSurfaceGrid(-1.15, 1.15, -0.64, -0.04, -0.42, 0.26, isMobile ? 16 : 26, isMobile ? 7 : 12, 0.38, 0.86, 0.34, 0.014);

  // Sample actual pavilion planes, leaving panoramic glass darker than masonry.
  const planes = Math.floor((pCount - w.pIdx) * 0.92);
  for (let i = 0; i < planes; i++) {
    const x = -0.58 + 2.12 * w.rand();
    const z = -0.58 + 1.32 * w.rand();
    const y = 0.06 + 0.62 * w.rand();
    const face = w.rand();
    if (face < 0.35) w.addPoint(x, 0.75, z, 0.58, 1, 0.57);
    else if (face < 0.58) w.addPoint(1.42, y, -0.46 + w.rand() * 1.06, 0.47, 1, 0.43);
    else if (face < 0.80) {
      const fx = -0.45 + 1.87 * w.rand();
      const glass = Math.abs(y - 0.37) < 0.21 && [-0.15,0.25,0.65,1.05].some(bay => Math.abs(fx-bay) < 0.16);
      w.addPoint(fx, y, 0.597, glass ? 0.19 : 0.72, 1, 0.62);
    } else w.addPoint((w.rand()-0.5)*3.1,-0.675,-0.80+w.rand()*1.85,0.36,0.91,0.36);
  }
  w.finishSurface();
  return w.toResult("propertyhub-villa");
}

/**
 * 4) RENEWABLE ENERGY CALCULATOR — Clear PV Solar Panel Array + Dual Tapered 3-Blade Wind Turbines:
 * - 3 angled photovoltaic solar panel frames with fine 4x6 cell grids on mounting pedestals
 * - 2 tall tapered cylindrical wind turbines with nacelles, nose cones & 3 crisp 120-degree rotor blades
 * - Collector energy bus routing energy from turbines + PV array to central power inverter/substation
 */
function buildRenewableSolarWind(
  pCount: number,
  lSegs: number,
  seed: number,
  isMobile: boolean
): ProjectFormationData {
  const w = new FormationWriter(pCount, lSegs, seed);
  const segPts = isMobile ? 12 : 18;

  // 3 Tilted Photovoltaic Solar Panels across lower-mid foreground
  const panelXs = [-0.95, -0.22, 0.51];
  const tilt = 0.52; // ~30 deg
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const pW = 0.58;
  const pH = 0.44;
  const baseZ = 0.44;
  const centerY = -0.34;

  for (const px of panelXs) {
    // Mounting pedestal posts
    w.addDotLine(px - 0.16, -0.76, baseZ - 0.04, px - 0.16, centerY, baseZ - 0.04, 6, 0.7, 0.96, 0.64, 0.002, true, 0.24);
    w.addDotLine(px + 0.16, -0.76, baseZ - 0.04, px + 0.16, centerY, baseZ - 0.04, 6, 0.7, 0.96, 0.64, 0.002, true, 0.24);

    // Transform local panel u, v into 3D tilted plane
    const toWorld = (u: number, v: number): [number, number, number] => [
      px + u * pW * 0.5,
      centerY + v * pH * 0.5 * sinT,
      baseZ - v * pH * 0.5 * cosT,
    ];

    // Panel outer borders + 4x6 photovoltaic grid lines
    const cBL = toWorld(-1, -1);
    const cBR = toWorld(1, -1);
    const cTR = toWorld(1, 1);
    const cTL = toWorld(-1, 1);
    w.addDotLine(...cBL, ...cBR, segPts, 0.96, 1.18, 0.9, 0.002, true, 0.36);
    w.addDotLine(...cTR, ...cTL, segPts, 0.96, 1.18, 0.9, 0.002, true, 0.36);
    w.addDotLine(...cBL, ...cTL, segPts, 0.94, 1.14, 0.88, 0.002, true, 0.34);
    w.addDotLine(...cBR, ...cTR, segPts, 0.94, 1.14, 0.88, 0.002, true, 0.34);

    for (let col = 1; col < 5; col++) {
      const u = -1 + (col / 5) * 2;
      const p0 = toWorld(u, -1);
      const p1 = toWorld(u, 1);
      w.addDotLine(...p0, ...p1, Math.max(6, segPts - 4), 0.78, 0.98, 0.82, 0.002);
    }
    for (let row = 1; row < 4; row++) {
      const v = -1 + (row / 4) * 2;
      const p0 = toWorld(-1, v);
      const p1 = toWorld(1, v);
      w.addDotLine(...p0, ...p1, Math.max(6, segPts - 4), 0.78, 0.98, 0.82, 0.002);
    }
    // Dense silicon cell texture dots
    const cellDots = isMobile ? 95 : 190;
    for (let d = 0; d < cellDots; d++) {
      const [wx, wy, wz] = toWorld((w.rand() - 0.5) * 1.94, (w.rand() - 0.5) * 1.94);
      w.addPoint(wx, wy, wz, 0.46 + w.rand() * 0.28, 0.84, 0.52);
    }
  }

  // 2 Tall Tapered Wind Turbines (left rear taller + right mid-foreground)
  const turbines = [
    { x: -1.16, z: -0.48, hubY: 0.66, bladeLen: 0.68, phase: 0.25 },
    { x: 1.18, z: -0.22, hubY: 0.52, bladeLen: 0.62, phase: 0.85 },
  ];
  for (const t of turbines) {
    // Concrete pad foundation
    w.addCylinderShell(t.x, -0.78, t.z, 0.14, 0.12, 0.06, 2, 16, 0.78, 1.0, 0.65);
    // Tapered tower
    w.addCylinderShell(t.x, -0.72, t.z, 0.056, 0.028, t.hubY + 0.72, isMobile ? 12 : 20, isMobile ? 9 : 14, 0.9, 1.12, 0.84);
    w.addDotLine(t.x, -0.72, t.z + 0.04, t.x, t.hubY, t.z + 0.02, segPts, 0.92, 1.14, 0.86, 0.002, true, 0.34);
    // Nacelle housing pointing +z slightly
    w.addWireBox(t.x, t.hubY + 0.01, t.z - 0.02, 0.09, 0.08, 0.22, 5, 0.94, 1.12, 0.88, true, 0.3);
    // Hub spinner cone
    w.addCylinderShell(t.x, t.hubY - 0.01, t.z + 0.11, 0.04, 0.015, 0.03, 3, 12, 0.98, 1.2, 0.94);

    // 3 Tapered Aerodynamic Rotor Blades (120 degrees apart in XY plane slightly tilted forward)
    const hubZ = t.z + 0.11;
    for (let b = 0; b < 3; b++) {
      const ang = t.phase + (b * Math.PI * 2) / 3;
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      const px = -dy;
      const py = dx;
      const tipX = t.x + dx * t.bladeLen;
      const tipY = t.hubY + dy * t.bladeLen;
      // Leading & trailing aerodynamic edges converging smoothly to tip
      const bladeSamples = isMobile ? 16 : 26;
      for (let s = 0; s <= bladeSamples; s++) {
        const u = s / bladeSamples;
        const chord = (1 - u * 0.84) * 0.046 * (u < 0.18 ? 0.55 + u * 2.5 : 1);
        const bx = t.x + dx * t.bladeLen * u;
        const by = t.hubY + dy * t.bladeLen * u;
        w.addPoint(bx + px * chord, by + py * chord, hubZ + u * 0.02, 0.96, 1.12, 0.9);
        w.addPoint(bx - px * chord * 0.45, by - py * chord * 0.45, hubZ, 0.82, 0.96, 0.84);
      }
      w.addSeg(t.x, t.hubY, hubZ, tipX, tipY, hubZ + 0.02, 0.36);
    }

    // Subtle faint swept rotor circle trace
    const sweepPts = isMobile ? 24 : 38;
    for (let s = 0; s < sweepPts; s++) {
      const a = (s / sweepPts) * Math.PI * 2;
      w.addPoint(
        t.x + Math.cos(a) * t.bladeLen,
        t.hubY + Math.sin(a) * t.bladeLen,
        hubZ + 0.01,
        0.24,
        0.74,
        0.25
      );
    }
  }

  // Substation transformer module + glowing underground energy collector conduits
  w.addWireBox(1.16, -0.64, 0.46, 0.3, 0.24, 0.26, 7, 0.92, 1.12, 0.85, true, 0.32);
  w.addDotLine(-1.16, -0.76, -0.48, -0.95, -0.76, baseZ, 12, 0.68, 0.96, 0.65, 0.004, true, 0.24);
  w.addDotLine(-0.95, -0.76, baseZ, 1.16, -0.76, 0.46, segPts + 4, 0.74, 0.98, 0.68, 0.004, true, 0.26);
  w.addDotLine(1.18, -0.76, -0.22, 1.16, -0.76, 0.46, 12, 0.7, 0.96, 0.65, 0.004, true, 0.24);

  // Subtle topographic terrain ridge lines across ground plane
  for (let rz = -3; rz <= 3; rz++) {
    const zPos = rz * 0.26;
    for (let xStep = -18; xStep <= 18; xStep++) {
      const gx = xStep * 0.1;
      const gy = -0.79 + Math.sin(gx * 1.4 + rz * 0.7) * 0.035;
      w.addPoint(gx, gy, zPos, 0.26 + Math.abs(Math.cos(gx)) * 0.14, 0.78, 0.22);
    }
  }

  w.finishSurface();
  return w.toResult("renewable-solar-wind");
}

/**
 * 5) GBM MRI CLASSIFICATION — Bilateral folded cerebral cortex + cerebellum + brainstem + orthogonal MRI slice planes:
 * - Two crisp hemispheres separated along longitudinal fissure (|x| > 0.045)
 * - Gyri/sulci folding waves shaping anatomical outer & inner brain cortex
 * - Distinct striated cerebellum & tapered brainstem below posterior base
 * - Orthogonal axial/coronal/sagittal diagnostic MRI bounding planes & scan reticle
 */
function buildGbmMriCortex(
  pCount: number,
  lSegs: number,
  seed: number,
  isMobile: boolean
): ProjectFormationData {
  const w = new FormationWriter(pCount, lSegs, seed);

  // Cortical hemispheres (~68% of particles)
  const cortexBudget = Math.floor(pCount * 0.68);
  for (let i = 0; i < cortexBudget; i++) {
    const hemi = i % 2 === 0 ? 1 : -1;
    // Uniform spherical shell + internal cortical gray/white matter depth
    const u = w.rand();
    const cosPhi = 2 * w.rand() - 1;
    const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
    const theta = w.rand() * Math.PI * 2;
    const isOuter = u < 0.74;
    const shell = isOuter ? 0.9 + w.rand() * 0.1 : 0.45 + w.rand() * 0.45;

    // Anatomical hemisphere base shape (wider at parietal, tapered frontal, tucked temporal lobe)
    let sx = Math.abs(Math.sin(theta) * sinPhi) * 0.56 * shell;
    let sy = cosPhi * 0.58 * shell;
    let sz = Math.cos(theta) * sinPhi * 0.84 * shell;

    // Gyri / sulci mathematical cortical folds on outer mantle
    const fold =
      Math.sin(sx * 16.0 + sz * 11.0 + sy * 7.5) *
      Math.cos(sz * 13.0 - sy * 10.5) *
      0.046 *
      shell;
    sx += Math.sign(sx || 1) * fold * 0.55;
    sy += fold * 0.6;
    sz += fold * 0.5;

    // Flatten medial wall cleanly along interhemispheric fissure (x gap >= 0.042)
    sx = Math.max(0.044, sx + 0.032);
    // Temporal lobe slight outward inferior bulge
    if (sy < -0.05 && sz > -0.15 && sz < 0.35) {
      sx += 0.08 * shell;
      sy -= 0.06 * shell;
    }

    const wx = hemi * sx;
    const wy = sy + 0.14;
    const wz = sz;

    // Outer sulcal ridges appear crisp & luminous; deep white matter softer
    const ridgeContrast = 0.5 + 0.5 * Math.sin(sx * 15 + sy * 12 + sz * 14);
    const lum = isOuter ? 0.62 + ridgeContrast * 0.36 : 0.32 + w.rand() * 0.25;
    const size = isOuter ? 0.94 + ridgeContrast * 0.34 : 0.78;
    w.addPoint(wx, wy, wz, lum, size, isOuter ? 0.86 : 0.48);
  }

  // Distinct Posterior Cerebellum (bilateral striated horizontal folia under occipital lobes)
  const cerebBudget = Math.floor(pCount * 0.1);
  for (let i = 0; i < cerebBudget; i++) {
    const hemi = i % 2 === 0 ? 1 : -1;
    const a = w.rand() * Math.PI * 2;
    const ph = Math.acos(2 * w.rand() - 1);
    const r = 0.68 + w.rand() * 0.32;
    const cx = hemi * (0.14 + Math.abs(Math.sin(ph) * Math.cos(a)) * 0.26 * r);
    const cy = -0.34 + Math.cos(ph) * 0.17 * r;
    const cz = -0.46 + Math.sin(ph) * Math.sin(a) * 0.22 * r;
    // Horizontal cerebellar folia bands
    const stria = 0.5 + 0.5 * Math.sin(cy * 68.0);
    w.addPoint(cx, cy, cz, 0.52 + stria * 0.42, 0.9 + stria * 0.22, 0.8);
  }

  // Descending Tapered Brainstem (Pons & Medulla)
  w.addCylinderShell(0, -0.78, -0.22, 0.068, 0.105, 0.44, isMobile ? 11 : 18, isMobile ? 10 : 14, 0.78, 1.0, 0.76);

  // Subtle diagnostic lesion / focal ROI cluster indicator (clean bright white reticle focus on right frontal-parietal lobe)
  const roiX = 0.32;
  const roiY = 0.34;
  const roiZ = 0.18;
  const roiRingPts = isMobile ? 18 : 28;
  for (let i = 0; i < roiRingPts; i++) {
    const a = (i / roiRingPts) * Math.PI * 2;
    w.addPoint(roiX + Math.cos(a) * 0.13, roiY + Math.sin(a) * 0.13, roiZ, 0.98, 1.26, 0.96);
    w.addPoint(roiX + Math.cos(a) * 0.13, roiY, roiZ + Math.sin(a) * 0.13, 0.9, 1.14, 0.94);
  }

  // Orthogonal MRI Diagnostic Bounding Slice Planes (Axial y=0.14, Coronal z=0.0, Sagittal x=0.0)
  const sliceDots = isMobile ? 14 : 22;
  const s = 1.06;
  // Axial horizontal slice frame (y = 0.14)
  w.addDotLine(-s, 0.14, -s, s, 0.14, -s, sliceDots, 0.74, 0.98, 0.78, 0.002, true, 0.28);
  w.addDotLine(s, 0.14, -s, s, 0.14, s, sliceDots, 0.74, 0.98, 0.78, 0.002, true, 0.28);
  w.addDotLine(s, 0.14, s, -s, 0.14, s, sliceDots, 0.74, 0.98, 0.78, 0.002, true, 0.28);
  w.addDotLine(-s, 0.14, s, -s, 0.14, -s, sliceDots, 0.74, 0.98, 0.78, 0.002, true, 0.28);

  // Coronal vertical slice frame (z = 0.0)
  w.addDotLine(-s, -0.78, 0, s, -0.78, 0, sliceDots, 0.56, 0.9, 0.68, 0.002, true, 0.2);
  w.addDotLine(-s, 0.88, 0, s, 0.88, 0, sliceDots, 0.56, 0.9, 0.68, 0.002, true, 0.2);
  w.addDotLine(-s, -0.78, 0, -s, 0.88, 0, sliceDots, 0.56, 0.9, 0.68, 0.002, true, 0.2);
  w.addDotLine(s, -0.78, 0, s, 0.88, 0, sliceDots, 0.56, 0.9, 0.68, 0.002, true, 0.2);

  // Stereotactic outer MRI gantry ring around axial equator
  const gantryPts = isMobile ? 48 : 84;
  for (let i = 0; i < gantryPts; i++) {
    const a = (i / gantryPts) * Math.PI * 2;
    w.addPoint(Math.cos(a) * 1.38, 0.14, Math.sin(a) * 1.38, 0.42 + (i % 6 === 0 ? 0.35 : 0), 0.9, 0.62);
  }

  w.finishSurface();
  return w.toResult("gbm-mri-cortex");
}

export function buildAllProjectFormations(
  isMobile: boolean
): Record<ProjectSculptureKind, ProjectFormationData> {
  const particleCount = isMobile ? 10500 : 21000;
  const lineSegments = isMobile ? 340 : 640;

  const builders: Record<
    ProjectSculptureKind,
    (p: number, l: number, s: number, m: boolean) => ProjectFormationData
  > = {
    "collegiax-campus": buildCollegiax,
    "ai-social-workflow": buildAISocialOS,
    "propertyhub-villa": buildPropertyHubVilla,
    "renewable-solar-wind": buildRenewableSolarWind,
    "gbm-mri-cortex": buildGbmMriCortex,
  };

  const seeds: Record<ProjectSculptureKind, number> = {
    "collegiax-campus": 1401,
    "ai-social-workflow": 1402,
    "propertyhub-villa": 1403,
    "renewable-solar-wind": 1404,
    "gbm-mri-cortex": 1405,
  };

  const out = {} as Record<ProjectSculptureKind, ProjectFormationData>;
  for (const kind of Object.keys(builders) as ProjectSculptureKind[]) {
    out[kind] = builders[kind](particleCount, lineSegments, seeds[kind], isMobile);
  }
  return out;
}

/**
 * Matches the vertex shader morph displacement at `morphT` so switching mid-flight
 * snapshots exact current positions and seamlessly transitions to a new project.
 */
export function snapshotCurrentMorphState(
  fromPos: Float32Array,
  fromMeta: Float32Array,
  toPos: Float32Array,
  toMeta: Float32Array,
  morphT: number,
  outPos: Float32Array,
  outMeta: Float32Array
): void {
  const n = Math.floor(fromPos.length / 3);
  const t = Math.max(0, Math.min(1, morphT));
  for (let i = 0; i < n; i++) {
    const i3 = i * 3;
    const i4 = i * 4;
    const seed = fromMeta[i4 + 2];
    const delay = seed * 0.22;
    const localT = Math.max(0, Math.min(1, (t - delay) / (1 - delay)));
    const eased = localT * localT * (3 - 2 * localT);
    const arc = Math.sin(eased * Math.PI);

    const bx = fromPos[i3] + (toPos[i3] - fromPos[i3]) * eased;
    const by = fromPos[i3 + 1] + (toPos[i3 + 1] - fromPos[i3 + 1]) * eased;
    const bz = fromPos[i3 + 2] + (toPos[i3 + 2] - fromPos[i3 + 2]) * eased;

    const swirl = (0.16 + 0.14 * seed) * arc * (seed < 0.5 ? 1 : -1);
    outPos[i3] = bx - (toPos[i3 + 2] - fromPos[i3 + 2]) * swirl;
    outPos[i3 + 1] = by + (seed - 0.5) * 0.28 * arc;
    outPos[i3 + 2] = bz + (toPos[i3] - fromPos[i3]) * swirl;

    outMeta[i4] = fromMeta[i4] + (toMeta[i4] - fromMeta[i4]) * eased;
    outMeta[i4 + 1] = fromMeta[i4 + 1] + (toMeta[i4 + 1] - fromMeta[i4 + 1]) * eased;
    outMeta[i4 + 2] = seed;
    outMeta[i4 + 3] = fromMeta[i4 + 3] + (toMeta[i4 + 3] - fromMeta[i4 + 3]) * eased;
  }
}
