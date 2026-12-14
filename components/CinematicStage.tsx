"use client";

import dynamic from "next/dynamic";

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
    <ClientStage
      portraitSrc={portraitSrc}
      mindRefSrc={mindRefSrc}
      narrationSrc={narrationSrc}
    />
  );
}
