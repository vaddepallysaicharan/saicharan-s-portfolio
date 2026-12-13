/**
 * Deterministic PRNG (Mulberry32) and lightweight 3D spatial helpers.
 * Guarantees reproducible particle positions across reloads, tiers, and tests.
 */
export function createPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Computes a 30-bit 3D Morton code (10 bits per axis) for spatial index ordering.
 * Inputs are normalized to [0, 1].
 */
export function morton3D(nx: number, ny: number, nz: number): number {
  const expand = (v: number): number => {
    let x = Math.max(0, Math.min(1023, Math.floor(v * 1023)));
    x = (x | (x << 16)) & 0x030000ff;
    x = (x | (x << 8)) & 0x0300f00f;
    x = (x | (x << 4)) & 0x030c30c3;
    x = (x | (x << 2)) & 0x09249249;
    return x >>> 0;
  };
  return (expand(nx) | (expand(ny) << 1) | (expand(nz) << 2)) >>> 0;
}
