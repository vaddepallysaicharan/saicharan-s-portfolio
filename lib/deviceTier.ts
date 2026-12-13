import type { QualityTier } from "./formationTypes";

export interface Capabilities {
  readonly webgl: boolean;
  readonly webgl2: boolean;
  readonly reducedMotion: boolean;
  readonly tier: QualityTier;
}

const CONSERVATIVE_MOBILE_COUNT = 45000;
const STANDARD_DESKTOP_COUNT = 75000;
const HIGH_DESKTOP_COUNT = 115000;
const MAX_SAFE_COUNT = 145000;

/**
 * Selects a conservative starting particle budget based on viewport, memory, and CPU cores.
 * Keeps mobile filament path density simplified (0.58x) for smooth 60 FPS on touch devices.
 */
export function selectQualityTier(width: number, search = ""): QualityTier {
  const params = new URLSearchParams(search);
  const overrideRaw = params.get("particles");
  const isMobile = width < 768;

  const nav =
    typeof navigator !== "undefined"
      ? (navigator as Navigator & { deviceMemory?: number })
      : undefined;
  const cores = nav?.hardwareConcurrency ?? 4;
  const memory = nav?.deviceMemory ?? 4;

  let tier: QualityTier;
  if (isMobile) {
    tier = {
      name: "mobile",
      particleCount: CONSERVATIVE_MOBILE_COUNT,
      filamentBudgetScale: 0.58,
      maxDpr: 1.5,
      isMobile: true,
    };
  } else if (cores >= 8 && memory >= 8) {
    tier = {
      name: "desktop-high",
      particleCount: HIGH_DESKTOP_COUNT,
      filamentBudgetScale: 1.0,
      maxDpr: 1.75,
      isMobile: false,
    };
  } else {
    tier = {
      name: "desktop-standard",
      particleCount: STANDARD_DESKTOP_COUNT,
      filamentBudgetScale: 0.82,
      maxDpr: 1.5,
      isMobile: false,
    };
  }

  if (overrideRaw) {
    const parsed = Number.parseInt(overrideRaw, 10);
    if (Number.isFinite(parsed) && parsed >= 5000 && parsed <= MAX_SAFE_COUNT) {
      return { ...tier, particleCount: parsed };
    }
  }

  return tier;
}

/**
 * Checks browser WebGL availability without leaving stray contexts active.
 */
export function probeWebGL(): { webgl: boolean; webgl2: boolean } {
  if (typeof document === "undefined") return { webgl: false, webgl2: false };
  try {
    const canvas = document.createElement("canvas");
    const gl2 = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false });
    if (gl2) {
      gl2.getExtension("WEBGL_lose_context")?.loseContext();
      return { webgl: true, webgl2: true };
    }
    const gl1 = canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });
    if (gl1) {
      gl1.getExtension("WEBGL_lose_context")?.loseContext();
      return { webgl: true, webgl2: false };
    }
    return { webgl: false, webgl2: false };
  } catch {
    return { webgl: false, webgl2: false };
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
