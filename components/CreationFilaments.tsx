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

export interface CreationFilamentsProps {
  filaments: NeuralFilamentData;
  controller: CinematicController;
  reducedMotion: boolean;
}

const f = (n: number) => n.toFixed(3);

const VERTEX_SHADER = /* glsl */ `
attribute vec4 aCreateFilamentMeta;

uniform float uTime;
uniform float uTimeline;
uniform float uMotionScale;

varying float vAlpha;

void main() {
  float lum = aCreateFilamentMeta.x;
  float buildOrder = aCreateFilamentMeta.y;
  float moduleRole = aCreateFilamentMeta.z;
  float curveSeed = aCreateFilamentMeta.w;

  // Scene 5 Creation -> Scene 6 Spark graceful dissolve
  float startT = mix(${f(TIMELINE_MARKERS.creationExperimentsStart + 0.3)}, ${f(TIMELINE_MARKERS.creationLearnIterateStart + 0.6)}, buildOrder);
  float sparkFade = 1.0 - smoothstep(${f(TIMELINE_MARKERS.sparkLearningStart + 1.5)}, ${f(TIMELINE_MARKERS.sparkCuriosityStart + 1.8)}, uTimeline);
  float reveal = smoothstep(startT, startT + 2.3, uTimeline) * sparkFade;

  if (reveal <= 0.002) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vAlpha = 0.0;
    return;
  }

  float isFailWing = step(0.78, moduleRole) * (1.0 - step(0.92, moduleRole));
  float failBell = sin(smoothstep(${f(TIMELINE_MARKERS.creationLearnIterateStart + 0.8)}, ${f(TIMELINE_MARKERS.creationLearnIterateStart + 2.8)}, uTimeline) * 3.14159265) * isFailWing;
  float improveGlow = smoothstep(${f(TIMELINE_MARKERS.creationLearnIterateStart + 2.2)}, ${f(TIMELINE_MARKERS.sparkLearningStart - 1.5)}, uTimeline);

  vec3 failDrift = vec3(
    sin(curveSeed * 19.7 + 0.4),
    cos(curveSeed * 13.3 + 0.9) * 0.7 + 0.3,
    sin(curveSeed * 27.1)
  ) * 0.16 * failBell;

  vec3 pos = position + failDrift;
  float breath = sin(uTime * 0.42 + position.y * 2.2 + curveSeed * 15.0) * 0.0024 * uMotionScale * reveal;
  pos.y += breath;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);

  // Restrain wireframe visibility so particles remain the primary volumetric sculptural mass
  float archPulse = smoothstep(0.72, 1.0, sin(pos.y * 5.2 - uTime * 1.45 + curveSeed * 12.56)) * (0.08 + 0.09 * improveGlow) * uMotionScale;
  float dimFail = 1.0 - 0.45 * failBell;
  vAlpha = clamp((lum * 0.22 * dimFail + archPulse) * reveal, 0.0, 0.34);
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
 * Single-draw-call GPU architectural spline filament layer for Scene 5 (Creation).
 */
export function CreationFilaments({
  filaments,
  controller,
  reducedMotion,
}: CreationFilamentsProps) {
  const { gl } = useThree();
  const materialRef = useRef<ShaderMaterial>(null);

  const supportsMaxBlend = useMemo(() => {
    return gl.capabilities.isWebGL2 || Boolean(gl.extensions.get("EXT_blend_minmax"));
  }, [gl]);

  const geometry = useMemo(() => {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(filaments.positions, 3));
    geo.setAttribute("aCreateFilamentMeta", new BufferAttribute(filaments.meta, 4));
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
