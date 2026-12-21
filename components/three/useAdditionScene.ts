'use client';
import * as React from 'react';
import * as THREE from 'three';
import { useTexture, useGLTF } from '@react-three/drei';
// A small group of legacy Biondan exports uses the original Blender-style
// `diffuseMap` filename. Resolve the known asset name before useTexture so a
// missing colorMap request cannot reject Suspense and trip the scene boundary.
const DIFFUSE_MAP_ADDITION_DIRS = new Set([
  '1539',
  '1774',
  '2413',
  '2438',
  '4814',
  '4816',
  '4841',
  '4866',
]);

export function useAdditionScene(
  id: string,
  addition: { id: string; file: string },
  additionKind: string,
) {
  // K2254 was supplied only as a legacy 3DS/MAX asset, so there is no GLB at
  // its catalog path. Use the matching Tedesche GLB until its own model is
  // exported, while retaining K2254's XML dimensions and price elsewhere.
  const modelFile = addition.id === 'K2254' ? '2213/2213.glb' : addition.file;

  // Load GLB and its matching texture path.
  const glbPath = `/additions/${modelFile}`;
  const dirNum = modelFile.split('/')[0];
  const textureFile = DIFFUSE_MAP_ADDITION_DIRS.has(dirNum)
    ? 'diffuseMap.webp'
    : 'colorMap.webp';

  // Load GLB and texture - these must be called unconditionally
  const gltf = useGLTF(glbPath);
  const colorMap = useTexture(`/additions/${dirNum}/${textureFile}`);

  // Create scene
  const scene = React.useMemo(() => {
    if (!gltf?.scene) return null;
    const cloned = gltf.scene.clone(true);

    // First, reset all child scales and calculate original bounding box
    cloned.traverse((child: THREE.Object3D) => {
      child.frustumCulled = false;
      if (child instanceof THREE.Mesh) {
        // Reset scale to identity to get true model dimensions
        child.scale.set(1, 1, 1);
        child.visible = true;
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    // Get bounds at identity scale
    const tempBox = new THREE.Box3().setFromObject(cloned);
    const tempSize = new THREE.Vector3();
    tempBox.getSize(tempSize);

    // Center the model at origin by moving each mesh individually.
    // This preserves the relative positions of disconnected parts.
    const tempCenter = new THREE.Vector3();
    tempBox.getCenter(tempCenter);
    const translateY =
      additionKind === 'application' ? tempCenter.y : tempBox.min.y;
    const translation = new THREE.Vector3(
      tempCenter.x,
      translateY,
      tempCenter.z,
    );

    cloned.traverse((child: THREE.Object3D) => {
      if (child instanceof THREE.Mesh) {
        child.position.sub(translation);
      }
    });

    // Now rotate 180 degrees around Z to flip it right-side up
    cloned.rotation.z = Math.PI;

    return cloned;
  }, [gltf?.scene, id, additionKind]);

  React.useEffect(() => {
    if (!scene) return;

    const materials: THREE.Material[] = [];

    scene.traverse((child: THREE.Object3D) => {
      if (child instanceof THREE.Mesh) {
        // Make sure mesh is visible
        child.visible = true;
        child.castShadow = true;
        child.receiveShadow = true;

        // Replace with a simple bright material
        const material = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: colorMap || undefined,
          metalness: 0.3,
          roughness: 0.7,
          side: THREE.DoubleSide,
        });

        child.material = material;
        materials.push(material);

        // Texture orientation
        if (colorMap) {
          colorMap.flipY = false;
          colorMap.needsUpdate = true;
        }
      }
    });

    // Cleanup: dispose materials when component unmounts or scene changes
    return () => {
      materials.forEach((mat) => mat.dispose());
    };
  }, [scene, colorMap, id]);

  return scene;
}
