'use client';
import * as THREE from 'three';
import React, {
  useRef,
  forwardRef,
  useImperativeHandle,
  useEffect,
  useLayoutEffect,
  useMemo,
  Suspense,
} from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { useStudioGranite } from '../useStudioGranite';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { useHeadstoneStore, Line } from '#/lib/headstone-store';
import HeadstoneInscription from './HeadstoneInscription';
import MotifModel from '../MotifModel';
import ImageModel from '../ImageModel';
import AdditionModel from '../AdditionModel';
import type { HeadstoneAPI } from './SvgHeadstone';
import { data } from '#/app/_internal/_data';
import { getThreeTextFontUrl } from '#/lib/font-utils';
import { useMobileNavStore } from '#/lib/mobile-nav-store';

const FONT_MAP: Record<string, string> = data.fonts.reduce(
  (map, font) => {
    map[font.name] = getThreeTextFontUrl(font);
    return map;
  },
  {} as Record<string, string>,
);
import {
  TEX_BASE,
  DEFAULT_TEX,
  BASE_WIDTH_MULTIPLIER,
  BASE_DEPTH_MULTIPLIER,
  BASE_MIN_DEPTH,
  EPSILON,
} from '#/lib/headstone-constants';
import {
  createPolishedGraniteMaterial,
  GRANITE_TILE_SIZE_M,
  POLISHED_GRANITE_TINT,
} from '#/lib/granite-material';

type HeadstoneBaseAutoProps = {
  headstoneObject: React.RefObject<THREE.Object3D>;
  wrapper: React.RefObject<THREE.Object3D>;
  onClick?: (e: any) => void;
  height?: number;
  name?: string;
};

function PreloadTexture({
  url,
  onReady,
}: {
  url: string;
  onReady?: () => void;
}) {
  useTexture.preload(url);
  useTexture(url);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => onReady?.());
    return () => cancelAnimationFrame(id);
  }, [onReady]);
  return null;
}

/**
 * Helper to fix Multi-Material support on RoundedBoxGeometry
 * Assigns material groups based on the dominant normal direction of each face
 */
function fixRoundedBoxUVs(geometry: THREE.BufferGeometry) {
  if (!geometry.attributes.position || !geometry.index) return;

  geometry.clearGroups();

  const normal = geometry.attributes.normal;
  const index = geometry.index;

  // 0: Right (+x), 1: Left (-x), 2: Top (+y), 3: Bottom (-y), 4: Front (+z), 5: Back (-z)
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    const nx = normal.getX(a);
    const ny = normal.getY(a);
    const nz = normal.getZ(a);

    let matIdx = 0;

    if (Math.abs(nx) > Math.abs(ny) && Math.abs(nx) > Math.abs(nz)) {
      matIdx = nx > 0 ? 0 : 1; // Right : Left
    } else if (Math.abs(ny) > Math.abs(nx) && Math.abs(ny) > Math.abs(nz)) {
      matIdx = ny > 0 ? 2 : 3; // Top : Bottom
    } else {
      matIdx = nz > 0 ? 4 : 5; // Front : Back
    }

    geometry.addGroup(i, 3, matIdx);
  }
}

