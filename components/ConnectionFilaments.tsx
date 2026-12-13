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
import type { NeuralFilamentData } from "../lib/formationTypes";

export interface ConnectionFilamentsProps {
  filaments: NeuralFilamentData;
  controller: CinematicController;
  reducedMotion: boolean;
}

const VERTEX_SHADER = /* glsl */ `
attribute vec4 aConnFilamentMeta;

uniform float uTime;
uniform float uTimeline;
uniform float uMotionScale;

varying float vAlpha;

void main() {
  float lum = aConnFilamentMeta.x;
  float revealOrder = aConnFilamentMeta.y;
  float flowU = aConnFilamentMeta.z;
  float curveSeed = aConnFilamentMeta.w;

  // Map revealOrder [0..1] cleanly across Scene 4 and yield smoothly into Scene 5 Creation:
  float edgeStart = mix(74.4, 87.8, revealOrder);
  float edgeEnd   = edgeStart + mix(2.2, 2.0, revealOrder);
  float grow = smoothstep(edgeStart, edgeEnd, uTimeline);
  float fadeToCreate = 1.0 - smoothstep(93.8, 100.2, uTimeline);
  float tipMask = smoothstep(flowU - 0.10, flowU + 0.02, grow);

  if (grow * fadeToCreate <= 0.002) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vAlpha = 0.0;
    return;
  }

  float purposeBoost = smoothstep(86.2, 91.5, uTimeline);
  float isConvergence = smoothstep(0.66, 0.90, revealOrder);

  // Subtle organic neural sway so pathways feel alive without mesh wobble
  float sway = sin(uTime * 0.52 + flowU * 6.2831 + curveSeed * 21.0) * 0.004 * sin(flowU * 3.14159) * uMotionScale * grow;
  vec3 pos = position + vec3(0.0, sway, sway * 0.7);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);

  // Directional pulse moving smoothly along splines inward toward focal nexus (flowU -> 1.0)
  float waveSpeed = mix(1.25, 2.15, purposeBoost);
  float pulse = smoothstep(0.68, 1.0, sin(flowU * 8.4 - uTime * waveSpeed + curveSeed * 18.85)) * (0.16 + 0.20 * isConvergence * purposeBoost) * uMotionScale;

  // Fine crisp gossamer silver threads from Phase A onward
  float tierOpacity = mix(0.36, 0.44, revealOrder) * (1.0 + 0.16 * isConvergence * purposeBoost);
  vAlpha = clamp((lum * tierOpacity + pulse) * grow * tipMask * fadeToCreate, 0.0, 0.64);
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
 * Single-draw-call GPU curved trajectory layer for Scene 4 (Connection).
 * Gradually draws delicate silver splines from Phase A realization through Phase C focal convergence.
 */
export function ConnectionFilaments({
  filaments,
  controller,
  reducedMotion,
}: ConnectionFilamentsProps) {
  const { gl } = useThree();
  const materialRef = useRef<ShaderMaterial>(null);

  const supportsMaxBlend = useMemo(() => {
    return gl.capabilities.isWebGL2 || Boolean(gl.extensions.get("EXT_blend_minmax"));
  }, [gl]);

  const geometry = useMemo(() => {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(filaments.positions, 3));
    geo.setAttribute("aConnFilamentMeta", new BufferAttribute(filaments.meta, 4));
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
