'use client';

import { useEffect } from 'react';
import { create } from 'zustand';

export const useCanvasHistory = create<boolean>(() => false);

const CANVAS_VISIBLE_STEPS = new Set([
  'select-size',
  'inscriptions',
  'select-motifs',
  'select-material',
  'select-border',
  'select-fastening',
  'select-additions',
  'select-images',
  'select-emblems',
  'design-menu',
]);

export function useDesignerCanvasVisibility(designerStepSlug: string | null) {
  const isCanvasVisible = CANVAS_VISIBLE_STEPS.has(designerStepSlug ?? '');
  const hasCanvasBeenShown = useCanvasHistory();

  useEffect(() => {
    if (isCanvasVisible) useCanvasHistory.setState(true);
    if (designerStepSlug === 'select-product') useCanvasHistory.setState(false);
  }, [isCanvasVisible, designerStepSlug]);

  return { isCanvasVisible, hasCanvasBeenShown };
}
