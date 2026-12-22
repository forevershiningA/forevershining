// components/three/headstone/HeadstoneAssembly.tsx
'use client';

import { resolveConstruction } from '#/lib/monument-construction';
import { StructuralStones } from './StructuralStones';
import FullMonumentFit from '../FullMonumentFit';
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

import ShapeSwapper from './ShapeSwapper';
import HeadstoneBaseAuto from './HeadstoneBaseAuto';
import UrnOvalBase from './UrnOvalBase';
import LedgerSlab from './LedgerSlab';
import KerbsetBorder from './KerbsetBorder';
import RotatingBoxOutline from '../RotatingBoxOutline';
import { selectTwinSide, useHeadstoneStore } from '#/lib/headstone-store';
import { FULL_MONUMENT_GROUP_NAME, UPRIGHT_ASSEMBLY_NAME } from '../constants';
import { data } from '#/app/_internal/_data';
import LedgerSurfaceContent from './LedgerSurfaceContent';
import PolishMonumentAssembly from './PolishMonumentAssembly';

export default function HeadstoneAssembly() {
  const selected = useHeadstoneStore((s) => s.selected);
  const selectedInscriptionId = useHeadstoneStore(
    (s) => s.selectedInscriptionId,
  );
  const selectedAdditionId = useHeadstoneStore((s) => s.selectedAdditionId);
  const selectedMotifId = useHeadstoneStore((s) => s.selectedMotifId);
  const selectedImageId = useHeadstoneStore((s) => s.selectedImageId);
  const selectedEmblemId = useHeadstoneStore((s) => s.selectedEmblemId);
  const setSelected = useHeadstoneStore((s) => s.setSelected);
  const setEditingObject = useHeadstoneStore((s) => s.setEditingObject);
  const setSelectedInscriptionId = useHeadstoneStore(
    (s) => s.setSelectedInscriptionId,
  );
  const loading = useHeadstoneStore((s) => s.loading);
  const showBase = useHeadstoneStore((s) => s.showBase);
  const showLedger = useHeadstoneStore((s) => s.showLedger);
  const showKerbset = useHeadstoneStore((s) => s.showKerbset);
  const baseHeightMm = useHeadstoneStore((s) => s.baseHeightMm);
  const ledgerDepthMm = useHeadstoneStore((s) => s.ledgerDepthMm);
  const headstoneMaterialUrl = useHeadstoneStore((s) => s.headstoneMaterialUrl);
  const baseMaterialUrl = useHeadstoneStore((s) => s.baseMaterialUrl);
  const productType = useHeadstoneStore((s) => s.catalog?.product.type);
  const assembly = useHeadstoneStore((s) => s.catalog?.product.assembly);
  const shapeUrl = useHeadstoneStore((s) => s.shapeUrl);
  const borderName = useHeadstoneStore((s) => s.borderName);
  const isPlaque = productType === 'plaque' || productType === 'bronze_plaque';
  const construction = useHeadstoneStore((s) => s.construction);
  const sizesWholeMonument = !!construction;
  const productId = useHeadstoneStore((s) => s.productId);
  const resolved = React.useMemo(
    () => (construction ? resolveConstruction(productId, construction) : null),
    [construction, productId],
  );
  const isFullMonument = productType === 'full-monument';
  const isPolishMonument = assembly === 'polish-traditional-double';
  const isUrn = productType === 'urn';
  // Only oval and heart urn shapes get the landscape oval base disc
  const urnShapeCode = shapeUrl?.split('/').pop()?.replace('.svg', '') ?? '';
  const urnHasOvalBase =
    isUrn && (urnShapeCode === 'oval' || urnShapeCode === 'heart');
  const isNonRectangularPlaque =
    isPlaque &&
    Boolean(shapeUrl?.includes('oval_') || shapeUrl?.includes('circle'));
  const hasBorder =
    isPlaque && borderName
      ? !borderName.toLowerCase().includes('no border')
      : false;
  const headstoneOutlinePad = isPlaque ? 0.0012 : 0.006;
  const headstoneOutlineDepthPad = isPlaque
    ? hasBorder
      ? 0.0018
      : 0.0009
    : 0.0008;
  const headstoneOutlineLineLength = isPlaque ? 0.12 : 0.15;
  const headstoneOutlineThrough = false;
  const headstoneBottomLift = isPlaque ? 0.002 : 0.009;
  const headstoneFrontExtension = hasBorder ? 0.0055 : 0;
  const baseOutlinePad = isPlaque ? 0.001 : 0.004;
  const baseOutlineDepthPad = isPlaque ? 0.0009 : 0.0006;
  const baseOutlineLineLength = isPlaque ? 0.12 : 0.15;
  const baseOutlineThrough = false;
  const baseBottomLift = isPlaque ? 0.002 : 0.006;
  const hasElementSelection = Boolean(
    selectedInscriptionId ||
      selectedAdditionId ||
      selectedMotifId ||
      selectedImageId ||
      selectedEmblemId,
  );

  const ledgerOutlinePad = 0.004;
  const ledgerOutlineDepthPad = 0.002;
  const ledgerOutlineLineLength = 0.12;

  const kerbsetOutlinePad = 0.005;
  const kerbsetOutlineDepthPad = 0.003;
  const kerbsetOutlineLineLength = 0.1;

  // For full monument, shift the whole assembly back so the ledger/kerbset
  // is centred in view. Shifting by the full ledger depth places the headstone
  // behind the camera target and the ledger stretching forward into the scene.
  const zGroupOffset = isFullMonument ? -(ledgerDepthMm / 1000) : 0;

  // Convert base height from mm to meters
  const baseHeightMeters = baseHeightMm / 1000;

  const monumentGroupRef = useRef<THREE.Group>(null);
  const assemblyRef = useRef<THREE.Group>(null!);
  const tabletRef = useRef<THREE.Object3D>(null!);
  const baseRef = useRef<THREE.Mesh>(null!);
  const headstoneMeshRef = useRef<THREE.Mesh>(null!);
  const ledgerRef = useRef<THREE.Mesh>(null!);
  const otherLedgerRef = useRef<THREE.Mesh>(null!);
  const kerbsetRef = useRef<THREE.Group>(null!);

  useEffect(() => {
    if (!monumentGroupRef.current) return;
    monumentGroupRef.current.name = FULL_MONUMENT_GROUP_NAME;
  }, [isFullMonument]);

  useEffect(() => {
    if (!assemblyRef.current) return;
    assemblyRef.current.name = UPRIGHT_ASSEMBLY_NAME;
  }, []);

  useEffect(() => {
    if (!isFullMonument) return;
    if (isPolishMonument) {
      setSelected(null);
      return;
    }
    setEditingObject('ledger');
    setSelected(sizesWholeMonument ? null : 'ledger');
  }, [
    isFullMonument,
    isPolishMonument,
    sizesWholeMonument,
    setEditingObject,
    setSelected,
  ]);

  if (isPolishMonument) {
    return <PolishMonumentAssembly />;
  }

  return (
    <group
      ref={monumentGroupRef}
      name={FULL_MONUMENT_GROUP_NAME}
      position={[0, 0, zGroupOffset]}
    >
      <group
        ref={assemblyRef}
        name={UPRIGHT_ASSEMBLY_NAME}
        position={[
          0,
          showBase && !isNonRectangularPlaque
            ? urnHasOvalBase
              ? 0.01
              : isUrn
                ? 0
                : baseHeightMeters + (resolved?.patch.kerbHeightMm ?? 0) / 1000
            : 0,
          0,
        ]}
      >
        {resolved ? (
          <>
            <StructuralStones
              parts={resolved.parts}
              section="Upright"
              tabletRef={headstoneMeshRef}
            />
            <FullMonumentFit />
          </>
        ) : (
          <ShapeSwapper
            tabletRef={tabletRef}
            headstoneMeshRef={headstoneMeshRef}
            fitTargetRef={assemblyRef}
          />
        )}

        {/* Elegant Selection Indicators - Viewfinder Corners */}
        <RotatingBoxOutline
          targetRef={headstoneMeshRef}
          visible={selected === 'headstone' && !hasElementSelection}
          color="#e3e7e6"
          pad={Math.min(headstoneOutlinePad, 0.003)}
          depthPad={headstoneOutlineDepthPad}
          frontExtension={headstoneFrontExtension}
          through={headstoneOutlineThrough}
          lineLength={Math.min(headstoneOutlineLineLength, 0.1)}
          frontFacingOnly
          opacity={0.76}
          bottomLift={headstoneBottomLift}
          animateOnShow
          animationDuration={520}
        />

        <RotatingBoxOutline
          targetRef={baseRef}
          visible={selected === 'base' && !hasElementSelection}
          color="#e3e7e6"
          pad={Math.min(baseOutlinePad, 0.0025)}
          depthPad={baseOutlineDepthPad}
          through={baseOutlineThrough}
          lineLength={Math.min(baseOutlineLineLength, 0.1)}
          frontFacingOnly
          opacity={0.76}
          bottomLift={baseBottomLift}
          animateOnShow
          animationDuration={520}
        />

        {showBase && !isUrn && !isNonRectangularPlaque && (
          <HeadstoneBaseAuto
            ref={baseRef}
            headstoneObject={tabletRef}
            wrapper={assemblyRef}
            name="base"
            height={baseHeightMeters}
            onClick={(e) => {
              e.stopPropagation();
              setEditingObject('base');
              setSelected('base');
            }}
          />
        )}
      </group>

      {/* Urn oval base sits at ground level, outside the elevated assembly group */}
      {showBase && urnHasOvalBase && (
        <UrnOvalBase
          ref={baseRef}
          name="base"
          height={0.01}
          onClick={(e) => {
            e.stopPropagation();
            // Treat the oval base as part of the urn body — select headstone
            setEditingObject('headstone');
            setSelected('headstone');
          }}
        />
      )}

      {/* Ledger and kerbset sit at ground level; their Z is offset forward past the base (FULL MONUMENTS ONLY) */}
      {isFullMonument && (
        <group>
          {(resolved
            ? resolved.parts
                .filter((p) => p.section === 'Ledger')
                .map((p) => p.side)
            : [undefined]
          ).map((side) => {
            const active = construction?.activeSide === side;
            const slabRef = active ? ledgerRef : otherLedgerRef;
            const shift =
              side && construction
                ? (construction.dimensionsMm.width / 4 + 65) / 1000
                : 0;
            return (
              <group
                key={side ?? 'single'}
                position-x={side === 'right' ? shift : -shift}
              >
                {showLedger && (
                  <LedgerSlab
                    ref={slabRef}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (side) selectTwinSide(side);
                      setEditingObject('ledger');
                      setSelected('ledger');
                    }}
                  />
                )}

                {showLedger && (
                  <LedgerSurfaceContent ledgerRef={slabRef} side={side} />
                )}

                {showLedger && (
                  <RotatingBoxOutline
                    targetRef={slabRef}
                    visible={
                      active && selected === 'ledger' && !hasElementSelection
                    }
                    color="#ffffff"
                    pad={ledgerOutlinePad}
                    depthPad={ledgerOutlineDepthPad}
                    through={false}
                    lineLength={ledgerOutlineLineLength}
                    animateOnShow
                    animationDuration={520}
                  />
                )}
              </group>
            );
          })}
          {showKerbset &&
            (resolved ? (
              <group ref={kerbsetRef}>
                <StructuralStones parts={resolved.parts} section="Kerbs" />
              </group>
            ) : (
              <KerbsetBorder
                ref={kerbsetRef}
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingObject('kerbset');
                  setSelected('kerbset');
                }}
              />
            ))}

          {showKerbset && (
            <RotatingBoxOutline
              targetRef={kerbsetRef}
              visible={selected === 'kerbset' && !hasElementSelection}
              color="#ffffff"
              pad={kerbsetOutlinePad}
              depthPad={kerbsetOutlineDepthPad}
              through={false}
              lineLength={kerbsetOutlineLineLength}
              animateOnShow
              animationDuration={520}
            />
          )}
        </group>
      )}
    </group>
  );
}
