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
  targetFormation?: ParticleFormation;
  emergenceRef: React.RefObject<number>;
  progressRef: React.RefObject<number>;
  timeRef: React.RefObject<number>;
  referenceDistance: number;
  reducedMotion: boolean;
  pointSizeScale?: number;
}

const VERTEX_SHADER = /* glsl */ `
attribute vec4 aMeta;
attribute vec3 aTargetPos;
attribute vec4 aTargetMeta;

uniform float uTime;
uniform float uEmergence;
uniform float uProgress;
uniform float uMotionScale;
uniform float uPixelRatio;
uniform float uPointScale;
uniform float uRefDist;

varying float vIntensity;

void main() {
  float lum1 = aMeta.x;
  float size1 = aMeta.y;
  float escape1 = aMeta.z;
  float seed = aMeta.w;

  float lum2 = aTargetMeta.x;
  float size2 = aTargetMeta.y;
  float coreWeight = aTargetMeta.z;
  float arcU = aTargetMeta.w;

  // --- Scene 1 Emergence (0.0 -> 1.0 on initial load) ---
  float delay = (1.0 - lum1) * 0.34 + seed * 0.16;
  float localEmergence = smoothstep(delay, min(1.0, delay + 0.50), uEmergence);

  vec3 scatter = vec3(
    sin(seed * 47.13 + position.y * 2.1) * 0.42,
    cos(seed * 31.71 + position.x * 1.9) * 0.28,
    (seed - 0.5) * 1.35 - 0.45
  );
  vec3 portraitPos = mix(position + scatter, position, localEmergence);

  // --- Scene 1 -> Scene 2 Scroll-Driven Transition (uProgress: 0.0 -> 1.0) ---
  // Region-aware dissolution: outer hair, shoulders, and escaping rim peel first (0.15);
  // central facial features linger slightly longer (0.24).
  float radial = clamp(length(position.xy / vec2(1.02, 0.86)), 0.0, 1.0);
  float hairBoost = smoothstep(0.26, 0.70, position.y) * 0.32;
  float shoulderBoost = smoothstep(-0.22, -0.74, position.y) * 0.32;
  float escapeBoost = step(0.05, escape1) * 0.24;
  float periphOrder = clamp(radial * 0.52 + hairBoost + shoulderBoost + escapeBoost, 0.0, 1.0);

  float startAt = mix(0.245, 0.15, periphOrder);
  // Core-first Mind resolution: central cranium & throat nexus arrive by 0.76;
  // outer expressive crown/bust paths finish by 0.85.
  float resolveEnd = mix(0.85, 0.74, coreWeight);

  float morphT = smoothstep(startAt, resolveEnd, uProgress);
  float flowBell = sin(morphT * 3.14159265);

  // Curved 3D signal-flow trajectory between formations (peaks during Phase C 0.35-0.60)
  float streamId = floor(seed * 7.0);
  float streamAngle = streamId * 0.897 + morphT * 4.2;
  float swirlPhase = streamAngle + position.y * 1.45;
  float streamBand = (streamId - 3.0) * 0.12;
  vec3 flowOffset = vec3(
    sin(swirlPhase) * 0.58 + cos(streamAngle * 1.5) * 0.18,
    cos(swirlPhase * 0.9 + aTargetPos.x * 1.4) * 0.38 + 0.08,
    sin(streamId * 2.1 + morphT * 4.5) * 0.46 + streamBand
  ) * flowBell * (1.05 - 0.25 * coreWeight);

  vec3 pos = mix(portraitPos, aTargetPos, morphT) + flowOffset;

  // --- Ambient Living Motion (Scene 1 vs Scene 2) ---
  float mindState = smoothstep(0.66, 0.88, uProgress);
  float coreBreath = sin(uTime * 0.55 + pos.y * 1.7 + seed * 6.2831) * 0.0026 * uMotionScale;
  float escapeDrift = (1.0 - morphT) * escape1 * (
    0.012 * sin(uTime * 0.75 + seed * 12.566) +
    0.008 * cos(uTime * 0.45 + seed * 9.42)
  ) * uMotionScale;

  // Restrained neural micro-drift along Mind figure
  float mindDrift = mindState * 0.0032 * sin(uTime * 0.65 + arcU * 6.2831 + seed * 12.566) * uMotionScale;

  pos.x += sign(pos.x + 0.0001) * escapeDrift * 0.65 + mindDrift * 0.7;
  pos.y += coreBreath + escapeDrift * 0.45 + mindDrift * 0.5;
  pos.z += coreBreath * 0.85 + mindDrift;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float dist = max(0.75, -mvPosition.z);
  float perspectiveScale = uRefDist / dist;

  float sizeMul = mix(size1, size2 * 0.84, morphT);
  float flowShrink = 1.0 - 0.18 * flowBell;
  float basePx = mix(1.42, 2.70, sizeMul * 0.62) * uPixelRatio * uPointScale * flowShrink;
  gl_PointSize = clamp(basePx * perspectiveScale * (0.55 + 0.45 * localEmergence), 1.0, 9.0);

  // Strict monochromatic luminance + traveling neural pulse in Scene 2
  float reveal = smoothstep(0.0, 0.38, localEmergence);
  float baseLum = mix(lum1, lum2, morphT);
  float signalPulse = mindState * smoothstep(0.72, 1.0, sin(arcU * 12.566 - uTime * 1.35 + seed * 25.13)) * 0.24 * uMotionScale;
  float flowSpark = flowBell * (0.08 + 0.14 * smoothstep(0.7, 1.0, sin(seed * 31.4 + uTime * 1.8))) * uMotionScale;
  float shimmer = 1.0 + 0.03 * sin(uTime * 1.1 + seed * 19.3) * uMotionScale;

  vIntensity = clamp((baseLum * shimmer + signalPulse + flowSpark) * reveal, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = /* glsl */ `
varying float vIntensity;

void main() {
  if (vIntensity <= 0.002) discard;

  vec2 centered = gl_PointCoord - vec2(0.5);
  float r = length(centered) * 2.0;
  if (r >= 1.0) discard;

  float spot = exp(-r * r * 2.95) * (1.0 - smoothstep(0.68, 1.0, r));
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

  float spot = exp(-r * r * 2.95) * (1.0 - smoothstep(0.68, 1.0, r));
  gl_FragColor = vec4(vec3(vIntensity), spot * vIntensity);
}
`;

export function ParticleCloud({
  formation,
  targetFormation,
  emergenceRef,
  progressRef,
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
    const target = targetFormation ?? formation;
    geo.setAttribute("aTargetPos", new BufferAttribute(target.positions, 3));
    geo.setAttribute("aTargetMeta", new BufferAttribute(target.meta, 4));
    geo.computeBoundingSphere();
    return geo;
  }, [formation, targetFormation]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uEmergence: { value: reducedMotion ? 1 : 0 },
      uProgress: { value: 0 },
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
    mat.uniforms.uProgress.value = progressRef.current;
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
