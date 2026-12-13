export const scenes = ["Awakening", "Identity", "Transformation", "Introduction"] as const;
export const starts = [0, 2.3, 5.8, 10] as const;
export const duration = 12;
export function sceneAt(seconds: number) {
  return seconds >= starts[3] ? 3 : seconds >= starts[2] ? 2 : seconds >= starts[1] ? 1 : 0;
}
