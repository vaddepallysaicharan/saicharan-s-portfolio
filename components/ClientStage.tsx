"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CinematicController } from "../lib/cinematicController";
import { TIMELINE_TOTAL_DURATION } from "../lib/cinematicTimeline";
import {
  prefersReducedMotion,
  probeWebGL,
  selectQualityTier,
} from "../lib/deviceTier";
import type {
  PlaybackMode,
  QualityTier,
  SceneFormationsBundle,
} from "../lib/formationTypes";
import { loadSceneFormations } from "../lib/loadSceneFormations";
import { buildVoidFormation } from "../lib/voidBuilder";
import { IntroOverlay } from "./IntroOverlay";
import { PortfolioEntryBoundary } from "./PortfolioEntryBoundary";
import { PortraitScene } from "./PortraitScene";
import { WebGLFallback } from "./WebGLFallback";

export interface ClientStageProps {
  portraitSrc: string;
  mindRefSrc: string;
  narrationSrc?: string;
}

function readInitialUrlOptions(): { seekSec: number | null; skipped: boolean } {
  if (typeof window === "undefined") return { seekSec: null, skipped: false };
  const params = new URLSearchParams(window.location.search);
  if (params.get("skipIntro") === "1") {
    return { seekSec: TIMELINE_TOTAL_DURATION, skipped: true };
  }
  const tRaw = params.get("t");
  if (tRaw !== null) {
    const parsed = Number.parseFloat(tRaw);
    if (Number.isFinite(parsed)) {
      return {
        seekSec: Math.max(0, Math.min(TIMELINE_TOTAL_DURATION, parsed)),
        skipped: false,
      };
    }
  }
  return { seekSec: null, skipped: false };
}

export default function ClientStage({
  portraitSrc,
  mindRefSrc,
  narrationSrc,
}: ClientStageProps) {
  const [initialOpts] = useState(() => readInitialUrlOptions());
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
        initialOpts.seekSec,
        prefersReducedMotion(),
        Boolean(narrationSrc),
        initialOpts.skipped
      ),
    // Single stable controller for this stage lifetime
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>(() =>
    controller.getMode()
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const introOverlayRef = useRef<HTMLDivElement | null>(null);
  const touchLastYRef = useRef<number | null>(null);

  const handleAudioAttached = useCallback(() => {
    controller.attachAudio(audioRef.current, narrationSrc);
  }, [controller, narrationSrc]);

  const handleWebGLFailure = useCallback(() => {
    setUseFallback(true);
  }, []);

  const handleReplay = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    controller.replay();
  }, [controller]);

  useEffect(() => {
    controller.setBundleReady(Boolean(bundle));
  }, [bundle, controller]);

  useEffect(() => {
    return controller.subscribe((snap) => {
      setPlaybackMode(snap.mode);
    });
  }, [controller]);

  // Synchronize native document scroll locking / unlocking cleanly with PlaybackMode
  useEffect(() => {
    const unlocked = playbackMode === "COMPLETED" || playbackMode === "SKIPPED";
    document.documentElement.classList.toggle("portfolio-unlocked", unlocked);
    document.body.classList.toggle("portfolio-unlocked", unlocked);
    return () => {
      document.documentElement.classList.remove("portfolio-unlocked");
      document.body.classList.remove("portfolio-unlocked");
    };
  }, [playbackMode]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => {
      setReducedMotion(media.matches);
      controller.setReducedMotion(media.matches);
    };
    media.addEventListener("change", onMotionChange);

    // Wheel scrubbing is strictly gated on PAUSED_MANUAL.
    // During AUTO_PLAYING, wheel/touch are ignored. During COMPLETED/SKIPPED, native scroll runs.
    const onWheel = (e: WheelEvent) => {
      if (controller.getMode() === "PAUSED_MANUAL") {
        e.preventDefault();
        const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        controller.addManualScrollDelta(delta * 0.022);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (controller.getMode() === "PAUSED_MANUAL" && e.touches.length > 0) {
        touchLastYRef.current = e.touches[0].clientY;
      } else {
        touchLastYRef.current = null;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (controller.getMode() === "PAUSED_MANUAL" && e.touches.length > 0) {
        if (touchLastYRef.current !== null) {
          const dy = touchLastYRef.current - e.touches[0].clientY;
          e.preventDefault();
          controller.addManualScrollDelta(dy * 0.065);
        }
        touchLastYRef.current = e.touches[0].clientY;
      }
    };

    const onTouchEnd = () => {
      touchLastYRef.current = null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const mode = controller.getMode();
      if (e.key === "Escape" && (mode === "AUTO_PLAYING" || mode === "PAUSED_MANUAL")) {
        controller.skipIntro();
      } else if (e.key === " " || e.key.toLowerCase() === "k") {
        if (
          (e.target as HTMLElement | null)?.tagName !== "BUTTON" &&
          (mode === "AUTO_PLAYING" || mode === "PAUSED_MANUAL")
        ) {
          e.preventDefault();
          controller.togglePlay();
        }
      } else if (e.key.toLowerCase() === "m") {
        controller.toggleMute();
      } else if (mode === "PAUSED_MANUAL") {
        if (e.key === "ArrowDown" || e.key === "ArrowRight") {
          e.preventDefault();
          controller.addManualScrollDelta(2.4);
        } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
          e.preventDefault();
          controller.addManualScrollDelta(-2.4);
        }
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      media.removeEventListener("change", onMotionChange);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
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

  const portfolioUnlocked = playbackMode === "COMPLETED" || playbackMode === "SKIPPED";

  return (
    <div
      className={`cinematic-shell${portfolioUnlocked ? " cinematic-shell--unlocked" : ""}`}
      data-playback-mode={playbackMode}
    >
      <main
        className="stage"
        tabIndex={0}
        aria-label="Beyond the Code: Continuous Cinematic Portfolio Film"
      >
        <p className="sr-only">
          Automatic continuous particle film: Infinite Space, Identity Reveal, Portrait Reconstruction, Chiseled Fracture, The Mind, Exploration, Connection, Creation, and The Next Spark.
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

      <PortfolioEntryBoundary
        visible={portfolioUnlocked}
        wasSkipped={playbackMode === "SKIPPED"}
        onReplay={handleReplay}
      />
    </div>
  );
}
