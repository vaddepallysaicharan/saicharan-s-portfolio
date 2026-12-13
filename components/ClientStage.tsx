"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CinematicController } from "../lib/cinematicController";
import { TIMELINE_TOTAL_DURATION } from "../lib/cinematicTimeline";
import {
  prefersReducedMotion,
  probeWebGL,
  selectQualityTier,
} from "../lib/deviceTier";
import type { QualityTier, SceneFormationsBundle } from "../lib/formationTypes";
import { loadSceneFormations } from "../lib/loadSceneFormations";
import { buildVoidFormation } from "../lib/voidBuilder";
import { IntroOverlay } from "./IntroOverlay";
import { PortraitScene } from "./PortraitScene";
import { WebGLFallback } from "./WebGLFallback";

export interface ClientStageProps {
  portraitSrc: string;
  mindRefSrc: string;
  narrationSrc?: string;
}

function readInitialSeekSec(): number | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const tRaw = params.get("t");
  if (tRaw !== null) {
    const parsed = Number.parseFloat(tRaw);
    if (Number.isFinite(parsed)) {
      return Math.max(0, Math.min(TIMELINE_TOTAL_DURATION, parsed));
    }
  }
  if (params.get("skipIntro") === "1") {
    return Math.max(0, TIMELINE_TOTAL_DURATION - 0.4);
  }
  return null;
}

export default function ClientStage({
  portraitSrc,
  mindRefSrc,
  narrationSrc,
}: ClientStageProps) {
  const [initialSeekSec] = useState<number | null>(() => readInitialSeekSec());
  const [tier] = useState<QualityTier>(() =>
    selectQualityTier(window.innerWidth, window.location.search)
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    prefersReducedMotion()
  );
  const [useFallback, setUseFallback] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("fallback") === "canvas2d") return true;
    return !probeWebGL().webgl;
  });
  const [bundle, setBundle] = useState<SceneFormationsBundle | null>(null);

  const voidFormation = useMemo(
    () => buildVoidFormation(tier.particleCount),
    [tier.particleCount]
  );

  const controller = useMemo(
    () =>
      new CinematicController(
        initialSeekSec,
        prefersReducedMotion(),
        Boolean(narrationSrc)
      ),
    // Single stable controller for this stage lifetime
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const introOverlayRef = useRef<HTMLDivElement | null>(null);

  const handleAudioAttached = useCallback(() => {
    controller.attachAudio(audioRef.current, narrationSrc);
  }, [controller, narrationSrc]);

  const handleWebGLFailure = useCallback(() => {
    setUseFallback(true);
  }, []);

  useEffect(() => {
    controller.setBundleReady(Boolean(bundle));
  }, [bundle, controller]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => {
      setReducedMotion(media.matches);
      controller.setReducedMotion(media.matches);
    };
    media.addEventListener("change", onMotionChange);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        controller.skipIntro();
      } else if (e.key === " " || e.key.toLowerCase() === "k") {
        if ((e.target as HTMLElement | null)?.tagName !== "BUTTON") {
          e.preventDefault();
          controller.togglePlay();
        }
      } else if (e.key.toLowerCase() === "m") {
        controller.toggleMute();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      media.removeEventListener("change", onMotionChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [controller]);

  useEffect(() => {
    const controllerAbort = new AbortController();

    loadSceneFormations(
      portraitSrc,
      mindRefSrc,
      tier.particleCount,
      tier.filamentBudgetScale,
      controllerAbort.signal
    )
      .then((result) => {
        if (!controllerAbort.signal.aborted) {
          setBundle(result);
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setUseFallback(true);
      });

    return () => {
      controllerAbort.abort();
    };
  }, [portraitSrc, mindRefSrc, tier]);

  return (
    <div className="cinematic-shell">
      <main
        className="stage"
        tabIndex={0}
        aria-label="Beyond the Code: Continuous Cinematic Portfolio Film"
      >
        <p className="sr-only">
          Automatic continuous particle film: Infinite Space, Identity Reveal, Portrait Reconstruction, Chiseled Fracture, The Mind, Exploration, and Connection.
        </p>
        {!useFallback && (
          <PortraitScene
            voidFormation={voidFormation}
            bundle={bundle}
            tier={tier}
            reducedMotion={reducedMotion}
            controller={controller}
            introOverlayRef={introOverlayRef}
            onWebGLFailure={handleWebGLFailure}
          />
        )}
        {useFallback && (
          <WebGLFallback
            voidFormation={voidFormation}
            bundle={bundle}
            reducedMotion={reducedMotion}
            controller={controller}
            introOverlayRef={introOverlayRef}
          />
        )}
        <IntroOverlay
          containerRef={introOverlayRef}
          controller={controller}
          narrationSrc={narrationSrc}
          audioRef={audioRef}
          onAudioAttached={handleAudioAttached}
        />
      </main>
    </div>
  );
}
