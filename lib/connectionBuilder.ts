import type { NeuralFilamentData, ParticleFormation } from "./formationTypes";
import { createPrng } from "./prng";

interface NetworkNode {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly tier: 1 | 2 | 3; // 1 = outer cluster, 2 = inner hub, 3 = central focal nexus
  readonly homeCluster: number; // 0 = ambient, 0.25 = SW, 0.5 = AI, 0.75 = Emerging, 1.0 = Product
  readonly revealOrder: number;
  readonly lum: number;
}

interface NetworkSpline {
  readonly from: number;
  readonly to: number;
  readonly cx1: number;
  readonly cy1: number;
  readonly cz1: number;
  readonly cx2: number;
  readonly cy2: number;
  readonly cz2: number;
  readonly revealOrder: number;
  readonly lum: number;
  readonly homeCluster: number;
  readonly seed: number;
}

function evalCubicBezier(
  n0: NetworkNode,
  s: NetworkSpline,
  n1: NetworkNode,
  u: number
): [number, number, number] {
  const inv = 1 - u;
  const inv2 = inv * inv;
  const u2 = u * u;
  const b0 = inv2 * inv;
  const b1 = 3 * inv2 * u;
  const b2 = 3 * inv * u2;
  const b3 = u2 * u;
  return [
    b0 * n0.x + b1 * s.cx1 + b2 * s.cx2 + b3 * n1.x,
    b0 * n0.y + b1 * s.cy1 + b2 * s.cy2 + b3 * n1.y,
    b0 * n0.z + b1 * s.cz1 + b2 * s.cz2 + b3 * n1.z,
  ];
}

