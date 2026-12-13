"use client";

import dynamic from "next/dynamic";

const ClientStage = dynamic(() => import("./ClientStage"), {
  ssr: false,
  loading: () => (
    <div className="scroll-runway">
      <main className="stage" aria-hidden="true" />
    </div>
  ),
});

export interface CinematicStageProps {
  portraitSrc: string;
  mindRefSrc: string;
}

export function CinematicStage({ portraitSrc, mindRefSrc }: CinematicStageProps) {
  return <ClientStage portraitSrc={portraitSrc} mindRefSrc={mindRefSrc} />;
}
