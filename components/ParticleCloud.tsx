"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  MaxEquation,
  NormalBlending,
  OneFactor,
  ShaderMaterial,
  ZeroFactor,
} from "three";
import type { ParticleFormation } from "../lib/formationTypes";

export interface ParticleCloudProps {
  formation: ParticleFormation;
  emergenceRef: React.RefObject<number>;
  timeRef: React.RefObject<number>;
  referenceDistance: number;
  reducedMotion: boolean;
  pointSizeScale?: number;
}

const VERTEX_SHADER = /* glsl */ `
attribute vec4 aMeta;

uniform float uTime;
uniform float uEmergence;
uniform float uMotionScale;
uniform float uPixelRatio;
uniform float uPointScale;
uniform float uRefDist;

varying float vIntensity;

void main() {
  float lum = aMeta.x;
  float sizeMul = aMeta.y;
  float escape = aMeta.z;
  float seed = aMeta.w;

  // Rim highlights and key facial features coalesce slightly earlier than midtones.
  float delay = (1.0 - lum) * 0.34 + seed * 0.16;
  float localT = smoothstep(delay, min(1.0, delay + 0.50), uEmergence);

  // Deterministic 3D emergence scatter offset; zero once localT reaches 1.0.
  vec3 scatter = vec3(
    sin(seed * 47.13 + position.y * 2.1) * 0.42,
    cos(seed * 31.71 + position.x * 1.9) * 0.28,
    (seed - 0.5) * 1.35 - 0.45
  );

  vec3 pos = mix(position + scatter, position, localT);

  // Subtle living 3D breath & gentle silhouette escape drift (disabled when reducedMotion).
  float coreBreath = sin(uTime * 0.55 + pos.y * 1.7 + seed * 6.2831) * 0.0028 * uMotionScale;
  float escapeDrift = escape * (0.012 * sin(uTime * 0.75 + seed * 12.566) + 0.008 * cos(uTime * 0.45 + seed * 9.42)) * uMotionScale;

  pos.x += sign(pos.x + 0.0001) * escapeDrift * 0.65;
  pos.y += coreBreath + escapeDrift * 0.45;
  pos.z += coreBreath * 0.85;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float dist = max(0.75, -mvPosition.z);
  float perspectiveScale = uRefDist / dist;

  float basePx = mix(1.45, 2.75, sizeMul * 0.62) * uPixelRatio * uPointScale;
  gl_PointSize = clamp(basePx * perspectiveScale * (0.55 + 0.45 * localT), 1.0, 9.0);

  // Strict monochromatic luminance; fade in cleanly from pure #000000.
  float reveal = smoothstep(0.0, 0.38, localT);
  float shimmer = 1.0 + 0.035 * sin(uTime * 1.1 + seed * 19.3) * uMotionScale;
  vIntensity = clamp(lum * reveal * shimmer, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = /* glsl */ `
varying float vIntensity;

void main() {
  if (vIntensity <= 0.002) discard;

  vec2 centered = gl_PointCoord - vec2(0.5);
  float r = length(centered) * 2.0;
  if (r >= 1.0) discard;

  // Crisp core with smooth sub-pixel anti-aliased edge; zero chromatic tint.
  float spot = exp(-r * r * 2.9) * (1.0 - smoothstep(0.68, 1.0, r));
  float silver = vIntensity * spot;

  gl_FragColor = vec4(silver, silver, silver, 1.0);
}
`;

const FRAGMENT_SHADER_FALLBACK = /* glsl */ `
varying float vIntensity;

void main() {
  if (vIntensity <= 0.002) discard;

  vec2 centered = gl_PointCoord - vec2(0.5);
  float r = length(centered) * 2.0;
  if (r >= 1.0) discard;

  float spot = exp(-r * r * 2.9) * (1.0 - smoothstep(0.68, 1.0, r));
  gl_FragColor = vec4(vec3(vIntensity), spot * vIntensity);
}
`;

export function ParticleCloud({
  formation,
  emergenceRef,
  timeRef,
  referenceDistance,
  reducedMotion,
  pointSizeScale = 1,
}: ParticleCloudProps) {
  const { gl } = useThree();
  const materialRef = useRef<ShaderMaterial>(null);

  const supportsMaxBlend = useMemo(() => {
    return gl.capabilities.isWebGL2 || Boolean(gl.extensions.get("EXT_blend_minmax"));
  }, [gl]);

  const geometry = useMemo(() => {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(formation.positions, 3));
    geo.setAttribute("aMeta", new BufferAttribute(formation.meta, 4));
    geo.computeBoundingSphere();
    return geo;
  }, [formation]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uEmergence: { value: reducedMotion ? 1 : 0 },
      uMotionScale: { value: reducedMotion ? 0 : 1 },
      uPixelRatio: { value: gl.getPixelRatio() },
      uPointScale: { value: pointSizeScale },
      uRefDist: { value: referenceDistance },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [gl]
  );

  useFrame(() => {
    const mat = materialRef.current;
    if (!mat) return;
    mat.uniforms.uTime.value = timeRef.current;
    mat.uniforms.uEmergence.value = emergenceRef.current;
    mat.uniforms.uMotionScale.value = reducedMotion ? 0 : 1;
    mat.uniforms.uPixelRatio.value = gl.getPixelRatio();
    mat.uniforms.uPointScale.value = pointSizeScale;
    mat.uniforms.uRefDist.value = referenceDistance;
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={supportsMaxBlend ? FRAGMENT_SHADER : FRAGMENT_SHADER_FALLBACK}
        uniforms={uniforms}
        depthWrite={false}
        depthTest={false}
        transparent={!supportsMaxBlend}
        blending={supportsMaxBlend ? CustomBlending : NormalBlending}
        blendEquation={supportsMaxBlend ? MaxEquation : AddEquation}
        blendSrc={OneFactor}
        blendDst={OneFactor}
        blendEquationAlpha={AddEquation}
        blendSrcAlpha={OneFactor}
        blendDstAlpha={ZeroFactor}
      />
    </points>
  );
}
