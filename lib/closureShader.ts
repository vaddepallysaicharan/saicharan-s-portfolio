/** Shared clip-space closure at the boundary between the two particle renderers. */
export const closureShader = `
vec3 closurePosition(float seed, float aspect) {
  float angle = seed * 31.4159;
  float radius = 0.012 + 0.048 * fract(seed * 37.3);
  return vec3(cos(angle) * radius / aspect, 0.025 + sin(angle * 0.7) * radius * 0.74, 0.0);
}
`;
