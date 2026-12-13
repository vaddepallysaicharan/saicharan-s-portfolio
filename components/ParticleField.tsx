"use client";

import { Component, useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrthographicCamera } from "@react-three/drei";
import { AdditiveBlending, Group, ShaderMaterial } from "three";
import { createFormation } from "../lib/particles";
import { createNetwork, ParticleNetwork } from "./ParticleNetwork";
import { ParticlePortrait } from "./ParticlePortrait";

type Props = { clock: RefObject<number>; playing: boolean; portraitSrc?: string; onReady: (ready: boolean) => void };
const vertex = `
attribute vec3 identity;
attribute float portraitTone;
attribute vec3 destination;
uniform float seconds;
uniform float density;
uniform float portraitScale;
varying float shine;
void main() {
  float id = fract(sin(dot(position.xy,vec2(12.9898,78.233))) * 43758.5453);
  float gather = smoothstep(1.85,3.05,seconds);
  float release = smoothstep(5.8,9.8,seconds);
  float portrait = step(0.0,portraitTone) * gather * (1.0 - release);
  vec3 p = mix(position * (1.0 + 0.23 * id), identity, gather);
  p = mix(p,destination,release);
  p.y += sin(seconds * 0.38 + p.x * 3.0) * mix(0.018,0.004,portrait);
  shine = mix(0.22 + 0.6 * smoothstep(-0.65,0.72,p.z) + 0.16 * id, portraitTone * portraitScale, portrait) * smoothstep(id * 1.7,id * 1.7 + 0.6,seconds);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);
  gl_PointSize = density * mix(0.75 + id * 0.9, (1.15 + 0.7 * portraitTone) * portraitScale, portrait);
}`;
const fragment = `
varying float shine;
void main() {
  float spot = 1.0 - smoothstep(0.18,0.5,length(gl_PointCoord - 0.5));
  gl_FragColor = vec4(0.85,0.91,1.0,shine * spot);
}`;

function Simulation({ clock, portraitSrc, onReady }: Props) {
  const { size, gl } = useThree();
  const compact = size.width < 500;
  const base = useMemo(() => createFormation(compact ? 18000 : 41000), [compact]);
  const { network, edges } = useMemo(() => createNetwork(base), [base]);
  const group = useRef<Group>(null);
  const dots = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(() => ({
    seconds: { value: 0 },
    density: { value: gl.getPixelRatio() },
    portraitScale: { value: compact ? 0.8 : 1 },
  }), [gl, compact]);
  useEffect(() => {
    const lost = () => onReady(false);
    const restored = () => onReady(true);
    gl.domElement.addEventListener("webglcontextlost", lost);
    gl.domElement.addEventListener("webglcontextrestored", restored);
    onReady(true);
    return () => {
      gl.domElement.removeEventListener("webglcontextlost", lost);
      gl.domElement.removeEventListener("webglcontextrestored", restored);
    };
  }, [gl, onReady]);
  useFrame(() => {
    if (dots.current) dots.current.uniforms.seconds.value = clock.current;
    if (group.current) group.current.rotation.y = Math.sin(clock.current * 0.34) * 0.055;
  });
  return <>
    <OrthographicCamera makeDefault position={[0,0,5]} zoom={size.height / 3.18} near={0.1} far={10}/>
    <group ref={group}>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[base,3]}/>
          <ParticlePortrait base={base} src={portraitSrc}/>
          <bufferAttribute attach="attributes-destination" args={[network,3]}/>
        </bufferGeometry>
        <shaderMaterial ref={dots} vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} transparent depthWrite={false} blending={AdditiveBlending}/>
      </points>
      <ParticleNetwork network={network} edges={edges} clock={clock}/>
    </group>
  </>;
}

class WebGLBoundary extends Component<{children: ReactNode; onFailure: () => void}, {failed: boolean}> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function ParticleField(props: Props) {
  return <WebGLBoundary onFailure={() => props.onReady(false)}>
    <Canvas frameloop={props.playing ? "always" : "demand"} dpr={[1,1.65]} gl={{ alpha: true, antialias: false, powerPreference: "low-power" }} fallback={<span/>}>
      <Simulation {...props}/>
    </Canvas>
  </WebGLBoundary>;
}
