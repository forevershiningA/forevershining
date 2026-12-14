import { data } from '../app/_internal/_data';
import {
  cemeteryRegions,
  type CemeteryDimensions,
} from './cemetery-requirements';

export type Selection = { id: string; preset?: string };
export const cemeteries = cemeteryRegions.flatMap((r) => r.cemeteries);

function normalizeSearchText(value: string) {
  return value.toLowerCase().replaceAll('’', "'");
}

export function matchesCemeteryQuery(query: string, ...fields: string[]) {
  const words = normalizeSearchText(query)
    .split(/[\s,]+/)
    .filter(Boolean);
  if (!words.length) return true;
  const text = normalizeSearchText(fields.join(' '));
  return words.every((word) => text.includes(word));
}
export function cemeteryProductCategory(
  product: CemeteryDimensions['product'],
) {
  return product === 'upright' ? 'headstones' : 'plaques';
}

export function compatible(
  product: CemeteryDimensions['product'],
  id?: string | null,
  upright = true,
) {
  if (!id || (product === 'upright' && !upright)) return false;
  // Published materials describe the source, not a restriction on sizing.
  const category = cemeteryProductCategory(product);
  return data.products.some(
    (item) => item.id === id && item.category === category,
  );
}

export function cemeteryRange(
  target: number | undefined,
  maximum: boolean,
  min: number,
  max: number,
  productMin: number,
  productMax: number,
) {
  if (target === undefined) return undefined;
  const lower = Math.max(min, productMin, maximum ? 0 : target);
  const upper = Math.min(max, productMax, target);
  return lower <= upper ? { min: lower, max: upper } : null;
}

export function checkSelection(
  selection: Selection | null | undefined,
  id: string | null | undefined,
  upright: boolean,
  widthMm: number,
  heightMm: number,
  thicknessMm: number,
) {
  const cemetery = cemeteries.find((c) => c.id === selection?.id);
  const size = selection?.preset
    ? cemetery?.sizes.find((s) => s.presetId === selection.preset)
    : undefined;
  const d = size?.dimensions;
  const limits = d && compatible(d.product, id, upright) ? d : undefined;
  const maximum = size?.rule === 'maximum';
  const fit = limits && {
    ...limits,
    widthMm: maximum ? Math.min(widthMm, limits.widthMm) : limits.widthMm,
    heightMm: maximum ? Math.min(heightMm, limits.heightMm) : limits.heightMm,
    thicknessMm:
      maximum && limits.thicknessMm !== undefined
        ? Math.min(thicknessMm, limits.thicknessMm)
        : limits.thicknessMm,
  };
  const mismatch =
    !!fit &&
    (fit.widthMm !== widthMm ||
      fit.heightMm !== heightMm ||
      (fit.thicknessMm !== undefined && fit.thicknessMm !== thicknessMm));
  const status =
    cemetery && !cemetery.sizes.some((s) => s.dimensions)
      ? 'Reference only'
      : !d
        ? 'Select a size or request a review'
        : !limits
          ? 'Different memorial type'
          : maximum
            ? mismatch
              ? 'Size limit exceeded'
              : 'Within size limits'
            : mismatch
              ? 'Different from catalogue size'
              : 'Matches catalogue size';
  return { cemetery, size, limits, maximum, fit, mismatch, status };
}