function BaseMesh({
  baseRef,
  baseTexture,
  onClick,
  name,
  dimensions,
  finish,
  isStainlessSteel,
  stainlessFinish,
}: {
  baseRef: React.RefObject<THREE.Mesh | null>;
  baseTexture: THREE.Texture;
  onClick?: (e: any) => void;
  name?: string;
  dimensions: { width: number; height: number; depth: number };
  finish: 'default' | 'rock-pitch';
  isStainlessSteel: boolean;
  stainlessFinish: 'brushed' | 'polished';
}) {
  // 1. Generate the Source Canvas (The "Great" Texture)
  const rockNormalCanvas = useMemo(() => {
    if (finish !== 'rock-pitch') return null;

    const size = 1024; // Increased from 512 for better detail
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const imageData = ctx.getImageData(0, 0, size, size);
    const data = imageData.data;

    // Pseudo-random deterministic noise
    const fract = (x: number) => x - Math.floor(x);
    const random2 = (x: number, y: number) => {
      return {
        x: fract(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453),
        y: fract(Math.sin(x * 26.345 + y * 42.123) * 31421.3551),
      };
    };

    // Voronoi-based faceted height map - matching slant headstone quality
    const getHeight = (u: number, v: number) => {
      const scale = 24.0; // Increased from 12.0 for smaller, sharper chips
      const su = u * scale;
      const sv = v * scale;

      let minDist = 999;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const cellX = Math.floor(su) + dx;
          const cellY = Math.floor(sv) + dy;
          const rand = random2(cellX, cellY);
          const pointX = cellX + rand.x;
          const pointY = cellY + rand.y;
          const dist = Math.sqrt((su - pointX) ** 2 + (sv - pointY) ** 2);
          if (dist < minDist) minDist = dist;
        }
      }
      return Math.pow(1.0 - Math.min(minDist, 1.0), 0.5);
    };

    // Generate height map first
    const heights: number[][] = [];
    for (let y = 0; y < size; y++) {
      heights[y] = [];
      for (let x = 0; x < size; x++) {
        heights[y][x] = getHeight(x / size, y / size);
      }
    }

    // FIX from advice22: Invert strength to make chips convex (bumps) not concave (holes)
    const strength = -25.0; // Negative makes chips pop out instead of looking like craters

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const xRight = (x + 1) % size;
        const yDown = (y + 1) % size;
        const h0 = heights[y][x];
        const hRight = heights[y][xRight];
        const hDown = heights[yDown][x];
        const dX = (h0 - hRight) * strength;
        const dY = (h0 - hDown) * strength;
        const norm = Math.sqrt(dX * dX + dY * dY + 1);
        const nx = dX / norm;
        const ny = dY / norm;
        const nz = 1 / norm;
        const idx = (y * size + x) * 4;
        data[idx] = ((nx * 0.5 + 0.5) * 255) | 0;
        data[idx + 1] = ((ny * 0.5 + 0.5) * 255) | 0;
        data[idx + 2] = ((nz * 0.5 + 0.5) * 255) | 0;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas;
  }, [finish]);

  // The upright renders a private clone of its loaded swatch. Do the same for
  // the base: mutating the shared `useTexture` cache lets another consumer's
  // repeat/colour-space settings leak into the base material.
  const materialTexture = useMemo(() => {
    const texture = baseTexture.clone();
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 16;
    texture.needsUpdate = true;
    return texture;
  }, [baseTexture]);

  // BoxGeometry uses different physical dimensions for its cap and side UVs.
  // Keep their repeat transforms independent so narrow sides do not inherit
  // the base width's repeat count.
  const sideMaterialTexture = useMemo(
    () => materialTexture.clone(),
    [materialTexture],
  );
  const topMaterialTexture = useMemo(
    () => materialTexture.clone(),
    [materialTexture],
  );
  const faceDetailTexture = useMemo(() => {
    const texture = materialTexture.clone();
    texture.colorSpace = THREE.NoColorSpace;
    return texture;
  }, [materialTexture]);
  const sideDetailTexture = useMemo(() => {
    const texture = sideMaterialTexture.clone();
    texture.colorSpace = THREE.NoColorSpace;
    return texture;
  }, [sideMaterialTexture]);
  const topDetailTexture = useMemo(() => {
    const texture = topMaterialTexture.clone();
    texture.colorSpace = THREE.NoColorSpace;
    return texture;
  }, [topMaterialTexture]);

  useEffect(() => {
    return () => {
      materialTexture.dispose();
      sideMaterialTexture.dispose();
      topMaterialTexture.dispose();
      faceDetailTexture.dispose();
      sideDetailTexture.dispose();
      topDetailTexture.dispose();
    };
  }, [
    materialTexture,
    sideMaterialTexture,
    topMaterialTexture,
    faceDetailTexture,
    sideDetailTexture,
    topDetailTexture,
  ]);

  // Repeat changes update UV matrices without re-uploading the texture.
  // 2. Manage the base texture's independent repeat settings.
  useLayoutEffect(() => {
    if (materialTexture) {
      materialTexture.repeat.set(
        Math.max(1, dimensions.width / GRANITE_TILE_SIZE_M),
        Math.max(1, dimensions.height / GRANITE_TILE_SIZE_M),
      );
      sideMaterialTexture.repeat.set(
        Math.max(1, dimensions.depth / GRANITE_TILE_SIZE_M),
        Math.max(1, dimensions.height / GRANITE_TILE_SIZE_M),
      );
      topMaterialTexture.repeat.set(
        Math.max(1, dimensions.width / GRANITE_TILE_SIZE_M),
        Math.max(1, dimensions.depth / GRANITE_TILE_SIZE_M),
      );
      faceDetailTexture.repeat.copy(materialTexture.repeat);
      sideDetailTexture.repeat.copy(sideMaterialTexture.repeat);
      topDetailTexture.repeat.copy(topMaterialTexture.repeat);
    }
  }, [
    materialTexture,
    sideMaterialTexture,
    topMaterialTexture,
    faceDetailTexture,
    sideDetailTexture,
    topDetailTexture,
    dimensions.width,
    dimensions.height,
    dimensions.depth,
  ]);

  // 3. Create Materials
  const materials = useMemo(() => {
    if (isStainlessSteel) {
      const isPolished = stainlessFinish === 'polished';
      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(isPolished ? 0xffffff : 0xf1f1ec),
        map: materialTexture,
        roughness: isPolished ? 0.14 : 0.38,
        metalness: isPolished ? 0.82 : 0.68,
        clearcoat: isPolished ? 1.0 : 0.55,
        clearcoatRoughness: isPolished ? 0.05 : 0.28,
        envMapIntensity: isPolished ? 3.0 : 2.4,
      });
    }

    const polishedMaterial = createPolishedGraniteMaterial({
      texture: materialTexture,
      // Match the headstone's calibrated granite colour multiplier so the
      // same swatch has the same baseline brightness on both parts.
      color: POLISHED_GRANITE_TINT,
      envMapIntensity: 1.1,
      roughness: 0.18,
      clearcoatRoughness: 0.08,
      bumpMap: faceDetailTexture,
      // Match the upright face so the same granite grain produces the same
      // surface response on the base's front and back faces.
      bumpScale: 0.16,
      roughnessMap: faceDetailTexture,
    });

    if (finish === 'rock-pitch' && rockNormalCanvas) {
      const texShort = new THREE.CanvasTexture(rockNormalCanvas);
      const texLong = new THREE.CanvasTexture(rockNormalCanvas);

      [texShort, texLong].forEach((tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.colorSpace = THREE.NoColorSpace;
        tex.needsUpdate = true;
      });

      // Keep the rock-pitch faces on the same granite colour scale as the
      // polished headstone. The normal map supplies the rough-cut detail;
      // tinting it #444444 made the identical swatch appear almost black.
      const rockColor = 0xa6a6a6;

      const matShort = createPolishedGraniteMaterial({
        texture: materialTexture,
        color: rockColor,
        normalMap: texShort,
        normalScale: new THREE.Vector2(2.0, 2.0),
        envMapIntensity: 1.1,
        roughness: 0.18,
        clearcoatRoughness: 0.08,
      });

      const matLong = createPolishedGraniteMaterial({
        texture: materialTexture,
        color: rockColor,
        normalMap: texLong,
        normalScale: new THREE.Vector2(2.0, 2.0),
        envMapIntensity: 1.1,
        roughness: 0.18,
        clearcoatRoughness: 0.08,
      });

      return [
        matShort,
        matShort,
        polishedMaterial,
        polishedMaterial,
        matLong,
        matLong,
      ];
    }

    // Match the upright's restrained emissive fill on the base's vertical
    // faces. A stronger fill makes identical granite swatches read noticeably
    // brighter on the base than on the headstone.
    const verticalPolishedMaterial = polishedMaterial.clone();
    verticalPolishedMaterial.map = sideMaterialTexture;
    verticalPolishedMaterial.bumpMap = sideDetailTexture;
    verticalPolishedMaterial.roughnessMap = sideDetailTexture;
    verticalPolishedMaterial.bumpScale = 0.005;
    verticalPolishedMaterial.roughness = 0.18;
    verticalPolishedMaterial.envMapIntensity = 1.1;
    verticalPolishedMaterial.emissive.set(0xffffff);
    verticalPolishedMaterial.emissiveMap = sideMaterialTexture;
    verticalPolishedMaterial.emissiveIntensity = 0.055;

    const topPolishedMaterial = polishedMaterial.clone();
    topPolishedMaterial.map = topMaterialTexture;
    topPolishedMaterial.bumpMap = topDetailTexture;
    topPolishedMaterial.roughnessMap = topDetailTexture;
    topPolishedMaterial.bumpScale = 0.003;
    topPolishedMaterial.roughness = 0.18;

    const facePolishedMaterial = polishedMaterial.clone();
    facePolishedMaterial.bumpMap = faceDetailTexture;
    facePolishedMaterial.roughnessMap = faceDetailTexture;
    facePolishedMaterial.emissive.set(0xffffff);
    facePolishedMaterial.emissiveMap = materialTexture;
    facePolishedMaterial.emissiveIntensity = 0.055;

    // BoxGeometry groups are Right, Left, Top, Bottom, Front, Back.
    return [
      verticalPolishedMaterial,
      verticalPolishedMaterial,
      topPolishedMaterial,
      topPolishedMaterial,
      facePolishedMaterial,
      facePolishedMaterial,
    ];
  }, [
    finish,
    isStainlessSteel,
    materialTexture,
    sideMaterialTexture,
    topMaterialTexture,
    faceDetailTexture,
    sideDetailTexture,
    topDetailTexture,
    rockNormalCanvas,
    stainlessFinish,
  ]);

  // 4. Update Material Repeats - matching slant headstone quality
  useLayoutEffect(() => {
    if (Array.isArray(materials) && finish === 'rock-pitch') {
      // Increased density from 0.5 to 20.0 to match slant headstone
      // Creates much smaller, sharper chips matching the 24x24 Voronoi grid
      const density = 20.0;

      const matRight = materials[0] as THREE.MeshStandardMaterial;
      const matFront = materials[4] as THREE.MeshStandardMaterial;

      if (matRight.normalMap) {
        // Right/Left sides (shorter dimension = depth)
        matRight.normalMap.repeat.set(
          Math.max(1, dimensions.depth * density),
          Math.max(1, dimensions.height * density),
        );
      }

      if (matFront.normalMap) {
        // Front/Back sides (longer dimension = width)
        matFront.normalMap.repeat.set(
          Math.max(1, dimensions.width * density),
          Math.max(1, dimensions.height * density),
        );
      }
    }
  }, [materials, dimensions, finish]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (Array.isArray(materials)) {
        materials.forEach((m) => {
          if (m instanceof THREE.MeshStandardMaterial && m.normalMap) {
            m.normalMap.dispose();
          }
        });
      }
    };
  }, [materials]);

  // 5. Geometry Logic
  const geometry = useMemo(() => {
    if (finish === 'rock-pitch') {
      // Small 3% bevel for realistic stone edge
      const geo = new RoundedBoxGeometry(1, 1, 1, 8, 0.03);
      fixRoundedBoxUVs(geo);
      return geo;
    }
    // A polished base is never a razor-sharp cuboid. This small bevel remains
    // deliberately restrained so it reads as stonework, not a rounded block.
    const geo = new RoundedBoxGeometry(1, 1, 1, 4, 0.006);
    fixRoundedBoxUVs(geo);
    return geo;
  }, [finish]);

  return (
    <mesh
      ref={baseRef}
      name={name}
      onClick={onClick}
      castShadow
      receiveShadow
      geometry={geometry}
      onUpdate={(self) => {
        if (self.geometry) self.geometry.computeBoundingBox();
      }}
    >
      {Array.isArray(materials) ? (
        materials.map((mat, i) => (
          <primitive key={i} object={mat} attach={`material-${i}`} />
        ))
      ) : (
        <primitive object={materials} attach="material" />
      )}
    </mesh>
  );
}

