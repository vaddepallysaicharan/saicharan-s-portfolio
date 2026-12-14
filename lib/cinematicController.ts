import {
  HANDOFF_TIMING,
  phaseAtTimelineTime,
  phaseProgressAtTime,
  TIMELINE_MARKERS,
  TIMELINE_TOTAL_DURATION,
} from "./cinematicTimeline";
import type { PlaybackMode, TimelinePhaseId } from "./formationTypes";

export type AudioPlaybackStatus =
  | "idle"
  | "loading"
  | "playing"
  | "paused"
  | "interrupted"
  | "blocked"
  | "failed";

export interface CinematicPlaybackSnapshot {
  readonly mode: PlaybackMode;
  readonly timelineSec: number;
  readonly targetTimelineSec: number;
  readonly animTimeSec: number;
  readonly phase: TimelinePhaseId;
  readonly sceneProgress: number;
  readonly totalProgress: number;
  readonly playing: boolean;
  readonly pausedManual: boolean;
  readonly portfolioUnlocked: boolean;
  readonly muted: boolean;
  readonly hasAudio: boolean;
  readonly audioNeedsGesture: boolean;
  readonly audioStatus: AudioPlaybackStatus;
  readonly audioLoaded: boolean;
  readonly introCompleted: boolean;
  readonly reducedMotion: boolean;
}

type Listener = (snapshot: CinematicPlaybackSnapshot) => void;

function isTypingWindow(t: number): boolean {
  return (
    (t >= TIMELINE_MARKERS.introDialogueStart - 0.1 && t <= TIMELINE_MARKERS.introDialogueEnd + 0.2) ||
    (t >= TIMELINE_MARKERS.identityStart - 0.1 && t <= TIMELINE_MARKERS.identityFadeEnd + 0.1) ||
    (t >= TIMELINE_MARKERS.portraitHoldStart - 0.1 && t <= TIMELINE_MARKERS.portraitFractureStart + 0.1) ||
    (t >= TIMELINE_MARKERS.mindFormStart && t <= TIMELINE_TOTAL_DURATION)
  );
}

/**
 * Single authoritative 4-state cinematic playback controller (`AUTO_PLAYING`,
 * `PAUSED_MANUAL`, `COMPLETED`, `SKIPPED`).
 *
 * - During `AUTO_PLAYING`: monotonic playback ignores scroll/wheel/touch inputs.
 * - During `PAUSED_MANUAL`: wheel/touch/keyboard adjust `targetTimelineSec`,
 *   which `stepFrame()` damps smoothly toward without jumps or resets.
 * - During `COMPLETED` / `SKIPPED`: native scrolling unlocks into the portfolio entry boundary.
 */
export class CinematicController {
  private mode: PlaybackMode = "AUTO_PLAYING";
  private timelineSec = 0;
  private targetTimelineSec = 0;
  private animTimeSec = 0;
  private muted = false;
  private audioNeedsGesture = false;
  private audioStatus: AudioPlaybackStatus = "idle";
  private audioLoaded = false;
  private hasAudio = false;
  private reducedMotion = false;
  private bundleReady = false;
  private rendererReady = false;
  private assemblyReady = false;
  private assemblyRequired = true;
  private assemblyWaitSec = 0;
  private audioWaitSec = 0;
  private audioEl: HTMLAudioElement | null = null;
  private detachAudioListeners: (() => void) | null = null;
  private playAttemptInFlight = false;
  private listeners = new Set<Listener>();
  private lastUiNotifyTimeline = -1;
  private lastPhase: TimelinePhaseId = "VOID_PARTICLES";

