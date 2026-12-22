'use client';

import {
  isConstructionDesign,
  resolveConstruction,
} from './monument-construction';
import { createRef } from 'react';
import type { Group } from 'three';
import { useHeadstoneStore, type Line } from '#/lib/headstone-store';
import type { DesignerSnapshot } from '#/lib/project-schemas';

export const SNAPSHOT_VERSION = 1;

const cloneRecord = <T extends object>(record: Record<string, T>) =>
  Object.fromEntries(
    Object.entries(record || {}).map(([key, value]) => [
      key,
      { ...value } as T,
    ]),
  );

const cloneArray = <T extends object>(items: T[] = []) =>
  items.map((item) => ({ ...item }));

const serializeInscriptions = (inscriptions: Line[]) =>
  inscriptions.map(({ ref, ...rest }) => ({ ...rest }));

const hydrateInscriptions = (
  inscriptions: DesignerSnapshot['inscriptions'],
): Line[] => inscriptions.map((line) => ({ ...line, ref: createRef<Group>() }));

export function captureDesignSnapshot(): DesignerSnapshot {
  const state = useHeadstoneStore.getState();

  return {
    version: SNAPSHOT_VERSION,
    ...(state.construction && {
      construction: structuredClone(state.construction),
    }),
    cemeterySelection: state.cemeterySelection ?? null,
    sourceDesignId: state.sourceDesignId,
    productId: state.productId ?? null,
    shapeUrl: state.shapeUrl ?? null,
    borderName: state.borderName ?? null,
    fixingType: state.fixingType,
    showInsetContour: state.showInsetContour ?? false,
    insetContourColor: state.insetContourColor ?? '#eeeeee',
    materialUrl: state.materialUrl ?? null,
    headstoneMaterialUrl: state.headstoneMaterialUrl ?? null,
    baseMaterialUrl: state.baseMaterialUrl ?? null,
    ledgerMaterialUrl: state.ledgerMaterialUrl ?? null,
    kerbsetMaterialUrl: state.kerbsetMaterialUrl ?? null,
    widthMm: state.widthMm,
    heightMm: state.heightMm,
    baseWidthMm: state.baseWidthMm,
    baseHeightMm: state.baseHeightMm,
    baseThickness: state.baseThickness,
    baseFinish: state.baseFinish,
    baseOption: state.baseOption,
    baseLidFinish: state.baseLidFinish,
    headstoneStyle: state.headstoneStyle,
    uprightThickness: state.uprightThickness,
    slantThickness: state.slantThickness,
    showBase: state.showBase,
    showLedger: state.showLedger,
    showKerbset: state.showKerbset,
    ledgerWidthMm: state.ledgerWidthMm,
    ledgerHeightMm: state.ledgerHeightMm,
    ledgerDepthMm: state.ledgerDepthMm,
    kerbWidthMm: state.kerbWidthMm,
    kerbHeightMm: state.kerbHeightMm,
    kerbDepthMm: state.kerbDepthMm,
    selectedAdditions: [...state.selectedAdditions],
    additionOffsets: cloneRecord(state.additionOffsets),
    selectedMotifs: cloneArray(state.selectedMotifs),
    motifOffsets: cloneRecord(state.motifOffsets),
    selectedEmblems: cloneArray(state.selectedEmblems),
    emblemOffsets: cloneRecord(state.emblemOffsets),
    selectedImages: cloneArray(state.selectedImages),
    inscriptions: serializeInscriptions(state.inscriptions),
    metadata: {
      currentProjectId: state.currentProjectId ?? null,
      currentProjectTitle: state.currentProjectTitle ?? null,
    },
  };
}

