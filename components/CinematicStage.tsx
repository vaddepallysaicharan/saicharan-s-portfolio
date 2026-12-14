"use client";

import dynamic from "next/dynamic";
import { PortfolioShell } from "./PortfolioShell";
import { StageErrorBoundary } from "./StageErrorBoundary";

const ClientStage = dynamic(() => import("./ClientStage"), {
  ssr: false,
  loading: () => (
    <div className="scroll-runway">
      <main className="stage stage--loading" aria-label="Loading portfolio">
        <p className="stage-loading-label">Loading...</p>
      </main>
    </div>
  ),
});

export interface CinematicStageProps {
  portraitSrc: string;
  mindRefSrc: string;
  narrationSrc?: string;
}

export function CinematicStage({
  portraitSrc,
  mindRefSrc,
  narrationSrc,
}: CinematicStageProps) {
  return (
    <StageErrorBoundary
      name="CinematicStageRoot"
      fallback={
        <div
          className="cinematic-shell cinematic-shell--unlocked"
          data-boot-state="FALLBACK_PORTFOLIO"
          data-handoff-state="PORTFOLIO_ACTIVE"
        >
          <PortfolioShell
            fromSparkCompletion={false}
            assemblyState="ready"
            portraitSrc={portraitSrc}
            reducedMotion={false}
            onReplayIntro={() => window.location.reload()}
          />
        </div>
      }
    >
      <ClientStage
        portraitSrc={portraitSrc}
        mindRefSrc={mindRefSrc}
        narrationSrc={narrationSrc}
      />
    </StageErrorBoundary>
  );
}
