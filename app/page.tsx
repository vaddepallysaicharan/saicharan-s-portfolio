import { CinematicStage } from "../components/CinematicStage";

export default function Page() {
  return (
    <CinematicStage portraitSrc={process.env.PORTRAIT_SRC ?? "/portrait.webp"} />
  );
}
