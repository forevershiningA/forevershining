'use client';

import { useCallback, useMemo } from 'react';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { useDesignerSceneVisible } from '#/lib/designer-scene-visible';
import {
  getGuidedStepSlugs,
  guidedQuickNavLabels,
  menuItems,
} from '#/components/designer/navigation/designer-navigation-config';

interface UseGuidedNavigationOptions {
  productId: string | null;
  isUrn: boolean;
  shouldHideMaterialStep: boolean;
  activeFullscreenPanel: string | null;
  designerStepSlug: string | null;
}

export function useGuidedNavigation({
  productId,
  isUrn,
  shouldHideMaterialStep,
  activeFullscreenPanel,
  designerStepSlug,
}: UseGuidedNavigationOptions) {
  const cropCanvasData = useHeadstoneStore((state) => state.cropCanvasData);
  const sceneVisible = useDesignerSceneVisible();
  const navigablePanelSlugs = useMemo(
    () => getGuidedStepSlugs(shouldHideMaterialStep),
    [shouldHideMaterialStep],
  );
  const supportsAdditionsShortcut =
    productId === '124' ||
    productId === '100' ||
    productId === '101' ||
    productId === '103';
  const guidedQuickNavSlugs = useMemo(
    () => [
      ...navigablePanelSlugs,
      'select-size',
      'inscriptions',
      'select-motifs',
      ...(supportsAdditionsShortcut ? ['select-additions'] : []),
      'select-images',
      ...(sceneVisible ? ['check-price', 'save-design'] : []),
    ],
    [navigablePanelSlugs, supportsAdditionsShortcut, sceneVisible],
  );

  const currentSlugFromPathname = designerStepSlug ?? '';
  const currentPanelIndex = activeFullscreenPanel
    ? navigablePanelSlugs.indexOf(activeFullscreenPanel)
    : navigablePanelSlugs.indexOf(currentSlugFromPathname);
  const prevPanelSlug =
    currentPanelIndex > 0 ? navigablePanelSlugs[currentPanelIndex - 1] : null;
  const nextPanelSlug =
    currentPanelIndex >= 0 && currentPanelIndex < navigablePanelSlugs.length - 1
      ? navigablePanelSlugs[currentPanelIndex + 1]
      : null;
  const isImageCropActive =
    activeFullscreenPanel === 'select-images' && Boolean(cropCanvasData);

  const getPanelDisplayName = useCallback(
    (slug: string | null) =>
      slug === 'select-material' &&
      (productId === '5' || productId === '32' || isUrn)
        ? 'Background'
        : (slug && guidedQuickNavLabels[slug]) ||
          menuItems
            .find((item) => item.slug === slug)
            ?.name.replace(/^Select /, ''),
    [isUrn, productId],
  );

  return {
    navigablePanelSlugs,
    guidedQuickNavSlugs,
    currentSlugFromPathname,
    currentPanelIndex,
    prevPanelSlug,
    nextPanelSlug,
    isImageCropActive,
    prevPanelTitle: prevPanelSlug
      ? getPanelDisplayName(prevPanelSlug)
      : undefined,
    nextPanelTitle: nextPanelSlug
      ? getPanelDisplayName(nextPanelSlug)
      : undefined,
    getPanelDisplayName,
  };
}