function buildCuratedNetwork(seed: number): {
  nodes: NetworkNode[];
  splines: NetworkSpline[];
} {
  const rand = createPrng(seed);
  const nodes: NetworkNode[] = [];

  // Tier 3 (Focal Nexus — 5 asymmetric braided anchors around (0.04, 0.06, 0.14))
  // Forms an open sculptural confluence rather than a solid sphere.
  const nexusCoords: [number, number, number][] = [
    [0.04, 0.06, 0.14],
    [-0.11, 0.14, 0.24],
    [0.18, 0.11, 0.04],
    [0.10, -0.09, 0.22],
    [-0.08, -0.06, 0.02],
  ];
  for (let i = 0; i < nexusCoords.length; i++) {
    nodes.push({
      id: nodes.length,
      x: nexusCoords[i][0],
      y: nexusCoords[i][1],
      z: nexusCoords[i][2],
      tier: 3,
      homeCluster: 1.0,
      revealOrder: 0.72 + i * 0.05,
      lum: i === 0 ? 0.98 : 0.86,
    });
  }

  // Tier 2 (Inner Hub Nodes — 11 organic staggered relays across 3D depth)
  const innerSpecs: [number, number, number, number, number][] = [
    [-0.56, 0.34, 0.30, 0.25, 0.24],
    [-0.42, 0.62, -0.28, 0.25, 0.36],
    [0.54, 0.30, -0.18, 0.5, 0.26],
    [0.44, 0.58, 0.34, 0.5, 0.42],
    [0.52, -0.26, 0.38, 0.75, 0.32],
    [0.24, -0.48, -0.24, 0.75, 0.48],
    [-0.28, -0.22, 0.30, 1.0, 0.20],
    [-0.46, -0.02, -0.32, 0.25, 0.52],
    [0.02, 0.48, -0.44, 0.0, 0.46],
    [0.78, 0.02, -0.42, 0.5, 0.56],
    [-0.08, -0.58, 0.12, 1.0, 0.58],
  ];
  for (const [x, y, z, cluster, rev] of innerSpecs) {
    nodes.push({
      id: nodes.length,
      x,
      y,
      z,
      tier: 2,
      homeCluster: cluster,
      revealOrder: rev,
      lum: 0.68 + rand() * 0.18,
    });
  }

  // Tier 1 (Outer Cluster Anchors derived smoothly from the 4 Exploration realms)
  // Keeping lower-left corner (x < -0.72, y < -0.45) completely open for dialogue typography.
  const outerSpecs: [number, number, number, number, number][] = [
    // Software Development cluster region
    [-1.12, 0.58, 0.24, 0.25, 0.10],
    [-0.92, 0.74, -0.18, 0.25, 0.18],
    [-1.24, 0.26, -0.24, 0.25, 0.30],
    [-0.76, 0.12, 0.46, 0.25, 0.14],
    // Artificial Intelligence cluster region
    [1.12, 0.44, -0.28, 0.5, 0.12],
    [0.88, 0.68, 0.14, 0.5, 0.22],
    [1.30, 0.24, -0.52, 0.5, 0.38],
    [1.18, 0.62, -0.64, 0.5, 0.54],
    // Emerging Technologies cluster region
    [0.98, -0.42, 0.46, 0.75, 0.16],
    [1.22, -0.24, 0.18, 0.75, 0.34],
    [0.76, -0.62, -0.18, 0.75, 0.44],
    [1.10, -0.66, 0.62, 0.75, 0.62],
    // Product Imagination cluster region
    [-0.14, -0.28, 0.18, 1.0, 0.08],
    [-0.36, -0.44, -0.10, 1.0, 0.28],
    [0.24, -0.26, -0.44, 1.0, 0.40],
    // Peripheral ambient horizon nodes for generous spatial breadth
    [-0.64, 0.88, -0.62, 0.0, 0.50],
    [0.42, 0.86, -0.68, 0.0, 0.55],
    [1.42, -0.02, -0.12, 0.0, 0.60],
    [-1.34, -0.06, 0.08, 0.0, 0.46],
    [0.32, -0.82, 0.34, 0.0, 0.64],
  ];
  for (const [x, y, z, cluster, rev] of outerSpecs) {
    nodes.push({
      id: nodes.length,
      x,
      y,
      z,
      tier: 1,
      homeCluster: cluster,
      revealOrder: rev,
      lum: 0.54 + rand() * 0.2,
    });
  }

  const splines: NetworkSpline[] = [];
  const edgeKeys = new Set<string>();

  const addSpline = (
    fromIdx: number,
    toIdx: number,
    revealOrder: number,
    lum: number,
    arcAmp = 0.22
  ) => {
    const key = `${fromIdx}->${toIdx}`;
    if (edgeKeys.has(key) || fromIdx === toIdx) return;
    edgeKeys.add(key);

    const a = nodes[fromIdx];
    const b = nodes[toIdx];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dy, dz) + 0.001;

    // Perpendicular organic curve control offsets
    const nx = -dy / len;
    const ny = dx / len;
    const sign1 = rand() < 0.5 ? -1 : 1;
    const s1 = arcAmp * (0.55 + rand() * 0.85) * sign1;
    const zBow1 = (rand() - 0.5) * arcAmp * 1.4;
    const zBow2 = (rand() - 0.5) * arcAmp * 1.4;

    const cx1 = a.x + dx * 0.32 + nx * s1 * len * 0.55;
    const cy1 = a.y + dy * 0.32 + ny * s1 * len * 0.55;
    const cz1 = a.z + dz * 0.32 + zBow1;

    const cx2 = a.x + dx * 0.68 + nx * s1 * len * 0.38;
    const cy2 = a.y + dy * 0.68 + ny * s1 * len * 0.38;
    const cz2 = a.z + dz * 0.68 + zBow2;

    splines.push({
      from: fromIdx,
      to: toIdx,
      cx1,
      cy1,
      cz1,
      cx2,
      cy2,
      cz2,
      revealOrder,
      lum,
      homeCluster: a.homeCluster !== 0 ? a.homeCluster : b.homeCluster,
      seed: rand(),
    });
  };

  // Node index helpers:
  // 0..4   = Tier 3 (Focal Nexus)
  // 5..15  = Tier 2 (Inner Hubs)
  // 16..35 = Tier 1 (Outer Cluster Anchors)

  // Phase A: Early Delicate Bridges (Tier 1 <-> Tier 2 & close cross-cluster pairs)
  // Reveal order 0.05..0.30
  const phaseAPairs: [number, number, number][] = [
    [19, 5, 0.06],  // SW -> inner SW hub
    [28, 11, 0.08], // Product -> inner Product hub
    [20, 7, 0.11],  // AI -> inner AI hub
    [24, 9, 0.14],  // Emerging -> inner Emerging hub
    [19, 28, 0.18], // SW <-> Product first delicate bridge
    [20, 24, 0.21], // AI <-> Emerging first delicate bridge
    [28, 9, 0.25],  // Product <-> Emerging bridge
    [16, 5, 0.27],  // SW core -> inner SW
    [21, 8, 0.29],  // AI upper -> inner AI
  ];
  for (const [a, b, rev] of phaseAPairs) {
    addSpline(a, b, rev, 0.54 + rand() * 0.16, 0.24);
  }

  // Phase B: Connecting Ideas — Branching 3D Sub-networks Merging Clusters
  // Reveal order 0.32..0.70
  const phaseBPairs: [number, number, number][] = [
    [16, 6, 0.33],
    [17, 6, 0.35],
    [18, 12, 0.37],
    [6, 13, 0.39],
    [13, 8, 0.41],
    [7, 13, 0.43],
    [22, 14, 0.45],
    [23, 8, 0.47],
    [14, 7, 0.49],
    [25, 14, 0.51],
    [26, 10, 0.53],
    [27, 9, 0.55],
    [29, 12, 0.57],
    [30, 10, 0.58],
    [10, 15, 0.60],
    [15, 11, 0.62],
    [5, 11, 0.64],
    [31, 6, 0.65],
    [32, 13, 0.66],
    [33, 14, 0.67],
    [34, 18, 0.68],
    [35, 15, 0.69],
    [17, 31, 0.50],
    [32, 21, 0.52],
    [33, 25, 0.56],
    [34, 19, 0.61],
    [35, 26, 0.63],
    [5, 12, 0.44],
    [9, 10, 0.46],
    [7, 8, 0.48],
    [11, 12, 0.54],
    [6, 7, 0.59],
  ];
  for (const [a, b, rev] of phaseBPairs) {
    addSpline(a, b, rev, 0.58 + rand() * 0.22, 0.26);
  }

  // Phase C: Purpose — Convergent Pathways Flowing Into the Central Focal Nexus
  // Note: `from` = hub/outer node (flowU=0), `to` = Tier 3 Focal Nexus node 0..4 (flowU=1)
  // Reveal order 0.68..1.00
  const phaseCPairs: [number, number, number][] = [
    [5, 1, 0.70],
    [11, 4, 0.72],
    [7, 2, 0.74],
    [9, 3, 0.75],
    [6, 1, 0.77],
    [8, 2, 0.78],
    [10, 3, 0.80],
    [12, 4, 0.81],
    [13, 0, 0.83],
    [14, 2, 0.84],
    [15, 3, 0.85],
    [5, 0, 0.87],
    [7, 0, 0.88],
    [9, 0, 0.89],
    [11, 0, 0.90],
    [19, 1, 0.91],
    [20, 2, 0.92],
    [24, 3, 0.93],
    [28, 4, 0.94],
    // Subtle inner braided arcs within the 5 Focal Nexus anchors
    [1, 0, 0.95],
    [2, 0, 0.96],
    [3, 0, 0.97],
    [4, 0, 0.98],
    [1, 2, 0.96],
    [3, 4, 0.97],
  ];
  for (const [a, b, rev] of phaseCPairs) {
    addSpline(a, b, rev, 0.76 + rand() * 0.24, 0.20);
  }

  return { nodes, splines };
}

