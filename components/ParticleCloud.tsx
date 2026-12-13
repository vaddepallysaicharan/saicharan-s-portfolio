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
  timelineRef: React.RefObject<number>;
  timeRef: React.RefObject<number>;
  referenceDistance: number;
  reducedMotion: boolean;
  pointSizeScale?: number;
}

const VERTEX_SHADER = /* glsl */ `
attribute vec4 aMeta;
attribute vec3 aVoidPos;
attribute vec4 aVoidMeta;
attribute vec3 aShardPivot;
attribute vec4 aShardMeta;
attribute vec3 aTargetPos;
attribute vec4 aTargetMeta;

uniform float uTime;
uniform float uTimeline;
uniform float uHasPortrait;
uniform float uMotionScale;
uniform float uPixelRatio;
uniform float uPointScale;
uniform float uRefDist;

varying float vIntensity;

vec3 rotateAroundAxis(vec3 v, vec3 axis, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return v * c + cross(axis, v) * s + axis * dot(axis, v) * (1.0 - c);
}

void main() {
  float voidLum = aVoidMeta.x;
  float voidSize = aVoidMeta.y;
  float voidDepth = aVoidMeta.z;
  float seed = aVoidMeta.w;

  float lum1 = aMeta.x;
  float size1 = aMeta.y;
  float escape1 = aMeta.z;
  float hierarchy = aMeta.w;

  float shardSeed = aShardMeta.x;
  float crackProx = aShardMeta.y;
  float shardDelay = aShardMeta.z;

  float lum2 = aTargetMeta.x;
  float size2 = aTargetMeta.y;
  float coreWeight = aTargetMeta.z;
  float arcU = aTargetMeta.w;

  // =====================================================================
  // PHASE 01-02 (0.0s - 10.2s): Infinite Void -> Complete Disappearance
  // Zero portrait silhouette during dialogue lines 1 & 2.
  // =====================================================================
  vec3 voidDrift = vec3(
    sin(uTime * 0.22 + seed * 41.7 + aVoidPos.y * 0.7),
    cos(uTime * 0.18 + seed * 37.3 + aVoidPos.x * 0.6),
    sin(uTime * 0.16 + seed * 53.1 + aVoidPos.z * 0.5)
  ) * (0.14 + 0.18 * voidDepth) * uMotionScale;

  vec3 voidPos = aVoidPos + voidDrift;
  float voidVis = 1.0 - smoothstep(7.85 + seed * 0.45, 9.05, uTimeline);

  // =====================================================================
  // PHASE 04-05 (14.1s - 20.8s): Edge Entry from All Sides -> Portrait
  // Particles originate just outside top, bottom, left, right & 4 corners.
  // =====================================================================
  float zone = floor(fract(seed * 13.71) * 8.0);
  float along = fract(seed * 37.39) * 2.0 - 1.0;
  float along2 = fract(seed * 91.13);
  float edgeZ = (fract(seed * 71.97) - 0.5) * 2.8;
  float over = 1.05 + fract(seed * 53.17) * 0.45;

  vec3 edgeOrigin;
  if (zone < 1.0) {
    edgeOrigin = vec3(along * 2.65, 1.95 * over, edgeZ);
  } else if (zone < 2.0) {
    edgeOrigin = vec3(along * 2.65, -1.95 * over, edgeZ);
  } else if (zone < 3.0) {
    edgeOrigin = vec3(-2.85 * over, along * 1.85, edgeZ);
  } else if (zone < 4.0) {
    edgeOrigin = vec3(2.85 * over, along * 1.85, edgeZ);
  } else {
    float sx = (zone < 6.0) ? -1.0 : 1.0;
    float sy = (mod(zone, 2.0) < 0.5) ? -1.0 : 1.0;
    edgeOrigin = vec3(sx * (2.65 + abs(along) * 0.95), sy * (1.85 + along2 * 0.75), edgeZ);
  }

  float eStart = mix(14.1, 15.55, hierarchy) + (seed - 0.5) * 0.42;
  float eEnd   = mix(16.9, 20.45, hierarchy) + (seed - 0.5) * 0.35;
  float entryT = smoothstep(eStart, eEnd, uTimeline) * uHasPortrait;
  float entryVis = smoothstep(eStart - 0.05, eStart + 0.25, uTimeline) * uHasPortrait;

  vec3 toPortrait = position - edgeOrigin;
  vec3 curveAxis = normalize(vec3(
    sin(seed * 17.31) * 0.55,
    cos(seed * 11.93) * 0.65 + 0.4,
    sin(seed * 29.17) * 0.55
  ));
  vec3 perpDir = normalize(cross(normalize(toPortrait + vec3(0.0001)), curveAxis) + vec3(0.0001));
  vec3 entryArc = perpDir * length(toPortrait) * (0.14 + 0.16 * seed) * sin(entryT * 3.14159265) * uMotionScale;
  vec3 portraitEntryPos = mix(edgeOrigin, position, entryT) + entryArc;

  // =====================================================================
  // PHASE 07 (29.8s - 33.0s): Chiseled 3D Sculptural Portrait Fracture
  // Particles separate into 28 cohesive Voronoi fragments with subtle tilt.
  // =====================================================================
  float fracStart = 29.8 + shardDelay * 1.1;
  float fracT = smoothstep(fracStart, 32.95, uTimeline);
  float fracAngle = fracT * (0.16 + 0.26 * shardSeed) * (shardSeed > 0.5 ? 1.0 : -1.0) * uMotionScale;
  vec3 rotAxis = normalize(vec3(
    sin(shardSeed * 19.3 + 0.5),
    cos(shardSeed * 27.1 + 0.3),
    sin(shardSeed * 41.7)
  ));
  vec3 localShardOffset = portraitEntryPos - aShardPivot;
  vec3 rotatedOffset = rotateAroundAxis(localShardOffset, rotAxis, fracAngle);
  vec3 sepDir = normalize(aShardPivot - vec3(0.0, 0.04, -0.38) + vec3(0.0, 0.0, 0.0001));
  vec3 sepPush = sepDir * (0.44 + 0.52 * (1.0 - shardDelay)) * fracT;
  vec3 fracturedPos = aShardPivot + rotatedOffset + sepPush;

  // =====================================================================
  // PHASE 08-09 (33.0s - 39.8s): Fragment Unravel -> Flowing Threads -> Mind
  // =====================================================================
  float unravelStart = 32.9 + shardSeed * 0.85;
  float unravelEnd   = 36.2 + seed * 0.65;
  float unravelT = smoothstep(unravelStart, unravelEnd, uTimeline);

  float mindStart = mix(36.3, 35.4, coreWeight);
  float mindEnd   = mix(39.8, 38.6, coreWeight);
  float mindT = smoothstep(mindStart, mindEnd, uTimeline);

  // Flowing 3D neural thread ribbon offset bridging fractured shards into Mind splines
  float threadBell = sin(smoothstep(32.9, 39.8, uTimeline) * 3.14159265);
  float streamId = floor(arcU * 18.0);
  float ribbonAngle = streamId * 0.628 + unravelT * 3.6 + shardSeed * 4.2;
  vec3 threadOffset = vec3(
    sin(ribbonAngle + aTargetPos.y * 1.5) * 0.44,
    cos(ribbonAngle * 0.9 + aTargetPos.x * 1.6) * 0.32 + 0.05,
    sin(streamId * 1.9 + mindT * 4.0) * 0.38
  ) * threadBell * (1.0 - 0.25 * coreWeight);

  vec3 mindFlowPos = mix(fracturedPos, aTargetPos, mindT) + threadOffset;

  // Select Void vs Portrait-through-Mind trajectory cleanly across the 9.1s-14.1s blackout boundary
  float postBlackout = step(14.0, uTimeline);
  vec3 pos = mix(voidPos, mindFlowPos, postBlackout);

  // =====================================================================
  // Ambient Micro-Motion (settled Portrait & Mind Hold)
  // =====================================================================
  float settledPortrait = smoothstep(0.85, 1.0, entryT) * (1.0 - smoothstep(29.8, 31.0, uTimeline));
  float mindState = smoothstep(38.4, 39.8, uTimeline);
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

  float targetSize = mix(size1, size2 * 0.84, mindT);
  float activeSize = mix(voidSize, targetSize, postBlackout);
  float flowShrink = 1.0 - 0.2 * threadBell;
  float basePx = mix(1.42, 2.70, activeSize * 0.62) * uPixelRatio * uPointScale * flowShrink;
  gl_PointSize = clamp(basePx * perspectiveScale, 1.0, 9.0);

  // =====================================================================
  // Luminance & Strict Blackout Visibility
  // =====================================================================
  float voidFadeIn = 0.78 + 0.22 * smoothstep(0.0, 0.45, uTimeline);
  float preBlackoutLum = voidLum * voidVis * voidFadeIn;

  float basePortraitLum = lum1 * entryVis;
  float crackGlow = crackProx * smoothstep(29.8, 30.7, uTimeline) * (1.0 - smoothstep(32.2, 33.8, uTimeline)) * 0.24;
  float signalPulse = mindState * smoothstep(0.72, 1.0, sin(arcU * 12.566 - uTime * 1.35 + seed * 25.13)) * 0.24 * uMotionScale;
  float threadSpark = threadBell * (0.08 + 0.14 * smoothstep(0.7, 1.0, sin(seed * 31.4 + uTime * 1.8))) * uMotionScale;
  float postBlackoutLum = mix(basePortraitLum + crackGlow, lum2 + signalPulse, mindT) + threadSpark;

  float shimmer = 1.0 + 0.03 * sin(uTime * 1.1 + seed * 19.3) * uMotionScale;
  float finalLum = mix(preBlackoutLum, postBlackoutLum * shimmer, postBlackout);

  vIntensity = clamp(finalLum, 0.0, 1.0);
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
  timelineRef,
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
    const pivots = portrait.shardPivots ?? voidFormation.positions;
    const shardMeta = portrait.shardMeta ?? voidFormation.meta;

    geo.setAttribute("position", new BufferAttribute(portrait.positions, 3));
    geo.setAttribute("aMeta", new BufferAttribute(portrait.meta, 4));
    geo.setAttribute("aVoidPos", new BufferAttribute(voidFormation.positions, 3));
    geo.setAttribute("aVoidMeta", new BufferAttribute(voidFormation.meta, 4));
    geo.setAttribute("aShardPivot", new BufferAttribute(pivots, 3));
    geo.setAttribute("aShardMeta", new BufferAttribute(shardMeta, 4));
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
      uTimeline: { value: 0 },
      uHasPortrait: { value: portraitFormation ? 1 : 0 },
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
    mat.uniforms.uTimeline.value = timelineRef.current;
    mat.uniforms.uHasPortrait.value = portraitFormation ? 1 : 0;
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
