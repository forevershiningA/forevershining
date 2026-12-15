import * as THREE from 'three';

// Do not darken a correctly decoded sRGB granite swatch. The texture itself
// carries the stone's colour; a neutral multiplier keeps its rendered value
// aligned with the material selector preview.
export const POLISHED_GRANITE_TINT = 0xffffff;

// Limit both the specular lobe and the clear coat. Dark granite should
// retain its grain when a studio light is reflected towards the camera.
export const POLISHED_GRANITE_FINISH = {
  roughness: 0.32,
  specularIntensity: 0.28,
  envMapIntensity: 0.55,
  clearcoat: 0.16,
  clearcoatRoughness: 0.26,
} as const;

// One physical swatch size for every polished granite component. Keeping this
// shared prevents a ledger, kerb or base from reading as a different stone.
export const GRANITE_TILE_SIZE_M = 0.35;

type GraniteTextureOptions = {
  repeatX: number;
  repeatY: number;
  anisotropy?: number;
};

type PolishedGraniteMaterialOptions = {
  texture: THREE.Texture;
  color?: THREE.ColorRepresentation;
  metalness?: number;
  normalMap?: THREE.Texture | null;
  normalScale?: THREE.Vector2;
  bumpMap?: THREE.Texture | null;
  bumpScale?: number;
  roughnessMap?: THREE.Texture | null;
};

export function configureGraniteTexture(
  texture: THREE.Texture,
  { repeatX, repeatY, anisotropy = 16 }: GraniteTextureOptions,
) {
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
}

export function createPolishedGraniteMaterial({
  texture,
  color = POLISHED_GRANITE_TINT,
  metalness = 0,
  normalMap,
  normalScale,
  bumpMap,
  bumpScale,
  roughnessMap,
}: PolishedGraniteMaterialOptions) {
  const optionalNormalProps =
    normalMap && normalScale
      ? { normalMap, normalScale }
      : normalMap
        ? { normalMap }
        : {};

  return new THREE.MeshPhysicalMaterial({
    map: texture,
    color,
    ...POLISHED_GRANITE_FINISH,
    metalness,
    bumpMap: bumpMap ?? null,
    bumpScale: bumpScale ?? 1,
    roughnessMap: roughnessMap ?? null,
    ...optionalNormalProps,
  });
}
