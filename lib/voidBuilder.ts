import type { ParticleFormation } from "./formationTypes";
import { createPrng } from "./prng";

/**
 * Generates an immediate, deterministic 3D infinite-space particle field for Phase A (The Void).
 * Distributes particles across foreground, middle-ground, and distant depth planes with
 * zero human silhouette, zero flat grid artifacts, and natural size/luminance variation.
 */
export function buildVoidFormation(
  count: number,
  seed = 9001
): ParticleFormation {
  const rand = createPrng(seed);
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);

  // Subtle organic anchor clusters in deep space so distribution feels vast and living
  const clusterCount = 14;
  const cx = new Float32Array(clusterCount);
  const cy = new Float32Array(clusterCount);
  const cz = new Float32Array(clusterCount);
  for (let c = 0; c < clusterCount; c++) {
    cx[c] = (rand() - 0.5) * 4.4;
    cy[c] = (rand() - 0.5) * 2.8;
    cz[c] = -3.8 + rand() * 5.2;
  }

  for (let i = 0; i < count; i++) {
    const p3 = i * 3;
    const p4 = i * 4;
    // Reserve pSeed === 0.0 strictly for particle 0 so the shader identifies the single final spark uniformly across all tiers
    const pSeed = i === 0 ? 0.0 : 0.0002 + rand() * 0.9998;
    const layerRoll = rand();

    let x: number;
    let y: number;
    let z: number;
    let depthFactor: number;

    if (layerRoll < 0.14) {
      // Foreground depth layer (closer to camera, slightly softer & larger)
      x = (rand() - 0.5) * 4.8;
      y = (rand() - 0.5) * 3.2;
      z = 0.65 + rand() * 1.65;
      depthFactor = 0.85 + rand() * 0.15;
    } else if (layerRoll < 0.56) {
      // Middle-ground spatial volume with subtle organic clustering
      const useCluster = rand() < 0.35;
      if (useCluster) {
        const cl = Math.floor(rand() * clusterCount);
        const angle = rand() * Math.PI * 2;
        const radius = Math.pow(rand(), 0.7) * 1.15;
        x = cx[cl] + Math.cos(angle) * radius;
        y = cy[cl] + Math.sin(angle) * radius * 0.78;
        z = cz[cl] + (rand() - 0.5) * 1.4;
      } else {
        x = (rand() - 0.5) * 5.6;
        y = (rand() - 0.5) * 3.8;
        z = -1.6 + rand() * 2.2;
      }
      depthFactor = 0.42 + rand() * 0.38;
    } else {
      // Distant faint deep-space particles
      x = (rand() - 0.5) * 8.2;
      y = (rand() - 0.5) * 5.6;
      z = -6.2 + rand() * 4.5;
      depthFactor = 0.08 + rand() * 0.28;
    }

    positions[p3] = x;
    positions[p3 + 1] = y;
    positions[p3 + 2] = z;

    // Restrained void luminance so space feels deep and quiet rather than noisy
    const lum =
      depthFactor > 0.8
        ? 0.28 + rand() * 0.44
        : depthFactor > 0.38
          ? 0.18 + rand() * 0.42
          : 0.08 + rand() * 0.26;

    const sizeScale =
      depthFactor > 0.8
        ? 0.95 + rand() * 0.55
        : depthFactor > 0.38
          ? 0.65 + rand() * 0.45
          : 0.45 + rand() * 0.32;

    meta[p4] = lum;
    meta[p4 + 1] = sizeScale;
    meta[p4 + 2] = depthFactor;
    meta[p4 + 3] = pSeed;
  }

  return {
    id: "the-void",
    count,
    aspect: 16 / 9,
    worldWidth: 6.4,
    worldHeight: 3.6,
    positions,
    meta,
  };
}
