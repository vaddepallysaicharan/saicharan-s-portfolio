import {
  phaseAtTimelineTime,
  phaseProgressAtTime,
  TIMELINE_TOTAL_DURATION,
} from "./cinematicTimeline";
import type { TimelinePhaseId } from "./formationTypes";

export interface CinematicPlaybackSnapshot {
  readonly timelineSec: number;
  readonly animTimeSec: number;
  readonly phase: TimelinePhaseId;
  readonly sceneProgress: number;
  readonly totalProgress: number;
  readonly playing: boolean;
  readonly muted: boolean;
  readonly hasAudio: boolean;
  readonly audioNeedsGesture: boolean;
  readonly introCompleted: boolean;
  readonly reducedMotion: boolean;
}

type Listener = (snapshot: CinematicPlaybackSnapshot) => void;

function isTypingWindow(t: number): boolean {
  return (
    (t >= 1.35 && t <= 8.15) ||
    (t >= 10.35 && t <= 14.05) ||
    (t >= 21.1 && t <= 29.85) ||
    (t >= 39.8 && t <= 48.3) ||
    (t >= 52.0 && t <= 58.3) ||
    (t >= 58.8 && t <= 67.4) ||
    (t >= 67.9 && t <= 116.0)
  );
}

/**
 * Single authoritative cinematic playback controller.
 * Completely independent of window.scrollY / wheel / touch scroll events during the film.
 * Decouples 60 FPS WebGL uniform reads from throttled React typing UI notifications.
 */
export class CinematicController {
  private timelineSec = 0;
  private animTimeSec = 0;
  private playing = true;
  private muted = false;
  private audioNeedsGesture = false;
  private hasAudio = false;
  private introCompleted = false;
  private reducedMotion = false;
  private bundleReady = false;
  private audioEl: HTMLAudioElement | null = null;
  private listeners = new Set<Listener>();
  private lastUiNotifyTimeline = -1;
  private lastPhase: TimelinePhaseId = "VOID_PARTICLES";

