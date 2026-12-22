'use client';

import { useMemo } from 'react';
import { create } from 'zustand';
import { createCatalogOptionsSlice } from '#/lib/headstone-store/catalog-options-slice';
import { createProductConfigurationSlice } from '#/lib/headstone-store/product-configuration-slice';
import { createProductAppearanceSlice } from '#/lib/headstone-store/product-appearance-slice';
import { createProjectSlice } from '#/lib/headstone-store/project-slice';
import { normalizeCatalogData } from '#/lib/headstone-store/catalog-normalization';
import { createProductSelectionSlice } from '#/lib/headstone-store/product-selection-slice';
import { createImageSlice } from '#/lib/headstone-store/image-slice';
import { createInscriptionSlice } from '#/lib/headstone-store/inscription-slice';
import { createMotifSlice } from '#/lib/headstone-store/motif-slice';
import { createEmblemSlice } from '#/lib/headstone-store/emblem-slice';
import { createAdditionSlice } from '#/lib/headstone-store/addition-slice';
import { createSceneSlice } from '#/lib/headstone-store/scene-slice';
import { createResetSlice } from '#/lib/headstone-store/reset-slice';
import { createPricingSlice } from '#/lib/headstone-store/pricing-slice';
import { createUISlice } from '#/lib/headstone-store/ui-slice';
import type { HeadstoneState } from '#/lib/headstone-store.types';

export type {
  AdditionKind,
  BorderOption,
  Line,
  Material,
  MotifCatalogItem,
  PanelName,
  Part,
  ShapeOption,
  FixingType,
} from '#/lib/headstone-store.types';

export const useHeadstoneStore = create<HeadstoneState>()((set, get, api) => ({
  catalog: null,
  setCatalog: (catalog) => set({ catalog: normalizeCatalogData(catalog) }),

  ...createProductAppearanceSlice(set, get, api),

  ...createProjectSlice(set, get, api),
  ...createCatalogOptionsSlice(set, get, api),
  ...createProductConfigurationSlice(set, get, api),
  ...createProductSelectionSlice(set, get, api),
  ...createImageSlice(set, get, api),
  ...createInscriptionSlice(set, get, api),
  ...createMotifSlice(set, get, api),
  ...createEmblemSlice(set, get, api),
  ...createAdditionSlice(set, get, api),
  ...createSceneSlice(set, get, api),
  ...createResetSlice(set, get, api),
  ...createPricingSlice(set, get, api),
  ...createUISlice(set, get, api),
}));

export type TwinSide = 'left' | 'right';
export function selectTwinSide(activeSide: TwinSide) {
  const { construction } = useHeadstoneStore.getState();
  if (
    construction?.id !== 'twin-gable' ||
    construction.activeSide === activeSide
  )
    return;
  useHeadstoneStore.setState({
    construction: { ...construction, activeSide },
    selectedInscriptionId: null,
    selectedImageId: null,
    selectedAdditionId: null,
    selectedMotifId: null,
    selectedEmblemId: null,
    templatePhotoSlot: null,
  });
}
function itemKeys(s: HeadstoneState) {
  return [
    ...s.inscriptions.map((v) => 'text:' + v.id),
    ...s.selectedImages.map((v) => 'image:' + v.id),
    ...s.selectedMotifs.map((v) => 'motif:' + v.id),
    ...s.selectedEmblems.map((v) => 'emblem:' + v.id),
    ...s.selectedAdditions.map((v) => 'addition:' + v),
  ];
}
// A snapshot replaces the construction and its assignments together. Only
// classify new instances during edits to the same mounted construction.
useHeadstoneStore.subscribe((s, prev) => {
  const c = s.construction;
  if (c?.id !== 'twin-gable' || prev.construction !== c) return;
  const right = new Set(c.rightItems);
  let activeSide = c.activeSide;
  let changed = false;
  if (
    s.inscriptions !== prev.inscriptions ||
    s.selectedAdditions !== prev.selectedAdditions ||
    s.selectedMotifs !== prev.selectedMotifs ||
    s.selectedImages !== prev.selectedImages ||
    s.selectedEmblems !== prev.selectedEmblems
  ) {
    const before = new Set(itemKeys(prev)),
      after = new Set(itemKeys(s));
    for (const key of right)
      if (!after.has(key)) {
        right.delete(key);
        changed = true;
      }
    for (const key of after)
      if (
        !before.has(key) &&
        (activeSide === 'right' ||
          /^text:template:[^:]+:second(Name|Dates):/.test(key))
      ) {
        right.add(key);
        changed = true;
      }
  }
  for (const [kind, id, old] of [
    ['text', s.selectedInscriptionId, prev.selectedInscriptionId],
    ['image', s.selectedImageId, prev.selectedImageId],
    ['motif', s.selectedMotifId, prev.selectedMotifId],
    ['addition', s.selectedAdditionId, prev.selectedAdditionId],
    ['emblem', s.selectedEmblemId, prev.selectedEmblemId],
  ] as const) {
    if (id && id !== old)
      activeSide = right.has(kind + ':' + id) ? 'right' : 'left';
  }
  if (changed || activeSide !== c.activeSide)
    useHeadstoneStore.setState({
      construction: { ...c, activeSide, rightItems: [...right] },
    });
});
export function useSideFilter(side?: TwinSide) {
  const right = useHeadstoneStore((s) => s.construction?.rightItems);
  return useMemo(
    () => (key: string) =>
      !side || Boolean(right?.includes(key)) === (side === 'right'),
    [side, right],
  );
}
// Expose for Playwright batch screenshot automation (dev only)
if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') {
  const automationWindow = window as unknown as Window & {
    __headstoneStore?: typeof useHeadstoneStore;
  };
  automationWindow.__headstoneStore = useHeadstoneStore;
}
