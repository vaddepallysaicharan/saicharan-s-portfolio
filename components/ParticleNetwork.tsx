import { randomSource } from "../lib/particles";
import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { ShaderMaterial } from "three";

export function ParticleNetwork({ network, edges, clock }: {
  network: Float32Array; edges: number[]; clock: RefObject<number>;
}) {
  const material = useRef<ShaderMaterial>(null);
  const positions = useMemo(() => network.subarray(0, 660), [network]);
  const indices = useMemo(() => new Uint16Array(edges), [edges]);
  const uniforms = useMemo(() => ({ seconds: { value: 0 } }), []);
  useFrame(() => {
    if (material.current) material.current.uniforms.seconds.value = clock.current;
  });
  return <lineSegments frustumCulled={false}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[positions,3]}/>
      <bufferAttribute attach="index" args={[indices,1]}/>
    </bufferGeometry>
    <shaderMaterial ref={material} uniforms={uniforms} vertexShader="void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}" fragmentShader="uniform float seconds; void main(){gl_FragColor=vec4(0.68,0.8,0.96,0.18*smoothstep(7.8,10.0,seconds));}" transparent depthWrite={false}/>
  </lineSegments>;
}

export function createNetwork(base: Float32Array) {
  const random = randomSource(89);
  const network = base.slice();
  const edges: number[] = [];
  const nodes = Math.min(220, base.length / 3);
  for (let i = 0; i < nodes * 3; i++) network[i] += (random() - 0.5) * 0.48;
  for (let i = 0; i < nodes; i++) {
    for (let j = 0; j < i; j++) {
      const a = i * 3, b = j * 3;
      if (Math.hypot(network[a] - network[b], network[a + 1] - network[b + 1], network[a + 2] - network[b + 2]) < 0.34) edges.push(i, j);
    }
  }
  // Gather part of the cloud along the actual network edges during the morph.
  for (let i = nodes; edges.length && i < network.length / 3; i += 4) {
    const edge = 2 * Math.floor(random() * edges.length / 2);
    const from = edges[edge] * 3, to = edges[edge + 1] * 3;
    const t = random();
    for (let axis = 0; axis < 3; axis++) {
      network[i * 3 + axis] = network[from + axis] * (1 - t) + network[to + axis] * t + (random() - 0.5) * 0.025;
    }
  }
  return { network, edges };
}
