import { buildLP, limits, original } from './monument-lp';

export const pediment = {
  id: 'pediment-single',
  name: 'Pediment & Twin Pillars',
  category: 'custom-projects',
  image: 'pediment-single.svg',
} as const;
export const pedimentUrl = '/shapes/headstones/' + pediment.image;
export const supportsConstruction = (id?: string | null) =>
  id === '100' || id === '101';
export const showConstructionPilot =
  process.env.NODE_ENV === 'development' ||
  process.env.NEXT_PUBLIC_MONUMENT_PILOT === '1';

export type Construction = {
  id: typeof pediment.id;
  revision: 1;
  dimensionsMm: typeof original;
};
export function createPediment(dimensionsMm = original): Construction {
  return { id: pediment.id, revision: 1, dimensionsMm: { ...dimensionsMm } };
}
export const architecturalItems = [
  ['leftPillarPrice', 'Left pillar'],
  ['rightPillarPrice', 'Right pillar'],
  ['pedimentPrice', 'Pediment'],
] as const;

export function isConstructionDesign(snapshot: {
  construction?: unknown;
  shapeUrl?: string | null;
}) {
  return snapshot.construction != null || snapshot.shapeUrl === pedimentUrl;
}

// Resolve in millimetres. Keep the existing per-surface dimensions as derived
// values so all current content tools receive the same physical face size.
export function resolveConstruction(
  productId: string | null | undefined,
  value: Construction,
) {
  if (
    !supportsConstruction(productId) ||
    value?.id !== pediment.id ||
    value.revision !== 1
  )
    throw new Error('Unsupported monument construction or revision');
  const size = value.dimensionsMm;
  for (const key of ['width', 'length', 'height'] as const) {
    const n = size?.[key];
    if (!Number.isInteger(n) || n < limits[key][0] || n > limits[key][1])
      throw new Error('Invalid monument ' + key);
  }
  const parts = buildLP(size).filter((p) => p.section !== 'Accessories');
  const tablet = parts.find((p) => p.name === 'Tablet')!;
  const ledger = parts.find((p) => p.section === 'Ledger')!;
  const base = parts.find((p) => p.name === 'Plinth')!;
  const faces = [
    {
      id: 'tablet.main.front',
      target: 'headstone',
      width: tablet.w,
      height: tablet.h,
    },
    { id: 'base.main.front', target: 'base', width: base.w, height: base.h },
    {
      id: 'ledger.main.top',
      target: 'ledger',
      width: ledger.w,
      height: ledger.d,
    },
  ] as const;
  const patch = {
    construction: createPediment(size),
    shapeUrl: pedimentUrl,
    widthMm: tablet.w,
    heightMm: tablet.h,
    uprightThickness: tablet.d,
    baseWidthMm: base.w,
    baseHeightMm: base.h,
    baseThickness: base.d,
    ledgerWidthMm: ledger.w,
    ledgerHeightMm: ledger.h,
    ledgerDepthMm: ledger.d,
    kerbWidthMm: size.width,
    kerbHeightMm: base.z,
    kerbDepthMm: size.length,
    showBase: true,
    showLedger: true,
    showKerbset: true,
    baseOption: 'none' as const,
    baseFinish: 'default' as const,
    headstoneStyle: 'upright' as const,
  };
  return { parts, faces, patch };
}