/**
 * Generates Scene 4 (Connection) deterministic particle targets + organic curved GPU filament paths.
 * Maps particles smoothly from their Exploration clusters into coherent sub-networks, curved pathways,
 * and convergent luminous pathways leading toward the central focal nexus.
 */
export function buildConnectionFormation(
  targetCount: number,
  filamentBudgetScale: number,
  exploration?: ParticleFormation,
  seed = 8809
): { connection: ParticleFormation; connectionFilaments: NeuralFilamentData } {
  const rand = createPrng(seed);
  const { nodes, splines } = buildCuratedNetwork(seed + 19);

  // Build GPU LineSegments from splines
  const subSegs = Math.max(24, Math.round(40 * filamentBudgetScale));
  const totalSegments = splines.length * subSegs;
  const linePos = new Float32Array(totalSegments * 6);
  const lineMeta = new Float32Array(totalSegments * 8);

  let segCursor = 0;
  for (const spline of splines) {
    const n0 = nodes[spline.from];
    const n1 = nodes[spline.to];
    for (let s = 0; s < subSegs; s++) {
      const u0 = s / subSegs;
      const u1 = (s + 1) / subSegs;
      const [x0, y0, z0] = evalCubicBezier(n0, spline, n1, u0);
      const [x1, y1, z1] = evalCubicBezier(n0, spline, n1, u1);

      const v0 = segCursor * 6;
      linePos[v0] = x0;
      linePos[v0 + 1] = y0;
      linePos[v0 + 2] = z0;
      linePos[v0 + 3] = x1;
      linePos[v0 + 4] = y1;
      linePos[v0 + 5] = z1;

      const m0 = segCursor * 8;
      lineMeta[m0] = spline.lum;
      lineMeta[m0 + 1] = spline.revealOrder;
      lineMeta[m0 + 2] = u0;
      lineMeta[m0 + 3] = spline.seed;

      lineMeta[m0 + 4] = spline.lum;
      lineMeta[m0 + 5] = spline.revealOrder;
      lineMeta[m0 + 6] = u1;
      lineMeta[m0 + 7] = spline.seed;

      segCursor++;
    }
  }

  // Group splines and nodes by nearest Exploration cluster so each particle travels locally
  const clusterKeys = [0, 0.25, 0.5, 0.75, 1.0];
  const splinesByCluster = new Map<number, NetworkSpline[]>();
  const nodesByCluster = new Map<number, NetworkNode[]>();
  for (const k of clusterKeys) {
    splinesByCluster.set(
      k,
      splines.filter((s) => Math.abs(s.homeCluster - k) < 0.1 || k === 0)
    );
    nodesByCluster.set(
      k,
      nodes.filter((n) => Math.abs(n.homeCluster - k) < 0.1 || n.tier === 3 || k === 0)
    );
  }

  const positions = new Float32Array(targetCount * 3);
  const meta = new Float32Array(targetCount * 4);

  for (let i = 0; i < targetCount; i++) {
    const rawCluster = exploration ? exploration.meta[i * 4 + 2] : 0;
    const snappedCluster =
      rawCluster < 0.12
        ? 0
        : rawCluster < 0.37
          ? 0.25
          : rawCluster < 0.62
            ? 0.5
            : rawCluster < 0.87
              ? 0.75
              : 1.0;

    const cSplines = splinesByCluster.get(snappedCluster) ?? splines;
    const cNodes = nodesByCluster.get(snappedCluster) ?? nodes;

    let x = 0;
    let y = 0;
    let z = 0;
    let lum = 0.5;
    let sizeScale = 0.8;
    let revealOrder = 0.5;
    let flowU = 0.5;

    const role = rand();
    if (role < 0.54) {
      // Pathway-aligned particle tracing curved 3D trajectories
      const sp = cSplines[Math.floor(rand() * cSplines.length)];
      const n0 = nodes[sp.from];
      const n1 = nodes[sp.to];
      const u = rand();
      const [bx, by, bz] = evalCubicBezier(n0, sp, n1, u);
      const scatter = 0.0028 + (1 - sp.revealOrder) * 0.0022;
      x = bx + (rand() - 0.5) * scatter;
      y = by + (rand() - 0.5) * scatter;
      z = bz + (rand() - 0.5) * scatter;
      lum = Math.min(1, sp.lum * (0.58 + 0.38 * rand()));
      sizeScale = 0.54 + 0.30 * sp.revealOrder;
      revealOrder = sp.revealOrder;
      flowU = u;
    } else if (role < 0.86) {
      // Organic synaptic node cloud (pinpoint luminous core + soft fine halo)
      const nd = cNodes[Math.floor(rand() * cNodes.length)];
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const maxR = nd.tier === 3 ? 0.085 : nd.tier === 2 ? 0.062 : 0.052;
      const r = Math.pow(rand(), 1.85) * maxR;
      x = nd.x + r * Math.sin(phi) * Math.cos(theta);
      y = nd.y + r * Math.sin(phi) * Math.sin(theta);
      z = nd.z + r * Math.cos(phi);
      const coreFalloff = 1 - (r / maxR) * 0.72;
      lum = Math.min(1, nd.lum * (0.64 + 0.42 * coreFalloff));
      sizeScale = nd.tier === 3 ? 0.82 + 0.24 * coreFalloff : 0.62 + 0.26 * coreFalloff;
      revealOrder = nd.revealOrder;
      flowU = nd.tier === 3 ? 1.0 : nd.tier === 2 ? 0.62 : 0.25;
    } else {
      // Sparse deep spatial atmosphere preserving scale & negative space
      x = (rand() - 0.5) * 4.8;
      y = (rand() - 0.5) * 2.8;
      z = -2.0 + rand() * 3.2;
      const near = Math.max(0.15, (z + 2.0) / 3.2);
      lum = 0.14 + 0.24 * near * rand();
      sizeScale = 0.5 + 0.38 * near;
      revealOrder = 0.25 + rand() * 0.65;
      flowU = 0.0;
    }

    // Keep bottom-left dialogue zone quiet and uncluttered
    if (x < -0.72 && y < -0.45) {
      lum *= 0.25;
    }

    const p3 = i * 3;
    positions[p3] = x;
    positions[p3 + 1] = y;
    positions[p3 + 2] = z;

    const p4 = i * 4;
    meta[p4] = lum;
    meta[p4 + 1] = sizeScale;
    meta[p4 + 2] = revealOrder;
    meta[p4 + 3] = flowU;
  }

  return {
    connection: {
      id: "connection",
      count: targetCount,
      aspect: 3.6 / 2.2,
      worldWidth: 3.6,
      worldHeight: 2.2,
      positions,
      meta,
    },
    connectionFilaments: {
      segmentCount: totalSegments,
      positions: linePos,
      meta: lineMeta,
    },
  };
}
