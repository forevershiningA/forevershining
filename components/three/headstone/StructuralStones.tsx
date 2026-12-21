'use client';

import { useStudioGranite } from '../useStudioGranite';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useTexture } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { DEFAULT_TEX, TEX_BASE } from '#/lib/headstone-constants';
import {
  configureGraniteTexture,
  createPolishedGraniteMaterial,
  GRANITE_TILE_SIZE_M,
} from '#/lib/granite-material';
import type { Part } from '#/lib/monument-lp';
import { TabletDesign } from './ShapeSwapper';

function useStone(url: string | null) {
  const path = url
    ? /^(https?:|\/)/.test(url)
      ? url
      : '/' + url
    : TEX_BASE + DEFAULT_TEX;
  const source = useStudioGranite(path, useTexture(path));
  const material = useMemo(() => {
    const texture = source.clone();
    configureGraniteTexture(texture, {
      repeatX: 1 / GRANITE_TILE_SIZE_M,
      repeatY: 1 / GRANITE_TILE_SIZE_M,
    });
    return createPolishedGraniteMaterial({ texture });
  }, [source]);
  useEffect(
    () => () => {
      material.map?.dispose();
      material.dispose();
    },
    [material],
  );
  return material;
}

function stoneGeometry(w: number, h: number, d: number, gable: boolean) {
  if (gable) {
    const profile = new THREE.Shape();
    profile.moveTo(-w / 2, -h / 2);
    profile.lineTo(w / 2, -h / 2);
    profile.lineTo(w / 2, 0.07 - h / 2);
    profile.lineTo(0, h / 2);
    profile.lineTo(-w / 2, 0.07 - h / 2);
    profile.closePath();
    return new THREE.ExtrudeGeometry(profile, {
      depth: d,
      bevelEnabled: false,
    }).translate(0, 0, -d / 2);
  }
  const box = new THREE.BoxGeometry(w, h, d);
  const { uv, normal } = box.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(
      i,
      uv.getX(i) * (normal.getX(i) ? d : w),
      uv.getY(i) * (normal.getY(i) ? d : h),
    );
  }
  return box;
}

function Stone({
  part,
  material,
  origin,
  tabletRef,
}: {
  part: Part;
  material: THREE.Material;
  origin: Part;
  tabletRef?: RefObject<THREE.Mesh>;
}) {
  const w = part.w / 1000,
    h = part.h / 1000,
    d = part.d / 1000;
  const geo = useMemo(
    () => stoneGeometry(w, h, d, part.shape === 'gable'),
    [w, h, d, part.shape],
  );
  useEffect(() => () => geo.dispose(), [geo]);
  const group = useRef<THREE.Group>(null!);
  const api = useMemo(
    () =>
      tabletRef && {
        group,
        mesh: tabletRef,
        frontZ: d / 2,
        unitsPerMeter: 1,
        version: 1,
        worldWidth: w,
        worldHeight: h,
      },
    [tabletRef, w, h, d],
  );
  const target = part.section === 'Kerbs' ? 'kerbset' : 'headstone';
  const select = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 4) return;
    e.stopPropagation();
    const state = useHeadstoneStore.getState();
    state.setEditingObject(target);
    state.setSelected(target);
  };
  // Align the centre of the tablet with the existing upright Z origin.
  return (
    <group
      ref={group}
      position={[
        (part.x + part.w / 2 - origin.x - origin.w / 2) / 1000,
        (part.z + part.h / 2 - (target === 'headstone' ? origin.z : 0)) / 1000,
        (origin.y + origin.d / 2 - part.y - part.d / 2) / 1000,
      ]}
    >
      <mesh
        ref={tabletRef}
        name={tabletRef ? 'headstone' : part.name}
        geometry={geo}
        material={material}
        castShadow
        receiveShadow
        onClick={select}
      />
      {api && <TabletDesign api={api} />}
    </group>
  );
}

export function StructuralStones({
  parts,
  section,
  tabletRef,
}: {
  parts: Part[];
  section: 'Kerbs' | 'Upright';
  tabletRef?: RefObject<THREE.Mesh>;
}) {
  const texture = useHeadstoneStore((s) =>
    section === 'Kerbs' ? s.kerbsetMaterialUrl : s.headstoneMaterialUrl,
  );
  const material = useStone(texture);
  const setLoading = useHeadstoneStore((s) => s.setLoading);
  // This branch replaces ShapeSwapper, which normally releases the canvas fade.
  useEffect(() => {
    if (section === 'Upright') setLoading(false);
  }, [section, setLoading]);
  const origin = parts.find((p) => p.name === 'Tablet')!;
  return (
    <>
      {parts
        .filter((p) => p.section === section && p.name !== 'Plinth')
        .map((p) => (
          <Stone
            key={p.name}
            part={p}
            origin={origin}
            material={material}
            tabletRef={p === origin ? tabletRef : undefined}
          />
        ))}
    </>
  );
}
