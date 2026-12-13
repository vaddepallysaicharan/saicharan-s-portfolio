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
import type { CinematicController } from "../lib/cinematicController";
import { TIMELINE_MARKERS } from "../lib/cinematicTimeline";
import type { NeuralFilamentData } from "../lib/formationTypes";

export interface NeuralFilamentsProps {
  filaments: NeuralFilamentData;
  controller: CinematicController;
  reducedMotion: boolean;
}

const f = (n: number) => n.toFixed(3);

const VERTEX_SHADER = /* glsl */ `
attribute vec4 aFilamentMeta;

uniform float uTime;
uniform float uTimeline;
uniform float uMotionScale;

varying float vAlpha;

void main() {
  float lum = aFilamentMeta.x;
  float coreWeight = aFilamentMeta.y;
  float arcU = aFilamentMeta.z;
  float curveSeed = aFilamentMeta.w;

  // Flowing threads weave in during fragment unravel and resolve through Mind formation.
  float startT = mix(${f(TIMELINE_MARKERS.fragmentUnravelStart + 1.2)}, ${f(TIMELINE_MARKERS.fragmentUnravelStart + 0.3)}, coreWeight);
  float endT   = mix(${f(TIMELINE_MARKERS.mindHoldStart - 0.1)}, ${f(TIMELINE_MARKERS.mindFormStart + 1.4)}, coreWeight);
  float reveal = smoothstep(startT, endT, uTimeline);

  // Outer threads release first into Exploration space while central nexus threads follow cleanly.
  float releaseStart = mix(${f(TIMELINE_MARKERS.neuralExpansionStart + 1.2)}, ${f(TIMELINE_MARKERS.neuralExpansionStart)}, 1.0 - coreWeight) + curveSeed * 0.45;
  float expandT = smoothstep(releaseStart, releaseStart + 4.2, uTimeline);
  float expandFade = 1.0 - smoothstep(${f(TIMELINE_MARKERS.neuralExpansionStart + 1.2)} + coreWeight * 1.2, ${f(TIMELINE_MARKERS.infiniteExplorationStart + 3.2)} + coreWeight * 1.1, uTimeline);

  vec3 radial = normalize(position + vec3(0.001, -0.04, 0.001));
  vec3 swirl = vec3(
    sin(curveSeed * 12.566 + arcU * 4.2 + uTime * 0.25 * uMotionScale),
    cos(curveSeed * 9.42 + arcU * 3.1),
    sin(curveSeed * 18.84 - arcU * 3.8)
  ) * (0.45 + 0.55 * (1.0 - coreWeight));

  vec3 pos = position * mix(1.10 - 0.04 * coreWeight, 1.0, reveal);
  pos += (radial * (1.45 + 1.15 * (1.0 - coreWeight)) + swirl) * expandT;

  float breath = sin(uTime * 0.65 + arcU * 6.2831 + curveSeed * 18.0) * 0.0024 * uMotionScale * reveal * expandFade;
  pos.y += breath;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);

  float threadMod = 0.62 + 0.38 * sin(arcU * 88.0 + curveSeed * 40.0);
  float signalWave = smoothstep(0.72, 1.0, sin(arcU * 12.566 - uTime * 1.35 + curveSeed * 31.4)) * 0.18 * uMotionScale;
  float baseAlpha = lum * (0.23 + 0.17 * coreWeight);

  vAlpha = clamp((baseAlpha * threadMod + signalWave) * reveal * expandFade, 0.0, 0.52);
}
`;

const FRAGMENT_SHADER_MAX = /* glsl */ `
varying float vAlpha;

void main() {
  if (vAlpha <= 0.004) discard;
  gl_FragColor = vec4(vAlpha, vAlpha, vAlpha, 1.0);
}
`;

const FRAGMENT_SHADER_NORMAL = /* glsl */ `
varying float vAlpha;

void main() {
  if (vAlpha <= 0.004) discard;
  gl_FragColor = vec4(1.0, 1.0, 1.0, vAlpha);
}
`;

/**
 * Single-draw-call GPU neural line-trajectory layer revealed during FRAGMENT_UNRAVEL -> MIND_FORMATION.
 */
export function NeuralFilaments({
  filaments,
  controller,
  reducedMotion,
}: NeuralFilamentsProps) {
  const { gl } = useThree();
  const materialRef = useRef<ShaderMaterial>(null);

  const supportsMaxBlend = useMemo(() => {
    return gl.capabilities.isWebGL2 || Boolean(gl.extensions.get("EXT_blend_minmax"));
  }, [gl]);

  const geometry = useMemo(() => {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(filaments.positions, 3));
    geo.setAttribute("aFilamentMeta", new BufferAttribute(filaments.meta, 4));
    geo.computeBoundingSphere();
    return geo;
  }, [filaments]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uTimeline: { value: 0 },
      uMotionScale: { value: reducedMotion ? 0 : 1 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useFrame(() => {
    const mat = materialRef.current;
    if (!mat) return;
    mat.uniforms.uTime.value = controller.getAnimTimeSec();
    mat.uniforms.uTimeline.value = controller.getTimelineSec();
    mat.uniforms.uMotionScale.value = reducedMotion ? 0 : 1;
  });

  return (
    <lineSegments geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={supportsMaxBlend ? FRAGMENT_SHADER_MAX : FRAGMENT_SHADER_NORMAL}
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
    </lineSegments>
  );
}
