import { buildAllProjectFormations } from "./projectSculptureBuilder";

self.onmessage = ({ data }: MessageEvent<boolean>) => {
  const formations = buildAllProjectFormations(data);
  const buffers = Object.values(formations).flatMap(f => [
    f.positions.buffer, f.meta.buffer, f.linePositions.buffer, f.lineAlphas.buffer,
  ]);
  self.postMessage(formations, { transfer: buffers });
};