const HeadstoneBaseAuto = forwardRef<THREE.Mesh, HeadstoneBaseAutoProps>(
  (
    {
      headstoneObject: _headstoneObject,
      wrapper: _wrapper,
      onClick,
      height = 0.1,
      name,
    },
    ref,
  ) => {
    const baseRef = useRef<THREE.Mesh>(null);
    useImperativeHandle(ref, () => baseRef.current!);

    // Dummy group ref for baseAPI (base doesn't use group)
    const dummyGroupRef = useRef<THREE.Group>(null);

    const baseMaterialUrl = useHeadstoneStore((s) => s.baseMaterialUrl);
    const setBaseSwapping = useHeadstoneStore((s) => s.setBaseSwapping);
    const hasStatue = useHeadstoneStore((s) => s.hasStatue);
    const isSizeAdjustmentActive = useMobileNavStore(
      (state) => state.isSizeAdjustmentActive,
    );
    const widthMm = useHeadstoneStore((s) => s.widthMm);
    const baseWidthMm = useHeadstoneStore((s) => s.baseWidthMm);
    const baseHeightMm = useHeadstoneStore((s) => s.baseHeightMm);
    const baseThickness = useHeadstoneStore((s) => s.baseThickness);
    const baseFinish = useHeadstoneStore((s) => s.baseFinish);
    const baseOption = useHeadstoneStore((s) => s.baseOption);
    const baseLidFinish = useHeadstoneStore((s) => s.baseLidFinish);
    const headstoneStyle = useHeadstoneStore((s) => s.headstoneStyle);
    const uprightThickness = useHeadstoneStore((s) => s.uprightThickness);
    const slantThickness = useHeadstoneStore((s) => s.slantThickness);
    const inscriptions = useHeadstoneStore((s) => s.inscriptions);
    const selectedMotifs = useHeadstoneStore((s) => s.selectedMotifs);
    const motifOffsets = useHeadstoneStore((s) => s.motifOffsets);
    const selectedImages = useHeadstoneStore((s) => s.selectedImages);
    const selectedAdditions = useHeadstoneStore((s) => s.selectedAdditions);
    const additionOffsets = useHeadstoneStore((s) => s.additionOffsets);

    const baseHeightMeters = baseHeightMm / 1000;
    const selectedInscriptionId = useHeadstoneStore(
      (s) => s.selectedInscriptionId,
    );
    const setSelectedInscriptionId = useHeadstoneStore(
      (s) => s.setSelectedInscriptionId,
    );
    const setSelectedMotifId = useHeadstoneStore((s) => s.setSelectedMotifId);
    const setSelected = useHeadstoneStore((s) => s.setSelected);
    const setSelectedAdditionId = useHeadstoneStore(
      (s) => s.setSelectedAdditionId,
    );
    const setActivePanel = useHeadstoneStore((s) => s.setActivePanel);
    const setBaseMeshRef = useHeadstoneStore((s) => s.setBaseMeshRef);
    const lastRegisteredBaseMesh = React.useRef<THREE.Mesh | null>(null);

    const baseAPI: HeadstoneAPI = useMemo(() => {
      const baseDepth = baseThickness / 1000; // Convert mm to meters
      // Base mesh is a unit cube (±0.5) scaled in meters (assembly space).
      // Use unitsPerMeter=1 so mmToLocalUnits=0.001 (mm→meters), matching
      // the assembly coordinate space that base inscriptions/motifs live in.
      return {
        group: dummyGroupRef as React.RefObject<THREE.Group>,
        mesh: baseRef as React.RefObject<THREE.Mesh>,
        frontZ: baseDepth / 2,
        unitsPerMeter: 1,
        version: 1,
        worldWidth: (widthMm / 1000) * BASE_WIDTH_MULTIPLIER,
        worldHeight: height,
      };
    }, [widthMm, height, baseThickness]);

    React.useLayoutEffect(() => {
      const mesh = baseRef.current;
      if (!mesh || mesh === lastRegisteredBaseMesh.current) return;
      lastRegisteredBaseMesh.current = mesh;
      setBaseMeshRef(mesh);
    });

    React.useEffect(() => {
      return () => setBaseMeshRef(null);
    }, [setBaseMeshRef]);

    const requestedBaseTex = useMemo(() => {
      if (!baseMaterialUrl) {
        return `${TEX_BASE}${DEFAULT_TEX}`;
      }
      if (baseMaterialUrl.startsWith('http')) {
        return baseMaterialUrl;
      }
      if (baseMaterialUrl.startsWith('/')) {
        return baseMaterialUrl;
      }
      return `/${baseMaterialUrl.replace(/^\/+/, '')}`;
    }, [baseMaterialUrl]);

    const [visibleBaseTex, setVisibleBaseTex] =
      React.useState(requestedBaseTex);

    const baseSwapping = requestedBaseTex !== visibleBaseTex;

    useEffect(() => {
      setBaseSwapping(baseSwapping);
    }, [baseSwapping, setBaseSwapping]);

    const baseTexture = useStudioGranite(visibleBaseTex, useTexture(visibleBaseTex));
    const isStainlessSteelBase = requestedBaseTex.includes('ss-swatch');
    const stainlessBaseFinish: 'brushed' | 'polished' =
      requestedBaseTex.includes('high-polished-ss-swatch')
        ? 'polished'
        : 'brushed';

    const hasTx = useRef(false);
    const targetPos = useRef(new THREE.Vector3());
    const targetScale = useRef(new THREE.Vector3(1, height, 1));
    const statuePresent = hasStatue();
    const needsWideBase = statuePresent || baseOption === 'flower-pots';
    const baseDimensions = {
      width: (baseWidthMm / 1000) * (needsWideBase ? 1.3 : 1),
      height: baseHeightMeters,
      depth: (baseThickness / 1000) * (needsWideBase ? 1.5 : 1),
    };

    useFrame((state, delta) => {
      const b = baseRef.current;
      if (!b) return;

      // CRITICAL: Base back should align with UPRIGHT thickness reference
      // Both upright and slant headstones align their backs to -uprightThickness/2
      // So base should also align to the same position
      const alignmentDepth = uprightThickness / 1000; // Use upright thickness as alignment reference
      const baseWTotal = baseDimensions.width;
      const baseDTotal = baseDimensions.depth;

      // CRITICAL: Align base back edge with headstone back edge
      // Both upright and slant headstones have their backs at: -(uprightThickness / 2 / 1000)
      // Base back should match, so: baseZCenter - baseD/2 = -(alignmentDepth / 2)
      // Therefore: baseZCenter = -(alignmentDepth / 2) + baseD / 2
      const baseZCenter = -(alignmentDepth / 2) + baseDTotal / 2;

      targetPos.current.set(0, -baseHeightMeters * 0.5 + EPSILON, baseZCenter);
      targetScale.current.set(baseWTotal, baseHeightMeters, baseDTotal);

      if (!hasTx.current) {
        b.position.copy(targetPos.current);
        b.scale.copy(targetScale.current);
        hasTx.current = true;
      }

      b.visible = true;

      if (!hasTx.current) {
        return;
      }

      if (!baseSwapping) {
        const stillMoving =
          b.position.distanceToSquared(targetPos.current) > 1e-10 ||
          b.scale.distanceToSquared(targetScale.current) > 1e-10;

        if (stillMoving) {
          const alpha = isSizeAdjustmentActive ? 1 : 1 - Math.exp(-14 * delta);
          b.position.lerp(targetPos.current, alpha);
          b.scale.lerp(targetScale.current, alpha);
          state.gl.shadowMap.needsUpdate = true;
          state.invalidate();
        }
      }

      b.visible = true;
    });

    return (
      <React.Fragment>
        <Suspense fallback={null}>
          <group userData={{
            previewBase: true,
            previewBaseMaterialUrl: baseMaterialUrl,
            previewBaseMaterialReady: !baseSwapping,
          }}>
          <BaseMesh
            baseRef={baseRef}
            baseTexture={baseTexture}
            onClick={(e) => {
              // Prevent click from interfering with drag
              e.stopPropagation();
              // Only handle click if not dragging (check for small movement)
              if (onClick && (!e.delta || e.delta < 2)) {
                onClick(e);
              }
            }}
            name={name}
            dimensions={baseDimensions}
            finish={baseFinish}
            isStainlessSteel={isStainlessSteelBase}
            stainlessFinish={stainlessBaseFinish}
          />
          </group>
        </Suspense>

        {baseOption === 'flower-pots' && (
          <group>
            {[-1, 1].map((side) => {
              const lidColor =
                baseLidFinish === 'gold'
                  ? '#cda94c'
                  : baseLidFinish === 'silver'
                    ? '#c6c9cc'
                    : '#151515';
              const x = side * baseDimensions.width * 0.36;
              const z =
                -(uprightThickness / 1000) / 2 + baseDimensions.depth * 0.62;
              return (
                <group key={side} position={[x, 0.011, z]}>
                  <mesh castShadow receiveShadow>
                    <cylinderGeometry args={[0.068, 0.068, 0.014, 32]} />
                    <meshStandardMaterial
                      color={lidColor}
                      metalness={0.8}
                      roughness={0.25}
                    />
                  </mesh>
                  <mesh position={[0, 0.008, 0]}>
                    <cylinderGeometry args={[0.053, 0.053, 0.003, 32]} />
                    <meshStandardMaterial
                      color={lidColor}
                      metalness={0.75}
                      roughness={0.28}
                    />
                  </mesh>
                  {Array.from({ length: 8 }, (_, index) => {
                    const angle = (index / 8) * Math.PI * 2;
                    return (
                      <mesh
                        key={index}
                        position={[
                          Math.cos(angle) * 0.032,
                          0.011,
                          Math.sin(angle) * 0.032,
                        ]}
                      >
                        <cylinderGeometry args={[0.009, 0.009, 0.004, 12]} />
                        <meshStandardMaterial color="#050505" roughness={0.8} />
                      </mesh>
                    );
                  })}
                </group>
              );
            })}
          </group>
        )}

        {/* Render inscriptions that belong to the base */}
        {inscriptions
          .filter((line: Line) => line.target === 'base')
          .map((line: Line, i: number) => {
            const zBump = (inscriptions.length - 1 - i) * 0.00005;
            return (
              <Suspense key={line.id} fallback={null}>
                <HeadstoneInscription
                  ref={line.ref}
                  id={line.id}
                  headstone={baseAPI}
                  surface="base"
                  font={FONT_MAP[line.font] || `/fonts/${line.font}.woff2`}
                  editable
                  selected={selectedInscriptionId === line.id}
                  onSelectInscription={() => {
                    setSelected('base');
                    setSelectedMotifId(null);
                    setSelectedAdditionId(null);
                    setSelectedInscriptionId(line.id);
                    setActivePanel('inscription');
                    // Open inscriptions fullscreen panel
                    window.dispatchEvent(
                      new CustomEvent('openFullscreenPanel', {
                        detail: { panel: 'inscriptions' },
                      }),
                    );
                  }}
                  color={line.color}
                  lift={0.002}
                  xPos={line.xPos}
                  yPos={line.yPos}
                  coordinateSpace={line.coordinateSpace}
                  rotationDeg={line.rotationDeg}
                  height={line.sizeMm}
                  text={line.text}
                  textAlign={line.textAlign}
                  zBump={zBump}
                  layer={line.layer}
                />
              </Suspense>
            );
          })}

        {/* Render motifs that belong to the base */}
        {selectedMotifs
          .filter((motif) => {
            const offset = motifOffsets[motif.id];
            return offset?.target === 'base';
          })
          .map((motif, i) => (
            <Suspense key={`${motif.id}-${i}`} fallback={null}>
              <MotifModel
                id={motif.id}
                svgPath={motif.svgPath}
                color={motif.color}
                headstone={baseAPI}
                surface="base"
                index={i}
                layer={motifOffsets[motif.id]?.layer}
              />
            </Suspense>
          ))}

        {/* Render images that belong to the base */}
        {selectedImages
          .filter((image) => (image.target ?? 'headstone') === 'base')
          .map((image, i) => (
            <Suspense key={`${image.id}-${i}`} fallback={null}>
              <ImageModel
                id={image.id}
                imageUrl={image.imageUrl}
                widthMm={image.widthMm}
                heightMm={image.heightMm}
                xPos={image.xPos}
                yPos={image.yPos}
                rotationZ={image.rotationZ}
                typeId={image.typeId}
                maskShape={image.maskShape}
                headstone={baseAPI}
                surface="base"
                index={i}
                coordinateSpace={image.coordinateSpace}
                layer={image.layer}
              />
            </Suspense>
          ))}

        {/* Render additions that belong to the base */}
        {selectedAdditions
          .filter(
            (id) =>
              (additionOffsets[id]?.targetSurface ?? 'headstone') === 'base',
          )
          .map((additionId, i) => (
            <Suspense key={`${additionId}-${i}`} fallback={null}>
              <AdditionModel
                id={additionId}
                headstone={baseAPI}
                surface="base"
                index={i}
              />
            </Suspense>
          ))}

        {requestedBaseTex !== visibleBaseTex && (
          <Suspense fallback={null}>
            <PreloadTexture
              url={requestedBaseTex}
              onReady={() => {
                // Wait longer to ensure texture is fully cached in GPU
                setTimeout(() => {
                  setVisibleBaseTex(requestedBaseTex);
                }, 500);
              }}
            />
          </Suspense>
        )}
      </React.Fragment>
    );
  },
);

HeadstoneBaseAuto.displayName = 'HeadstoneBaseAuto';
export default HeadstoneBaseAuto;
