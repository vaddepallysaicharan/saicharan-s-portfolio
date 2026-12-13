import { CinematicStage } from "../components/CinematicStage";

export default function Page() {
  return (
    <CinematicStage
      portraitSrc={process.env.PORTRAIT_SRC ?? "/portrait.webp"}
      mindRefSrc={
        process.env.MIND_REF_SRC ?? "/028dc0d8a715ce7272ea22074220b40f.jpg"
      }
      narrationSrc={process.env.NARRATION_SRC}
    />
  );
}
