import { randomSource } from "./particles";

// Sort short horizontal strips from left to right in both clouds. Corresponding
// indices then travel similar routes without an all-pairs nearest-neighbour search.
function spatialOrder(points: Float32Array) {
  const order = Uint32Array.from({ length: points.length / 3 }, (_, i) => i);
  order.sort((a, b) => points[a * 3 + 1] - points[b * 3 + 1]);
  const strip = Math.ceil(order.length / 40);
  for (let i = 0; i < order.length; i += strip) {
    order.subarray(i, i + strip).sort((a, b) => points[a * 3] - points[b * 3]);
  }
  return order;
}

export function samplePortrait({ width, height, data }: ImageData, base: Float32Array) {
  const count = base.length / 3;
  const light = new Float32Array(width * height);
  const stride = width + 1;
  const integral = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      const p = y * width + x, i = 4 * p;
      light[p] = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) * data[i + 3] / 65025;
      row += light[p];
      integral[(y + 1) * stride + x + 1] = row + integral[y * stride + x + 1];
    }
  }
  function mean(x: number, y: number, radius: number) {
    const l = Math.max(0, x - radius), r = Math.min(width, x + radius + 1);
    const t = Math.max(0, y - radius), b = Math.min(height, y + radius + 1);
    return (integral[b * stride + r] - integral[t * stride + r] - integral[b * stride + l] + integral[t * stride + l]) / ((r - l) * (b - t));
  }

  const cdf = new Float64Array(light.length);
  let total = 0;
  for (let p = 0; p < light.length; p++) {
    const value = Math.max(0, light[p] - 0.022);
    const ridge = Math.max(0, light[p] - mean(p % width, Math.floor(p / width), 3));
    total += value * (0.65 + 0.9 * value) + Math.min(value, ridge) * 0.8;
    cdf[p] = total;
  }
  if (!total) throw new Error("No visible portrait pixels");
  const random = randomSource(1703);
  const scale = Math.min(3.65 / width, 2.85 / height);
  const samples = new Float32Array(base.length);
  const sourceTones = new Float32Array(count);
  const radius = Math.max(2, Math.round(height * 0.024));
  for (let i = 0, p = 0; i < count; i++) {
    const target = total * (i + random()) / count;
    while (p < cdf.length - 1 && cdf[p] <= target) p++;
    const x = p % width, y = Math.floor(p / width);
    const broad = mean(x, y, radius);
    let dx = 0, dy = 0;
    // Only disperse sparse, illuminated contours bordering the dark background.
    if (broad < 0.095 && light[p] > broad * 2 && random() < 0.09) {
      const gx = mean(Math.min(width - 1, x + radius), y, radius) - mean(Math.max(0, x - radius), y, radius);
      const gy = mean(x, Math.min(height - 1, y + radius), radius) - mean(x, Math.max(0, y - radius), radius);
      const distance = random() ** 2 * radius * 1.8 / Math.max(0.025, Math.hypot(gx, gy));
      dx = -gx * distance;
      dy = -gy * distance;
    }
    samples[i * 3] = (x + random() + dx - width / 2) * scale;
    samples[i * 3 + 1] = (height / 2 - y - random() - dy) * scale;
    samples[i * 3 + 2] = 0.49 * Math.sqrt(broad) + 0.045 * (light[p] - broad) + (random() - 0.5) * 0.014;
    sourceTones[i] = Math.min(1, 0.25 + 0.79 * Math.sqrt(light[p]));
  }
  const from = spatialOrder(samples), to = spatialOrder(base);
  const positions = new Float32Array(base.length), tones = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const s = from[i], d = to[i];
    for (let axis = 0; axis < 3; axis++) positions[d * 3 + axis] = samples[s * 3 + axis];
    tones[d] = sourceTones[s];
  }
  return { positions, tones };
}
