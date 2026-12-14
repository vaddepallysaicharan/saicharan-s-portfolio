"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CinematicController } from "../lib/cinematicController";
import {
  HANDOFF_TIMING,
  TIMELINE_TOTAL_DURATION,
} from "../lib/cinematicTimeline";
import {
  prefersReducedMotion,
  probeWebGLCapabilities,
  selectQualityTier,
} from "../lib/deviceTier";
import type {
  PlaybackMode,
  QualityTier,
  SceneFormationsBundle,
} from "../lib/formationTypes";
import {
  computeInterfaceRevealWeights,
  resolveHandoffState,
  type HandoffStateId,
} from "../lib/interfaceAssemblyProgress";
import { loadSceneFormations } from "../lib/loadSceneFormations";
import { buildVoidFormation } from "../lib/voidBuilder";
import { InterfaceAssemblyCanvas } from "./InterfaceAssemblyCanvas";
import { IntroOverlay } from "./IntroOverlay";
import {
  PortfolioShell,
  type PortfolioAssemblyState,
} from "./PortfolioShell";
import { PortraitScene } from "./PortraitScene";
import { StageErrorBoundary } from "./StageErrorBoundary";
import { WebGLFallback } from "./WebGLFallback";

export type BootState =
  | "BOOT"
  | "INTRO_LOADING"
  | "INTRO_PLAYING"
  | "INTERFACE_FORMATION"
  | "PORTFOLIO_ACTIVE"
  | "FALLBACK_PORTFOLIO";

const INTRO_INIT_TIMEOUT_MS = 4500;