export async function applyDesignSnapshot(snapshot: Partial<DesignerSnapshot>) {
  if (!snapshot.construction && isConstructionDesign(snapshot))
    throw new Error('Missing construction data');
  const assembly = snapshot.construction
    ? resolveConstruction(snapshot.productId, snapshot.construction).patch
    : { construction: null };
  const store = useHeadstoneStore.getState();

  if (
    snapshot.productId &&
    (store.productId !== snapshot.productId ||
      (snapshot.construction &&
        store.productConfigurationReadyId !== snapshot.productId))
  ) {
    try {
      await store.setProductId(snapshot.productId);
    } catch (error) {
      console.warn(
        '[project-serializer] Failed to load product catalog for project',
        error,
      );
    }
  }

  if (
    snapshot.construction &&
    (useHeadstoneStore.getState().productId !== snapshot.productId ||
      useHeadstoneStore.getState().productConfigurationReadyId !==
        snapshot.productId)
  )
    throw new Error('Monument catalogue is not ready');
  const hydratedInscriptions = hydrateInscriptions(snapshot.inscriptions ?? []);

  useHeadstoneStore.setState({
    cemeterySelection: snapshot.cemeterySelection ?? null,
    sourceDesignId: snapshot.sourceDesignId ?? null,
    shapeUrl: snapshot.shapeUrl ?? null,
    borderName: snapshot.borderName ?? null,
    fixingType: snapshot.fixingType ?? store.fixingType,
    showInsetContour: snapshot.showInsetContour ?? false,
    insetContourColor: snapshot.insetContourColor ?? '#eeeeee',
    materialUrl: snapshot.materialUrl ?? store.materialUrl,
    headstoneMaterialUrl:
      snapshot.headstoneMaterialUrl ?? store.headstoneMaterialUrl,
    baseMaterialUrl: snapshot.baseMaterialUrl ?? store.baseMaterialUrl,
    ledgerMaterialUrl: snapshot.ledgerMaterialUrl ?? store.ledgerMaterialUrl,
    kerbsetMaterialUrl: snapshot.kerbsetMaterialUrl ?? store.kerbsetMaterialUrl,
    widthMm: snapshot.widthMm ?? store.widthMm,
    heightMm: snapshot.heightMm ?? store.heightMm,
    baseWidthMm: snapshot.baseWidthMm ?? store.baseWidthMm,
    baseHeightMm: snapshot.baseHeightMm ?? store.baseHeightMm,
    baseThickness: snapshot.baseThickness ?? store.baseThickness,
    baseFinish: snapshot.baseFinish ?? store.baseFinish,
    baseOption: snapshot.baseOption ?? store.baseOption,
    baseLidFinish: snapshot.baseLidFinish ?? store.baseLidFinish,
    headstoneStyle: snapshot.headstoneStyle ?? store.headstoneStyle,
    uprightThickness: snapshot.uprightThickness ?? store.uprightThickness,
    slantThickness: snapshot.slantThickness ?? store.slantThickness,
    showBase: snapshot.showBase ?? store.showBase,
    showLedger: snapshot.showLedger ?? store.showLedger,
    showKerbset: snapshot.showKerbset ?? store.showKerbset,
    ledgerWidthMm: snapshot.ledgerWidthMm ?? store.ledgerWidthMm,
    ledgerHeightMm: snapshot.ledgerHeightMm ?? store.ledgerHeightMm,
    ledgerDepthMm: snapshot.ledgerDepthMm ?? store.ledgerDepthMm,
    kerbWidthMm: snapshot.kerbWidthMm ?? store.kerbWidthMm,
    kerbHeightMm: snapshot.kerbHeightMm ?? store.kerbHeightMm,
    kerbDepthMm: snapshot.kerbDepthMm ?? store.kerbDepthMm,
    selectedAdditions: snapshot.selectedAdditions ?? [],
    additionOffsets: snapshot.additionOffsets ?? {},
    selectedMotifs: snapshot.selectedMotifs ?? [],
    motifOffsets: snapshot.motifOffsets ?? {},
    selectedEmblems: snapshot.selectedEmblems ?? [],
    emblemOffsets: snapshot.emblemOffsets ?? {},
    selectedImages: snapshot.selectedImages ?? [],
    inscriptions: hydratedInscriptions,
    currentProjectId: snapshot.metadata?.currentProjectId ?? null,
    currentProjectTitle: snapshot.metadata?.currentProjectTitle ?? null,
    ...assembly,
  });
}
