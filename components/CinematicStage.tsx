"use client";

import dynamic from "next/dynamic";

const ClientStage = dynamic(() => import("./ClientStage"), {
  ssr: false,
  loading: () => <main className="stage" aria-hidden="true" />,
});

export interface CinematicStageProps {
  portraitSrc: string;
}

export function CinematicStage({ portraitSrc }: CinematicStageProps) {
  return <ClientStage portraitSrc={portraitSrc} />;
}