  constructor(
    initialSeekSec: number | null,
    reducedMotion: boolean,
    hasAudio: boolean,
    initialSkipped = false
  ) {
    this.reducedMotion = reducedMotion;
    this.hasAudio = hasAudio;
    // Every new page opening starts with sound enabled by default (in-session mute only)
    this.muted = false;
    this.audioNeedsGesture = false;

    if (initialSkipped) {
      this.mode = "SKIPPED";
      this.timelineSec = TIMELINE_TOTAL_DURATION;
      this.targetTimelineSec = TIMELINE_TOTAL_DURATION;
    } else if (initialSeekSec !== null) {
      const clamped = Math.max(0, Math.min(TIMELINE_TOTAL_DURATION, initialSeekSec));
      this.timelineSec = clamped;
      this.targetTimelineSec = clamped;
      this.mode = clamped >= TIMELINE_TOTAL_DURATION - 0.05 ? "COMPLETED" : "PAUSED_MANUAL";
    }
    this.lastPhase = phaseAtTimelineTime(this.timelineSec);
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const fn of this.listeners) {
      fn(snap);
    }
  }

  getMode(): PlaybackMode {
    return this.mode;
  }

  getTimelineSec(): number {
    return this.timelineSec;
  }

  getTargetTimelineSec(): number {
    return this.targetTimelineSec;
  }

  getAnimTimeSec(): number {
    return this.animTimeSec;
  }

  isPlaying(): boolean {
    return this.mode === "AUTO_PLAYING";
  }

  isPausedManual(): boolean {
    return this.mode === "PAUSED_MANUAL";
  }

  isPortfolioUnlocked(): boolean {
    return this.mode === "COMPLETED" || this.mode === "SKIPPED";
  }

  setBundleReady(ready: boolean): void {
    this.bundleReady = ready;
    this.startAudioWhenReady();
  }

  setRendererReady(ready: boolean): void {
    this.rendererReady = ready;
    this.startAudioWhenReady();
  }

  setAssemblyReady(ready: boolean): void { this.assemblyReady = ready; }
  setAssemblyRequired(required: boolean): void { this.assemblyRequired = required; }

  private startAudioWhenReady(): void {
    if (this.bundleReady && this.rendererReady && this.mode === "AUTO_PLAYING" &&
        !this.muted && this.audioEl?.paused && this.audioStatus !== "blocked" && this.audioStatus !== "failed") {
      this.attemptAudioPlay();
    }
  }

  setReducedMotion(rm: boolean): void {
    if (this.reducedMotion === rm) return;
    this.reducedMotion = rm;
    this.emit();
  }

  attachAudio(audio: HTMLAudioElement | null, src?: string): void {
    if (this.detachAudioListeners) {
      this.detachAudioListeners();
      this.detachAudioListeners = null;
    }
    this.audioEl = audio;
    this.hasAudio = Boolean(src && audio);
    if (!src || !audio) {
      this.audioNeedsGesture = false;
      this.audioStatus = "idle";
      this.audioLoaded = false;
      this.emit();
      return;
    }

    audio.muted = this.muted;
    audio.volume = 1.0;
    this.audioLoaded = audio.readyState >= 2;
    this.audioStatus = this.muted ? "paused" : this.audioLoaded ? "paused" : "loading";

    const onCanPlay = () => {
      this.audioLoaded = true;
      if (this.mode === "AUTO_PLAYING" && !this.muted && audio.paused && this.audioStatus === "loading") {
        this.attemptAudioPlay();
      } else {
        this.emit();
      }
    };
    const onPlaying = () => {
      if (this.muted || this.mode !== "AUTO_PLAYING") { audio.pause(); return; }
      this.audioLoaded = true;
      this.audioNeedsGesture = false;
      this.audioStatus = "playing";
      this.emit();
    };
    const onPause = () => {
      if (this.audioStatus !== "blocked" && this.audioStatus !== "failed") {
        this.audioStatus = "paused";
        this.emit();
      }
    };
    const onError = () => {
      this.audioNeedsGesture = false;
      this.audioStatus = "failed";
      this.emit();
    };

    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("error", onError);
    this.detachAudioListeners = () => {
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onError);
    };

    if (this.mode === "AUTO_PLAYING" && !this.muted) {
      this.attemptAudioPlay();
    } else {
      this.emit();
    }
  }

  private attemptAudioPlay(): void {
    const audio = this.audioEl;
    if (!audio || this.muted || this.mode !== "AUTO_PLAYING" || !this.bundleReady || !this.rendererReady) return;
    if (this.audioStatus === "failed" || this.playAttemptInFlight || this.timelineSec >= HANDOFF_TIMING.pageFormationStart) return;

    audio.muted = false;
    audio.volume = 1.0;
    if (Math.abs(audio.currentTime - this.timelineSec) > 0.08) this.syncAudioCurrentTime(audio, this.timelineSec);
    this.playAttemptInFlight = true;
    this.audioStatus = "loading";
    this.audioWaitSec = 0;

    const playPromise = audio.play();
    if (!playPromise || typeof playPromise.then !== "function") {
      this.playAttemptInFlight = false;
      this.audioNeedsGesture = false;
      this.audioStatus = "playing";
      this.emit();
      return;
    }

    playPromise
      .then(() => {
        this.playAttemptInFlight = false;
        if (this.audioEl !== audio || this.muted || this.mode !== "AUTO_PLAYING") { audio.pause(); return; }
        this.audioNeedsGesture = false;
        this.audioStatus = "playing";
        this.emit();
      })
      .catch((err: unknown) => {
        this.playAttemptInFlight = false;
        if (this.audioEl !== audio || this.muted || this.mode !== "AUTO_PLAYING") return;
        const errName =
          err && typeof err === "object" && "name" in err
            ? String((err as { name?: unknown }).name)
            : "";
        if (errName === "NotSupportedError" || audio.error) {
          this.audioNeedsGesture = false;
          this.audioStatus = "failed";
        } else if (errName === "AbortError") {
          this.audioNeedsGesture = true;
          this.audioStatus = "interrupted";
        } else if (errName === "NotAllowedError") {
          // Browser autoplay policy blocked playback; continue intro automatically,
          // keep intended sound preference enabled, and retry on trusted interaction.
          this.audioNeedsGesture = true;
          this.audioStatus = "blocked";
        } else {
          this.audioNeedsGesture = true;
          this.audioStatus = "interrupted";
        }
        this.emit();
      });
  }

  private syncAudioCurrentTime(audio: HTMLAudioElement, sec: number): void {
    try {
      const target = Number.isFinite(audio.duration)
        ? Math.min(sec, audio.duration)
        : sec;
      audio.currentTime = Math.max(0, target);
    } catch {
      // Ignore if media element is not yet seekable; loadedmetadata/stepFrame will resync
    }
  }

  enableAudioFromGesture(): void {
    if (this.muted) {
      this.audioNeedsGesture = false;
      this.emit();
      return;
    }
    const audio = this.audioEl;
    if (!audio) {
      this.emit();
      return;
    }
    if (this.mode === "AUTO_PLAYING") {
      this.attemptAudioPlay();
    } else {
      audio.muted = false;
      audio.volume = 1.0;
      this.audioNeedsGesture = false;
      this.audioStatus = "paused";
      this.emit();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.audioNeedsGesture = false;
      this.audioStatus = "paused";
    }
    if (this.audioEl) {
      this.audioEl.muted = muted;
      if (muted) {
        if (!this.audioEl.paused) {
          this.audioEl.pause();
        }
      } else if (this.mode === "AUTO_PLAYING") {
        this.attemptAudioPlay();
      }
    }
    this.emit();
  }

  toggleMute(): void {
    this.setMuted(!this.muted);
  }

  /**
   * Resumes automatic monotonic playback seamlessly from the exact rendered
   * timeline position without jumping or resetting.
   */
  play(): void {
    if (this.mode === "COMPLETED" || this.mode === "SKIPPED" || this.timelineSec >= TIMELINE_TOTAL_DURATION - 0.05) {
      this.timelineSec = 0;
    }
    this.targetTimelineSec = this.timelineSec;
    this.mode = "AUTO_PLAYING";
    if (this.audioEl && !this.muted) {
      this.attemptAudioPlay();
    }
    this.emit();
  }

  /**
   * Pauses autoplay + narration at the exact current timestamp and unlocks
   * damped manual scroll exploration along the same authoritative timeline.
   */
  pause(): void {
    if (this.mode === "COMPLETED" || this.mode === "SKIPPED") return;
    this.mode = "PAUSED_MANUAL";
    this.targetTimelineSec = this.timelineSec;
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
    this.emit();
  }

  togglePlay(): void {
    if (this.mode === "AUTO_PLAYING") {
      this.pause();
    } else {
      this.play();
    }
  }

  /**
   * Adjusts manual scroll exploration target when paused in `PAUSED_MANUAL`.
   * Strictly ignored during `AUTO_PLAYING`, `COMPLETED`, and `SKIPPED`.
   */
  addManualScrollDelta(deltaSeconds: number): void {
    if (this.mode !== "PAUSED_MANUAL") return;
    const maxAllowed = this.bundleReady
      ? TIMELINE_TOTAL_DURATION
      : TIMELINE_MARKERS.voidFadeStart - 0.15;
    this.targetTimelineSec = Math.max(
      0,
      Math.min(maxAllowed, this.targetTimelineSec + deltaSeconds)
    );
  }

  /**
   * Direct programmatic timeline seek (primarily for automated verification).
   */
  seek(seconds: number): void {
    const clamped = Math.max(0, Math.min(TIMELINE_TOTAL_DURATION, seconds));
    this.timelineSec = clamped;
    this.targetTimelineSec = clamped;
    this.mode = clamped >= TIMELINE_TOTAL_DURATION - 0.05 ? "COMPLETED" : "PAUSED_MANUAL";
    if (this.audioEl) {
      this.audioEl.pause();
      this.syncAudioCurrentTime(this.audioEl, clamped);
    }
    this.lastPhase = phaseAtTimelineTime(clamped);
    this.lastUiNotifyTimeline = clamped;
    this.emit();
  }

  /**
   * Immediately bypasses remaining intro scenes, stops narration, and
   * enters the unlocked developer portfolio entry boundary.
   */
  skipIntro(): void {
    this.timelineSec = TIMELINE_TOTAL_DURATION;
    this.targetTimelineSec = TIMELINE_TOTAL_DURATION;
    this.mode = "SKIPPED";
    if (this.audioEl) {
      this.audioEl.pause();
      if (Number.isFinite(this.audioEl.duration)) {
        this.audioEl.currentTime = this.audioEl.duration;
      }
    }
    this.lastPhase = phaseAtTimelineTime(TIMELINE_TOTAL_DURATION);
    this.lastUiNotifyTimeline = TIMELINE_TOTAL_DURATION;
    this.emit();
  }

  replay(): void {
    this.timelineSec = 0;
    this.targetTimelineSec = 0;
    this.assemblyWaitSec = 0;
    this.assemblyReady = false;
    this.audioWaitSec = 0;
    this.mode = "AUTO_PLAYING";
    if (this.audioEl) {
      this.audioEl.currentTime = 0;
      if (!this.muted) {
        this.attemptAudioPlay();
      }
    }
    this.lastPhase = phaseAtTimelineTime(0);
    this.lastUiNotifyTimeline = 0;
    this.emit();
  }

  /**
   * Advances either automatic playback or frame-rate-independent damped
   * manual exploration once per animation frame.
   */
  stepFrame(dtSec: number): number {
    if (!this.reducedMotion) {
      this.animTimeSec += dtSec;
    }

    if (this.mode === "AUTO_PLAYING") {
      if (!this.bundleReady || !this.rendererReady) return this.timelineSec;
      const audioEl = this.audioEl;
      // Wait briefly for the initial media play promise, but never block the intro indefinitely.
      if (!this.muted && audioEl && this.audioStatus === "loading" && audioEl.paused && this.audioWaitSec < 1.2) {
        this.audioWaitSec += dtSec;
        return this.timelineSec;
      }
      // Hold only at the silent closure boundary until the assembly renderer has drawn.
      const waitingForAssembly = this.assemblyRequired && !this.reducedMotion && !this.assemblyReady;
      if (waitingForAssembly && this.timelineSec >= HANDOFF_TIMING.redistributionStart - 0.04 && this.assemblyWaitSec < 1.25) {
        this.assemblyWaitSec += dtSec;
        if (audioEl && !audioEl.paused) audioEl.pause();
        return this.timelineSec;
      }
      const speechFinished = this.timelineSec >= HANDOFF_TIMING.pageFormationStart;
      if (speechFinished && audioEl && !audioEl.paused) audioEl.pause();
      const audioSynced = Boolean(
        !speechFinished && audioEl &&
          !this.muted &&
          !audioEl.paused &&
          !audioEl.ended &&
          audioEl.readyState >= 2
      );

      const maxAllowed = waitingForAssembly && this.assemblyWaitSec < 1.25
        ? HANDOFF_TIMING.redistributionStart - 0.02 : TIMELINE_TOTAL_DURATION;

      if (audioSynced && audioEl) {
        const targetT = Math.min(maxAllowed, audioEl.currentTime);
        if (targetT >= maxAllowed && maxAllowed < TIMELINE_TOTAL_DURATION) audioEl.pause();
        // Late media events must never rewind a caption or scene during automatic playback.
        if (targetT + 0.20 < this.timelineSec) this.syncAudioCurrentTime(audioEl, this.timelineSec);
        else this.timelineSec = Math.max(this.timelineSec, targetT);
      } else {
        const rate = this.reducedMotion ? 1.85 : 1.0;
        this.timelineSec = Math.min(maxAllowed, this.timelineSec + dtSec * rate);
      }

      this.targetTimelineSec = this.timelineSec;

      if (this.bundleReady && this.timelineSec >= TIMELINE_TOTAL_DURATION - 0.02) {
        this.timelineSec = TIMELINE_TOTAL_DURATION;
        this.targetTimelineSec = TIMELINE_TOTAL_DURATION;
        this.mode = "COMPLETED";
        this.audioEl?.pause();
        this.emit();
      }
    } else if (this.mode === "PAUSED_MANUAL") {
      const diff = this.targetTimelineSec - this.timelineSec;
      if (Math.abs(diff) > 0.0004) {
        // Exponential frame-rate-independent smoothing with zero spring overshoot
        const dampAlpha = this.reducedMotion ? 1.0 : 1 - Math.exp(-dtSec * 8.5);
        const maxBound = this.bundleReady ? TIMELINE_TOTAL_DURATION : 7.5;
        this.timelineSec = Math.max(
          0,
          Math.min(maxBound, this.timelineSec + diff * dampAlpha)
        );
      } else {
        this.timelineSec = this.targetTimelineSec;
      }
    }

    const t = this.timelineSec;
    const phase = phaseAtTimelineTime(t);
    const shouldNotify =
      phase !== this.lastPhase ||
      (isTypingWindow(t) && Math.abs(t - this.lastUiNotifyTimeline) >= 0.02) ||
      Math.abs(t - this.lastUiNotifyTimeline) >= 0.24;

    if (shouldNotify) {
      this.lastPhase = phase;
      this.lastUiNotifyTimeline = t;
      this.emit();
    }

    return t;
  }

  getSnapshot(): CinematicPlaybackSnapshot {
    const t = this.timelineSec;
    const phase = phaseAtTimelineTime(t);
    const unlocked = this.mode === "COMPLETED" || this.mode === "SKIPPED";
    return {
      mode: this.mode,
      timelineSec: Number(t.toFixed(3)),
      targetTimelineSec: Number(this.targetTimelineSec.toFixed(3)),
      animTimeSec: this.animTimeSec,
      phase,
      sceneProgress: Number(phaseProgressAtTime(t).toFixed(3)),
      totalProgress: Number((t / Math.max(0.001, TIMELINE_TOTAL_DURATION)).toFixed(3)),
      playing: this.mode === "AUTO_PLAYING",
      pausedManual: this.mode === "PAUSED_MANUAL",
      portfolioUnlocked: unlocked,
      muted: this.muted,
      hasAudio: this.hasAudio,
      audioNeedsGesture: this.audioNeedsGesture,
      audioStatus: this.audioStatus,
      audioLoaded: this.audioLoaded,
      introCompleted: unlocked,
      reducedMotion: this.reducedMotion,
    };
  }
}