declare global {
  interface Window {
    __BTC_CINEMATIC_GPU_MOUNTED__?: boolean;
  }
}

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
  const [diagEnabled] = useState<boolean>(
    () => new URLSearchParams(window.location.search).get("diag") === "1"
  );
  const [diagInfo, setDiagInfo] = useState<string>("");
  const [useFallback, setUseFallback] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("fallback") === "canvas2d") return true;
    const caps = probeWebGLCapabilities();
    return !caps.compatibleForFullCinematic;
  });
  const [bundle, setBundle] = useState<SceneFormationsBundle | null>(null);
  const [rendererReady, setRendererReady] = useState<boolean>(false);
  const [forceFallbackPortfolio, setForceFallbackPortfolio] = useState<boolean>(
    () => new URLSearchParams(window.location.search).get("fallback") === "html"
  );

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
  const [audioGesturePending, setAudioGesturePending] = useState<boolean>(
    () => controller.getSnapshot().audioNeedsGesture
  );
  const [cinematicGpuMounted, setCinematicGpuMounted] = useState<boolean>(
    () => !initialOpts.skipped
  );
  const [assemblyWindow, setAssemblyWindow] = useState<
    "none" | "prestaging" | "assembling"
  >("none");
  const [assemblyTimelineSec, setAssemblyTimelineSec] = useState<number>(() =>
    controller.getSnapshot().timelineSec
  );
  const [stageGeneration, setStageGeneration] = useState(0);
  const [targetsReady, setTargetsReady] = useState<boolean>(false);
  const [handoffState, setHandoffState] = useState<HandoffStateId>(() =>
    resolveHandoffState(controller.getMode(), controller.getSnapshot().timelineSec, false)
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const introOverlayRef = useRef<HTMLDivElement | null>(null);
  const portfolioShellRef = useRef<HTMLDivElement | null>(null);
  const touchLastYRef = useRef<number | null>(null);

  const handleAudioAttached = useCallback(() => {
    controller.attachAudio(audioRef.current, narrationSrc);
  }, [controller, narrationSrc]);

  const handleWebGLFailure = useCallback(() => {
    setUseFallback(true);
  }, []);

  const handleRendererReady = useCallback(() => {
    setRendererReady(true);
    controller.setRendererReady(true);
  }, [controller]);

  const enterFallbackPortfolio = useCallback(() => {
    setForceFallbackPortfolio(true);
    setUseFallback(true);
    setCinematicGpuMounted(false);
    controller.skipIntro();
  }, [controller]);

  const handleTargetsReady = useCallback(() => {
    setTargetsReady(true);
    controller.setAssemblyReady(true);
  }, [controller]);

  const handleReplay = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    setForceFallbackPortfolio(false);
    setStageGeneration((n) => n + 1);
    setRendererReady(false);
    controller.setRendererReady(false);
    setTargetsReady(false);
    controller.setAssemblyReady(false);
    setCinematicGpuMounted(true);
    controller.replay();
  }, [controller]);

  useEffect(() => {
    if (forceFallbackPortfolio) controller.skipIntro();
  }, [controller, forceFallbackPortfolio]);

  useEffect(() => {
    controller.setBundleReady(Boolean(bundle));
  }, [bundle, controller]);

  useEffect(() => { controller.setAssemblyRequired(!reducedMotion); }, [controller, reducedMotion]);

  useEffect(() => {
    const debugAllowed =
      process.env.NODE_ENV !== "production" ||
      new URLSearchParams(window.location.search).get("debug") === "1";
    if (!debugAllowed) return;
    window.__BTC_CINEMATIC_GPU_MOUNTED__ = cinematicGpuMounted && !useFallback;
    return () => {
      delete window.__BTC_CINEMATIC_GPU_MOUNTED__;
    };
  }, [cinematicGpuMounted, useFallback]);

  useEffect(() => {
    const applyRevealWeights = (
      timelineSec: number,
      assemblyActive: boolean,
      rm: boolean
    ) => {
      const shellEl = portfolioShellRef.current;
      if (!shellEl) return;
      const weights = computeInterfaceRevealWeights(
        timelineSec,
        assemblyActive,
        rm
      );
      shellEl.style.setProperty("--reveal-nav", weights.nav.toFixed(3));
      shellEl.style.setProperty("--reveal-name", weights.name.toFixed(3));
      shellEl.style.setProperty("--reveal-body", weights.body.toFixed(3));
      shellEl.style.setProperty("--reveal-actions", weights.actions.toFixed(3));
      shellEl.style.setProperty("--reveal-socials", weights.socials.toFixed(3));
      shellEl.style.setProperty(
        "--reveal-portrait",
        weights.portrait.toFixed(3)
      );
      shellEl.style.setProperty(
        "--reveal-backdrop",
        weights.backdrop.toFixed(3)
      );
    };

    const syncFromSnap = (snap: ReturnType<typeof controller.getSnapshot>) => {
      setPlaybackMode(snap.mode);
      setAudioGesturePending(snap.audioNeedsGesture && !snap.muted);
      if (snap.mode === "AUTO_PLAYING" || snap.mode === "PAUSED_MANUAL") {
        setCinematicGpuMounted(true);
      }

      const unlocked = snap.mode === "COMPLETED" || snap.mode === "SKIPPED";
      let nextWin: "none" | "prestaging" | "assembling" = "none";
      if (!unlocked) {
        if (snap.timelineSec >= HANDOFF_TIMING.pageFormationStart - 0.02) {
          nextWin = "assembling";
        } else if (snap.timelineSec >= HANDOFF_TIMING.prestageStart) {
          nextWin = "prestaging";
        }
      }
      setAssemblyWindow((prev) => (prev === nextWin ? prev : nextWin));
      if (!unlocked && (nextWin === "assembling" || snap.timelineSec >= HANDOFF_TIMING.finalDialogueStart)) {
        setAssemblyTimelineSec(snap.timelineSec);
      }
      setHandoffState(resolveHandoffState(snap.mode, snap.timelineSec, targetsReady));
      applyRevealWeights(
        snap.timelineSec,
        !unlocked && nextWin !== "none",
        snap.reducedMotion
      );
    };

    syncFromSnap(controller.getSnapshot());
    return controller.subscribe(syncFromSnap);
  }, [controller, targetsReady]);

  // Expose diagnostic controller API only in dev mode or when explicitly requested with ?debug=1
  useEffect(() => {
    const debugAllowed =
      process.env.NODE_ENV !== "production" ||
      new URLSearchParams(window.location.search).get("debug") === "1";
    if (!debugAllowed) return;
    window.__BTC_TIMELINE__ = {
      seek: (seconds: number) => controller.seek(seconds),
      play: () => controller.play(),
      pause: () => controller.pause(),
      togglePlay: () => controller.togglePlay(),
      addManualScrollDelta: (deltaSeconds: number) =>
        controller.addManualScrollDelta(deltaSeconds),
      skipIntro: () => controller.skipIntro(),
      replay: () => {
        window.scrollTo({ top: 0, behavior: "instant" });
        setCinematicGpuMounted(true);
        controller.replay();
      },
      setMuted: (m: boolean) => controller.setMuted(m),
      getState: () => {
        const s = controller.getSnapshot();
        return {
          mode: s.mode,
          timelineSec: s.timelineSec,
          targetTimelineSec: s.targetTimelineSec,
          phase: s.phase,
          playing: s.playing,
          pausedManual: s.pausedManual,
          portfolioUnlocked: s.portfolioUnlocked,
          muted: s.muted,
          introCompleted: s.introCompleted,
          sceneProgress: s.sceneProgress,
          totalProgress: s.totalProgress,
        };
      },
    };
    return () => {
      delete window.__BTC_TIMELINE__;
    };
  }, [controller]);

  useEffect(() => {
    if (!audioGesturePending || playbackMode !== "AUTO_PLAYING") return;

    const unlockFromGesture = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest(".playback-controls")) return;
      controller.enableAudioFromGesture();
    };

    window.addEventListener("click", unlockFromGesture, { passive: true });
    window.addEventListener("touchend", unlockFromGesture, { passive: true });
    window.addEventListener("keydown", unlockFromGesture);
    return () => {
      window.removeEventListener("click", unlockFromGesture);
      window.removeEventListener("touchend", unlockFromGesture);
      window.removeEventListener("keydown", unlockFromGesture);
    };
  }, [audioGesturePending, controller, playbackMode]);

  // Unlock native vertical scroll when COMPLETED or SKIPPED, and unmount heavy cinematic GPU
  // cleanly after the seamless visual handoff completes.
  useEffect(() => {
    const unlocked = playbackMode === "COMPLETED" || playbackMode === "SKIPPED";
    document.documentElement.classList.toggle("portfolio-unlocked", unlocked);
    document.body.classList.toggle("portfolio-unlocked", unlocked);

    if (!unlocked) return;

    const releaseDelayMs = forceFallbackPortfolio
      ? 0
      : reducedMotion
        ? 40
        : playbackMode === "SKIPPED"
          ? tier.isMobile
            ? 80
            : 450
          : tier.isMobile
            ? 120
            : 950;
    const timer = window.setTimeout(() => {
      setCinematicGpuMounted(false);
    }, releaseDelayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [forceFallbackPortfolio, playbackMode, reducedMotion, tier.isMobile]);

  // Bounded initialization timeout: never leave mobile/low-end users stuck in INTRO_LOADING
  useEffect(() => {
    if (
      (rendererReady && bundle) ||
      forceFallbackPortfolio ||
      playbackMode === "COMPLETED" ||
      playbackMode === "SKIPPED"
    ) {
      return;
    }
    const timeoutId = window.setTimeout(() => {
      enterFallbackPortfolio();
    }, rendererReady ? 14000 : INTRO_INIT_TIMEOUT_MS);
    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [bundle, enterFallbackPortfolio, forceFallbackPortfolio, playbackMode, rendererReady]);

  useEffect(() => {
    return () => {
      document.documentElement.classList.remove("portfolio-unlocked");
      document.body.classList.remove("portfolio-unlocked");
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => {
      setReducedMotion(media.matches);
      controller.setReducedMotion(media.matches);
    };
    media.addEventListener("change", onMotionChange);

    // Manual timeline scrubbing active ONLY in PAUSED_MANUAL.
    // Once portfolioUnlocked (COMPLETED / SKIPPED), native scrolling runs uninterrupted.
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
      if (mode !== "AUTO_PLAYING" && mode !== "PAUSED_MANUAL") return;
      if (e.key === "Escape") {
        controller.skipIntro();
      } else if (e.key === " " || e.key.toLowerCase() === "k") {
        if ((e.target as HTMLElement | null)?.tagName !== "BUTTON") {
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
    if (forceFallbackPortfolio) return;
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
        // Never trap mobile/low-end visitors on a black screen if formation assets fail:
        // unlock the interactive portfolio immediately.
        setUseFallback(true);
        controller.skipIntro();
      });

    return () => {
      controllerAbort.abort();
    };
  }, [controller, portraitSrc, mindRefSrc, tier, forceFallbackPortfolio]);

  const portfolioUnlocked =
    forceFallbackPortfolio ||
    playbackMode === "COMPLETED" ||
    playbackMode === "SKIPPED";
  const shouldMountPortfolio =
    portfolioUnlocked ||
    (!reducedMotion && assemblyWindow !== "none");
  const resolvedAssemblyState: PortfolioAssemblyState = portfolioUnlocked
    ? "ready"
    : assemblyWindow === "assembling"
      ? "assembling"
      : "prestaging";

  const bootState: BootState = forceFallbackPortfolio
    ? "FALLBACK_PORTFOLIO"
    : portfolioUnlocked
      ? "PORTFOLIO_ACTIVE"
      : !rendererReady
        ? "INTRO_LOADING"
        : assemblyWindow !== "none"
          ? "INTERFACE_FORMATION"
          : "INTRO_PLAYING";

  useEffect(() => {
    const shellEl = portfolioShellRef.current;
    if (!shellEl) return;
    const snap = controller.getSnapshot();
    const w = computeInterfaceRevealWeights(
      snap.timelineSec,
      !portfolioUnlocked && assemblyWindow !== "none",
      snap.reducedMotion
    );
    shellEl.style.setProperty("--reveal-nav", w.nav.toFixed(3));
    shellEl.style.setProperty("--reveal-name", w.name.toFixed(3));
    shellEl.style.setProperty("--reveal-body", w.body.toFixed(3));
    shellEl.style.setProperty("--reveal-actions", w.actions.toFixed(3));
    shellEl.style.setProperty("--reveal-socials", w.socials.toFixed(3));
    shellEl.style.setProperty("--reveal-portrait", w.portrait.toFixed(3));
    shellEl.style.setProperty("--reveal-backdrop", w.backdrop.toFixed(3));
  }, [controller, portfolioUnlocked, assemblyWindow, shouldMountPortfolio]);

  useEffect(() => {
    if (!diagEnabled) return;
    const id = window.setInterval(() => {
      const s = controller.getSnapshot();
      const a = audioRef.current;
      const c = document.querySelector<HTMLCanvasElement>("canvas");
      setDiagInfo(
        `boot=${bootState} handoff=${handoffState} mode=${s.mode} phase=${s.phase} ` +
        `t=${s.timelineSec.toFixed(2)}s audio=${a ? a.currentTime.toFixed(2) : "-"}s ` +
        `ready=${a?.readyState ?? 0} paused=${a?.paused ?? true} muted=${s.muted} ` +
        `rm=${String(reducedMotion)} targets=${String(targetsReady)} ` +
        `dpr=${(window.devicePixelRatio || 1).toFixed(2)} ` +
        `buf=${c ? `${c.width}x${c.height}` : "none"} ` +
        `pts=${tier.particleCount} canvases=${document.querySelectorAll("canvas").length}`
      );
    }, 250);
    return () => window.clearInterval(id);
  }, [bootState, controller, diagEnabled, handoffState, reducedMotion, targetsReady, tier.particleCount]);

  return (
    <div
      className={`cinematic-shell${portfolioUnlocked ? " cinematic-shell--unlocked" : ""}`}
      data-playback-mode={playbackMode}
      data-handoff-state={handoffState}
      data-boot-state={bootState}
    >
      {diagEnabled && (
        <pre
          aria-hidden="true"
          style={{
            position: "fixed",
            top: 8,
            left: 8,
            zIndex: 9999,
            margin: 0,
            padding: "6px 10px",
            fontSize: 11,
            lineHeight: 1.4,
            color: "#e2e8f0",
            background: "rgba(0,0,0,0.82)",
            border: "1px solid rgba(255,255,255,0.22)",
            borderRadius: 6,
            pointerEvents: "none",
            maxWidth: "92vw",
            whiteSpace: "pre-wrap",
          }}
        >
          {diagInfo}
        </pre>
      )}
      {reducedMotion && (
        <button
          type="button"
          onClick={() => {
            setReducedMotion(false);
            controller.setReducedMotion(false);
          }}
          style={{
            position: "fixed",
            bottom: 16,
            left: 16,
            zIndex: 9998,
            padding: "6px 12px",
            fontSize: 11,
            color: "#f8fafc",
            background: "rgba(15,15,20,0.86)",
            border: "1px solid rgba(255,255,255,0.26)",
            borderRadius: 999,
            cursor: "pointer",
          }}
        >
          Reduced Motion Active · Enable Full Motion
        </button>
      )}
      {cinematicGpuMounted && !forceFallbackPortfolio && (
        <StageErrorBoundary key={stageGeneration} name="CinematicStageLayer" onError={enterFallbackPortfolio}>
          <main
            className={`stage${portfolioUnlocked ? " stage--fading" : ""}`}
            tabIndex={portfolioUnlocked ? -1 : 0}
            aria-hidden={portfolioUnlocked}
            aria-label="Vaddepally Saicharan: Continuous Cinematic Developer Portfolio"
          >
            <p className="sr-only">
              Automatic continuous particle film: Infinite Space, Identity Reveal, Portrait Reconstruction, Chiseled Fracture, The Mind, Technology Solar System, Connection, Technology Structures, and The Next Spark.
            </p>
            {!useFallback && (
              <StageErrorBoundary name="PortraitScene" onError={handleWebGLFailure}>
                <PortraitScene
                  voidFormation={voidFormation}
                  bundle={bundle}
                  tier={tier}
                  reducedMotion={reducedMotion}
                  controller={controller}
                  introOverlayRef={introOverlayRef}
                  onWebGLFailure={handleWebGLFailure}
                  onRendererReady={handleRendererReady}
                />
              </StageErrorBoundary>
            )}
            {useFallback && (
              <StageErrorBoundary name="WebGLFallback" onError={enterFallbackPortfolio}>
                <WebGLFallback
                  voidFormation={voidFormation}
                  bundle={bundle}
                  reducedMotion={reducedMotion}
                  controller={controller}
                  introOverlayRef={introOverlayRef}
                  onRendererReady={handleRendererReady}
                  onCanvas2DFailure={enterFallbackPortfolio}
                />
              </StageErrorBoundary>
            )}
            <IntroOverlay
              containerRef={introOverlayRef}
              controller={controller}
              narrationSrc={narrationSrc}
              audioRef={audioRef}
              onAudioAttached={handleAudioAttached}
              bundleReady={Boolean(bundle)}
            />
          </main>
        </StageErrorBoundary>
      )}

      {shouldMountPortfolio && (
        <PortfolioShell
          shellRef={portfolioShellRef}
          assemblyState={resolvedAssemblyState}
          assemblyTimelineSec={assemblyTimelineSec}
          deferBelowFold={resolvedAssemblyState !== "ready"}
          fromSparkCompletion={
            !forceFallbackPortfolio &&
            (playbackMode === "COMPLETED" || resolvedAssemblyState !== "ready")
          }
          portraitFormation={bundle?.portrait}
          portraitSrc={portraitSrc}
          reducedMotion={reducedMotion}
          onReplayIntro={handleReplay}
        />
      )}

      {!portfolioUnlocked &&
        !reducedMotion &&
        assemblyWindow !== "none" && (
          <StageErrorBoundary name="InterfaceAssemblyCanvas" onError={enterFallbackPortfolio}>
            <InterfaceAssemblyCanvas
              cinematicFormation={voidFormation}
              active={true}
              controller={controller}
              portfolioRootRef={portfolioShellRef}
              portraitFormation={bundle?.portrait}
              reducedMotion={reducedMotion}
              forceCanvas2d={useFallback}
              onTargetsReady={handleTargetsReady}
            />
          </StageErrorBoundary>
        )}
    </div>
  );
}
