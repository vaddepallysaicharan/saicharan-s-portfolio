// Shared deterministic geometry keeps the server-rendered still and GPU scene aligned.
export function randomSource(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

export function createFormation(count: number) {
  const random = randomSource(29);
  const points = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = random() * Math.PI * 2;
    const v = random() * Math.PI * 2;
    const dust = i % 9 === 0 ? (random() - 0.5) * 0.43 : (random() - 0.5) * 0.019;
    const rib = Math.round(v * 26) / 26 + (v - Math.round(v * 26) / 26) * 0.25;
    const radius = 0.93 + 0.41 * Math.cos(rib) + 0.22 * Math.sin(3 * u + rib) + dust;
    const x = radius * Math.cos(u);
    const y = radius * Math.sin(u);
    const z = 0.52 * Math.sin(rib) + 0.35 * Math.cos(2 * u + rib);
    points.set([0.76 * x - 0.42 * y + 0.35 * z, 0.43 * x + 0.94 * y + 0.33 * z, z], i * 3);
  }
  return points;
}
