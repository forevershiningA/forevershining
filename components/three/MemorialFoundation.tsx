import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export function lcg(seed: number) {
  let s = seed;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function MemorialFoundation({
  width,
  depth,
  centerZ,
}: {
  width: number;
  depth: number;
  centerZ: number;
}) {
  const geometry = useMemo(
    () => new RoundedBoxGeometry(width, 0.1, depth, 4, 0.008),
    [width, depth],
  );
  const concreteTexture = useMemo(() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) return null;

    const pixels = context.createImageData(size, size);
    const random = lcg(0x4c7a31);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const grain = 108 + Math.floor(random() * 24);
      const aggregate = random() > 0.972 ? (random() > 0.5 ? 38 : -32) : 0;
      pixels.data[i] = grain + aggregate + 4;
      pixels.data[i + 1] = grain + aggregate + 3;
      pixels.data[i + 2] = grain + aggregate;
      pixels.data[i + 3] = 255;
    }
    context.putImageData(pixels, 0, 0);
    // Larger aggregate marks remain visible at the camera distance where
    // single-pixel noise would collapse into a flat grey band.
    for (let i = 0; i < 340; i += 1) {
      const shade =
        random() > 0.5 ? 'rgba(62, 63, 59, 0.42)' : 'rgba(174, 173, 166, 0.3)';
      context.fillStyle = shade;
      const sizePx = 1 + Math.floor(random() * 4);
      context.fillRect(
        Math.floor(random() * size),
        Math.floor(random() * size),
        sizePx,
        sizePx,
      );
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(Math.max(1, width / 0.5), Math.max(1, depth / 0.5));
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
  }, [width, depth]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => concreteTexture?.dispose(), [concreteTexture]);

  return (
    <mesh
      geometry={geometry}
      // The 100 mm slab top sits 5 mm above grass: thick enough to read as a
      // proper pad while avoiding z-fighting with the ground plane.
      position={[0, -0.045, centerZ]}
      castShadow
      receiveShadow
      name="concrete-foundation"
    >
      <meshStandardMaterial
        map={concreteTexture ?? undefined}
        roughnessMap={concreteTexture ?? undefined}
        color="#96968e"
        roughness={0.9}
        metalness={0}
        envMapIntensity={0.15}
      />
    </mesh>
  );
}

export function FoundationContactShadow({
  width,
  depth,
  centerZ,
  padding = 0.26,
  opacity = 0.58,
}: {
  width: number;
  depth: number;
  centerZ: number;
  padding?: number;
  opacity?: number;
}) {
  const texture = useMemo(() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) return null;

    context.clearRect(0, 0, size, size);
    context.filter = 'blur(18px)';
    context.fillStyle = 'rgba(0, 0, 0, 0.78)';
    context.fillRect(34, 34, size - 68, size - 68);
    context.filter = 'none';

    const next = new THREE.CanvasTexture(canvas);
    next.colorSpace = THREE.NoColorSpace;
    next.needsUpdate = true;
    return next;
  }, []);

  useEffect(() => () => texture?.dispose(), [texture]);

  return (
    <mesh
      position={[0, -0.0085, centerZ]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={1}
      name="foundation-contact-shadow"
    >
      <planeGeometry args={[width + padding, depth + padding]} />
      <meshBasicMaterial
        map={texture ?? undefined}
        color="#071006"
        transparent
        opacity={opacity}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}
