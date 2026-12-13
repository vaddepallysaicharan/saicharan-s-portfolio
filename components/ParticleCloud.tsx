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
  voidFormation: ParticleFormation;
  portraitFormation?: ParticleFormation;
  mindFormation?: ParticleFormation;
  introTimeRef: React.RefObject<number>;
  introProgressRef: React.RefObject<number>;
  progressRef: React.RefObject<number>;
  timeRef: React.RefObject<number>;
  referenceDistance: number;
  reducedMotion: boolean;
  pointSizeScale?: number;
}

const VERTEX_SHADER = /* glsl */ `
attribute vec4 aMeta;
attribute vec3 aVoidPos;
attribute vec4 aVoidMeta;
attribute vec3 aTargetPos;
attribute vec4 aTargetMeta;

uniform float uTime;
uniform float uIntroTime;
uniform float uIntroProgress;
uniform float uHasPortrait;
uniform float uProgress;
uniform float uMotionScale;
uniform float uPixelRatio;
uniform float uPointScale;
uniform float uRefDist;

varying float vIntensity;

void main() {
  float voidLum = aVoidMeta.x;
  float voidSize = aVoidMeta.y;
  float voidDepth = aVoidMeta.z;
  float seed = aVoidMeta.w;

  float lum1 = aMeta.x;
  float size1 = aMeta.y;
  float escape1 = aMeta.z;
  float hierarchy = aMeta.w;

  float lum2 = aTargetMeta.x;
  float size2 = aTargetMeta.y;
  float coreWeight = aTargetMeta.z;
  float arcU = aTargetMeta.w;

  // --- Phase A & B: Infinite Void & Subtle Center Attraction (0s - 5s) ---
  vec3 voidDrift = vec3(
    sin(uTime * 0.23 + seed * 41.7 + aVoidPos.y * 0.7),
    cos(uTime * 0.19 + seed * 37.3 + aVoidPos.x * 0.6),
    sin(uTime * 0.17 + seed * 53.1 + aVoidPos.z * 0.5)
  ) * (0.14 + 0.16 * voidDepth) * uMotionScale;

  float attractT = smoothstep(3.0, 5.2, uIntroTime) * (1.0 - smoothstep(5.6, 8.2, uIntroTime));
  vec3 voidAnimated = (aVoidPos + voidDrift) * (1.0 - 0.14 * attractT);

  // --- Phase C & D: Curved Organic Convergence (4s - 10.5s) ---
  // Anatomical hierarchy: silhouette -> hair/jaw -> nose/cheeks -> eyes/brows -> lips -> shoulders -> escaping details
  float cStart = mix(3.85, 6.55, hierarchy) + (seed - 0.5) * 0.42;
  float cEnd   = mix(6.65, 10.15, hierarchy) + (seed - 0.5) * 0.36;
  float rawConvT = smoothstep(cStart, cEnd, uIntroTime);

  // Force full convergence if introProgress reached 1.0 (skip / reduced-motion / completed)
  float convT = max(rawConvT, smoothstep(0.92, 1.0, uIntroProgress)) * uHasPortrait;
  float arcBell = sin(convT * 3.14159265);

  vec3 toTarget = position - voidAnimated;
  vec3 axisHint = normalize(vec3(
    sin(seed * 17.31) * 0.65,
    cos(seed * 11.93) * 0.72 + 0.45,
    sin(seed * 29.17) * 0.65
  ));
  vec3 curveDir = normalize(cross(normalize(toTarget + vec3(0.0001)), axisHint) + vec3(0.0001));
  float curveAmp = (0.26 + 0.42 * seed) * length(toTarget) * 0.30;
  vec3 curvedArc = curveDir * curveAmp * arcBell * (1.0 - convT * 0.35) * uMotionScale;

  vec3 portraitPos = mix(voidAnimated, position, convT) + curvedArc;

  // --- Scene 1 -> Scene 2 Scroll-Driven Transition (uProgress: 0.0 -> 1.0) ---
  float radial = clamp(length(position.xy / vec2(1.02, 0.86)), 0.0, 1.0);
  float hairBoost = smoothstep(0.26, 0.70, position.y) * 0.32;
  float shoulderBoost = smoothstep(-0.22, -0.74, position.y) * 0.32;
  float escapeBoost = step(0.05, escape1) * 0.24;
  float periphOrder = clamp(radial * 0.52 + hairBoost + shoulderBoost + escapeBoost, 0.0, 1.0);

  float startAt = mix(0.245, 0.15, periphOrder);
  float resolveEnd = mix(0.85, 0.74, coreWeight);
  float morphT = smoothstep(startAt, resolveEnd, uProgress);
  float flowBell = sin(morphT * 3.14159265);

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

  // --- Restrained Living Motion (reduced as particles settle onto portrait) ---
  float settledPortrait = smoothstep(0.75, 1.0, convT) * (1.0 - morphT);
  float mindState = smoothstep(0.66, 0.88, uProgress);
  float coreBreath = sin(uTime * 0.55 + pos.y * 1.7 + seed * 6.2831) * 0.0026 * uMotionScale * max(settledPortrait, mindState);
  float escapeDrift = settledPortrait * escape1 * (
    0.012 * sin(uTime * 0.75 + seed * 12.566) +
    0.008 * cos(uTime * 0.45 + seed * 9.42)
  ) * uMotionScale;
  float mindDrift = mindState * 0.0032 * sin(uTime * 0.65 + arcU * 6.2831 + seed * 12.566) * uMotionScale;

  pos.x += sign(pos.x + 0.0001) * escapeDrift * 0.65 + mindDrift * 0.7;
  pos.y += coreBreath + escapeDrift * 0.45 + mindDrift * 0.5;
  pos.z += coreBreath * 0.85 + mindDrift;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float dist = max(0.75, -mvPosition.z);
  float perspectiveScale = uRefDist / dist;

  float targetSize = mix(size1, size2 * 0.84, morphT);
  float activeSize = mix(voidSize, targetSize, convT);
  float flowShrink = 1.0 - 0.18 * flowBell;
  float basePx = mix(1.42, 2.70, activeSize * 0.62) * uPixelRatio * uPointScale * flowShrink;
  gl_PointSize = clamp(basePx * perspectiveScale, 1.0, 9.0);

  // Void particles exist immediately on entry with subtle initial softness
  float voidFadeIn = 0.76 + 0.24 * smoothstep(0.0, 0.45, max(uIntroTime, uIntroProgress * 12.0));
  float targetLum = mix(lum1, lum2, morphT);
  float baseLum = mix(voidLum, targetLum, convT);

  float convGlow = arcBell * 0.09 * uMotionScale;
  float signalPulse = mindState * smoothstep(0.72, 1.0, sin(arcU * 12.566 - uTime * 1.35 + seed * 25.13)) * 0.24 * uMotionScale;
  float flowSpark = flowBell * (0.08 + 0.14 * smoothstep(0.7, 1.0, sin(seed * 31.4 + uTime * 1.8))) * uMotionScale;
  float shimmer = 1.0 + 0.03 * sin(uTime * 1.1 + seed * 19.3) * uMotionScale;

  vIntensity = clamp((baseLum * shimmer + convGlow + signalPulse + flowSpark) * voidFadeIn, 0.0, 1.0);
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
  voidFormation,
  portraitFormation,
  mindFormation,
  introTimeRef,
  introProgressRef,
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
    const portrait = portraitFormation ?? voidFormation;
    const mind = mindFormation ?? portrait;

    geo.setAttribute("position", new BufferAttribute(portrait.positions, 3));
    geo.setAttribute("aMeta", new BufferAttribute(portrait.meta, 4));
    geo.setAttribute("aVoidPos", new BufferAttribute(voidFormation.positions, 3));
    geo.setAttribute("aVoidMeta", new BufferAttribute(voidFormation.meta, 4));
    geo.setAttribute("aTargetPos", new BufferAttribute(mind.positions, 3));
    geo.setAttribute("aTargetMeta", new BufferAttribute(mind.meta, 4));
    geo.computeBoundingSphere();
    return geo;
  }, [voidFormation, portraitFormation, mindFormation]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntroTime: { value: 0 },
      uIntroProgress: { value: 0 },
      uHasPortrait: { value: portraitFormation ? 1 : 0 },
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
    mat.uniforms.uIntroTime.value = introTimeRef.current;
    mat.uniforms.uIntroProgress.value = introProgressRef.current;
    mat.uniforms.uHasPortrait.value = portraitFormation ? 1 : 0;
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