  constructor(initialSeekSec: number | null, reducedMotion: boolean, hasAudio: boolean) {
    this.reducedMotion = reducedMotion;
    this.hasAudio = hasAudio;
    this.audioNeedsGesture = hasAudio;
    if (initialSeekSec !== null) {
      const clamped = Math.max(0, Math.min(TIMELINE_TOTAL_DURATION, initialSeekSec));
      this.timelineSec = clamped;
      this.playing = false;
      this.introCompleted = clamped >= TIMELINE_TOTAL_DURATION - 0.25;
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

  getTimelineSec(): number {
    return this.timelineSec;
  }

  getAnimTimeSec(): number {
    return this.animTimeSec;
  }

  isPlaying(): boolean {
    return this.playing;
  }

  setBundleReady(ready: boolean): void {
    this.bundleReady = ready;
  }

  setReducedMotion(rm: boolean): void {
    if (this.reducedMotion === rm) return;
    this.reducedMotion = rm;
    this.emit();
  }

  attachAudio(audio: HTMLAudioElement | null, src?: string): void {
    this.audioEl = audio;
    this.hasAudio = Boolean(src && audio);
    if (!src || !audio) {
      this.audioNeedsGesture = false;
      this.emit();
      return;
    }
    audio.muted = this.muted;
    if (this.playing && !this.muted) {
      audio
        .play()
        .then(() => {
          this.audioNeedsGesture = false;
          this.emit();
        })
        .catch(() => {
          this.audioNeedsGesture = true;
          this.emit();
        });
    }
  }

  enableAudioFromGesture(): void {
    const audio = this.audioEl;
    this.muted = false;
    if (!audio) {
      this.audioNeedsGesture = false;
      this.emit();
      return;
    }
    audio.muted = false;
    if (Number.isFinite(audio.duration)) {
      audio.currentTime = Math.min(this.timelineSec, audio.duration);
    } else {
      audio.currentTime = this.timelineSec;
    }
    if (this.playing) {
      audio
        .play()
        .then(() => {
          this.audioNeedsGesture = false;
          this.emit();
        })
        .catch(() => {
          this.audioNeedsGesture = false;
          this.emit();
        });
    } else {
      this.audioNeedsGesture = false;
      this.emit();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.audioEl) {
      this.audioEl.muted = muted;
      if (!muted && this.playing) {
        if (Number.isFinite(this.audioEl.duration)) {
          this.audioEl.currentTime = Math.min(this.timelineSec, this.audioEl.duration);
        }
        this.audioEl
          .play()
          .then(() => {
            this.audioNeedsGesture = false;
            this.emit();
          })
          .catch(() => {
            this.audioNeedsGesture = true;
            this.emit();
          });
        return;
      }
    }
    this.emit();
  }

  toggleMute(): void {
    this.setMuted(!this.muted);
  }

  play(): void {
    if (this.timelineSec >= TIMELINE_TOTAL_DURATION - 0.05) {
      this.timelineSec = 0;
      this.introCompleted = false;
    }
    this.playing = true;
    if (this.audioEl && !this.muted) {
      if (Number.isFinite(this.audioEl.duration)) {
        this.audioEl.currentTime = Math.min(this.timelineSec, this.audioEl.duration);
      }
      this.audioEl.play().catch(() => {});
    }
    this.emit();
  }

  pause(): void {
    this.playing = false;
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
    this.emit();
  }

  togglePlay(): void {
    if (this.playing) {
      this.pause();
    } else {
      this.play();
    }
  }

  seek(seconds: number): void {
    const clamped = Math.max(0, Math.min(TIMELINE_TOTAL_DURATION, seconds));
    this.timelineSec = clamped;
    this.playing = false;
    if (this.audioEl) {
      this.audioEl.pause();
      if (Number.isFinite(this.audioEl.duration)) {
        this.audioEl.currentTime = Math.min(clamped, this.audioEl.duration);
      }
    }
    this.introCompleted = clamped >= TIMELINE_TOTAL_DURATION - 0.25;
    this.lastPhase = phaseAtTimelineTime(clamped);
    this.lastUiNotifyTimeline = clamped;
    this.emit();
  }

  skipIntro(): void {
    const endTarget = Math.max(0, TIMELINE_TOTAL_DURATION - 0.4);
    this.timelineSec = endTarget;
    this.playing = false;
    this.introCompleted = true;
    if (this.audioEl) {
      this.audioEl.pause();
      if (Number.isFinite(this.audioEl.duration)) {
        this.audioEl.currentTime = Math.min(endTarget, this.audioEl.duration);
      }
    }
    this.lastPhase = phaseAtTimelineTime(endTarget);
    this.lastUiNotifyTimeline = endTarget;
    this.emit();
  }

  replay(): void {
    this.timelineSec = 0;
    this.introCompleted = false;
    this.playing = true;
    if (this.audioEl) {
      this.audioEl.currentTime = 0;
      if (!this.muted) {
        this.audioEl.play().catch(() => {});
      }
    }
    this.lastPhase = phaseAtTimelineTime(0);
    this.lastUiNotifyTimeline = 0;
    this.emit();
  }

  /**
   * Advances the monotonic film clock once per rendered frame.
   * Zero dependency on scroll position or wheel input.
   */
  stepFrame(dtSec: number): number {
    if (!this.reducedMotion) {
      this.animTimeSec += dtSec;
    }

    if (this.playing) {
      const audioEl = this.audioEl;
      const audioSynced = Boolean(
        audioEl && !this.muted && !audioEl.paused && !audioEl.ended
      );

      if (audioSynced && audioEl) {
        // Gentle lock onto audio currentTime without backward jitter
        const targetT = Math.min(TIMELINE_TOTAL_DURATION, audioEl.currentTime);
        if (targetT > this.timelineSec || this.timelineSec - targetT > 0.25) {
          this.timelineSec = targetT;
        }
      } else {
        const rate = this.reducedMotion ? 1.85 : 1.0;
        const maxAllowed = this.bundleReady ? TIMELINE_TOTAL_DURATION : 7.5;
        this.timelineSec = Math.min(maxAllowed, this.timelineSec + dtSec * rate);
      }

      if (this.bundleReady && this.timelineSec >= TIMELINE_TOTAL_DURATION - 0.15) {
        if (!this.introCompleted) {
          this.introCompleted = true;
          this.emit();
        }
      }
    }

    const t = this.timelineSec;
    const phase = phaseAtTimelineTime(t);
    const shouldNotify =
      phase !== this.lastPhase ||
      (isTypingWindow(t) && Math.abs(t - this.lastUiNotifyTimeline) >= 0.032) ||
      Math.abs(t - this.lastUiNotifyTimeline) >= 0.28;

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
    return {
      timelineSec: Number(t.toFixed(3)),
      animTimeSec: this.animTimeSec,
      phase,
      sceneProgress: Number(phaseProgressAtTime(t).toFixed(3)),
      totalProgress: Number((t / Math.max(0.001, TIMELINE_TOTAL_DURATION)).toFixed(3)),
      playing: this.playing,
      muted: this.muted,
      hasAudio: this.hasAudio,
      audioNeedsGesture: this.audioNeedsGesture,
      introCompleted: this.introCompleted,
      reducedMotion: this.reducedMotion,
    };
  }
}
