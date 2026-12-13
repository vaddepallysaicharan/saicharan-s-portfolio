import { CinematicScene } from "../components/CinematicScene";
import { ParticleStill } from "../components/ParticleStill";

export default function Page() {
  return <CinematicScene still={<ParticleStill/>} portraitSrc={process.env.PORTRAIT_SRC ?? "/portrait.webp"}/>;
}
