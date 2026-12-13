import { createFormation, randomSource } from "../lib/particles";

export function ParticleStill() {
  const points = createFormation(19000);
  const random = randomSource(971);
  const layers: string[][] = Array.from({ length: 6 }, () => []);
  for (let i = 0; i < points.length; i += 3) {
    const light = Math.min(5, Math.max(0, Math.floor((points[i + 2] + 1) * 2 + random() * 1.6)));
    layers[light].push(`M${(210 + points[i] * 132).toFixed(1)} ${(210 - points[i + 1] * 132).toFixed(1)}h.01`);
  }
  return <svg viewBox="0 0 420 420" aria-hidden="true" className="still"><g stroke="#e6f0ff" strokeLinecap="round">{layers.map((paths, i) => <path key={i} d={paths.join("")} strokeWidth={0.48 + i * 0.09} opacity={0.12 + i * 0.145}/>)}</g></svg>;
}
