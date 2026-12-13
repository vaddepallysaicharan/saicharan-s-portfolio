import { useEffect, useMemo, useState } from "react";
import { samplePortrait } from "../lib/portrait";

async function readPortrait(src: string, base: Float32Array) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const scale = Math.min(1, 920 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image sampling unavailable");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return samplePortrait(ctx.getImageData(0, 0, canvas.width, canvas.height), base);
}

export function ParticlePortrait({ base, src }: { base: Float32Array; src?: string }) {
  const [photo, setPhoto] = useState<Awaited<ReturnType<typeof readPortrait>> | null>(null);
  const emptyTone = useMemo(() => new Float32Array(base.length / 3).fill(-1), [base]);
  useEffect(() => {
    if (!src) return;
    let active = true;
    readPortrait(src, base)
      .then(result => { if (active) setPhoto(result); })
      .catch(() => { if (active) setPhoto(null); });
    return () => { active = false; };
  }, [src, base]);
  const sample = src && photo?.positions.length === base.length ? photo : null;
  return <>
    <bufferAttribute attach="attributes-identity" args={[sample?.positions ?? base, 3]}/>
    <bufferAttribute attach="attributes-portraitTone" args={[sample?.tones ?? emptyTone, 1]}/>
  </>;
}
