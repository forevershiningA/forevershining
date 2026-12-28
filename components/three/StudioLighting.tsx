import { Environment } from '@react-three/drei';
import { memo } from 'react';
import { BackSide } from 'three';

// Bake the light gradients into a small HDR cube once. The normal Three.js
// material pipeline then filters it by roughness as the viewer orbits.
const studioFragment = `
  varying vec3 direction;

  float panel(vec2 offset) {
    vec2 d = offset * offset;
    return exp(-dot(d, d));
  }

  void main() {
    vec3 n = normalize(direction);
    vec3 light = mix(vec3(0.10, 0.085, 0.075), vec3(0.26, 0.28, 0.32),
                     smoothstep(-0.65, 0.9, n.y));

    // Feather the key across the upper left of a front-facing polished slab.
    float front = smoothstep(0.0, 0.6, n.z);
    float key = panel(vec2((n.x + 0.43 - 0.26*n.y) / 0.38, (n.y - 0.25) / 0.64));
    light += front * key * vec3(1.02, 1.07, 1.14);
    // Narrow cool strip on the opposite side and a broad ceiling diffuser.
    light += front * panel(vec2((n.x - 0.74) / 0.11, n.y / 0.72)) * vec3(2.4, 2.6, 3.0);
    light += smoothstep(0.70, 1.0, n.y) * vec3(0.85, 0.92, 1.0);
    light += smoothstep(0.45, 0.96, -n.z) * vec3(0.7, 0.66, 0.6);
    gl_FragColor = vec4(light, 1.0);
  }
`;

export default memo(function StudioLighting({
  architectural = false,
}: {
  architectural?: boolean;
}) {
  return (
    <>
      <hemisphereLight args={['#fff8ed', '#dfc7af', 0.65]} />
      <directionalLight position={[-4, 6, 5]} color="#fff4e5" intensity={1.1} />
      {/* A diffuse rear fill keeps polished ledgers legible while orbiting. */}
      {architectural ? (
        <hemisphereLight
          position={[4, 3, -4]}
          args={['#e2ecff', '#252832', 1.15]}
        />
      ) : (
        <directionalLight
          position={[4, 3, -4]}
          color="#e2ecff"
          intensity={1.6}
        />
      )}
      <Environment frames={1} resolution={128} environmentIntensity={0.55}>
        <mesh>
          <sphereGeometry args={[10, 24, 16]} />
          <shaderMaterial
            side={BackSide}
            toneMapped={false}
            vertexShader={`
              varying vec3 direction;
              void main() {
                direction = position;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `}
            fragmentShader={studioFragment}
          />
        </mesh>
      </Environment>
    </>
  );
});
