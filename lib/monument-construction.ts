import { buildTwin, twinSize, twinLimits, tablets } from './monument-twin';
import type { Part } from './monument-lp';
import { buildLP, limits, original } from './monument-lp';

export const pediment = {
  id: 'pediment-single',
  name: 'Pediment & Twin Pillars',
  category: 'custom-projects',
  image: 'pediment-single.svg',
} as const;
export const twin = {
  id: 'twin-gable',
  name: 'Twin Gable',
  category: pediment.category,
  image: 'twin-gable.svg',
} as const;
export const pedimentUrl = '/shapes/headstones/' + pediment.image;
export const twinUrl = '/shapes/headstones/' + twin.image;
function buildTwinParts(size: typeof original): Part[] {
  return buildTwin(size).map((p) => {
    const side = p.name.startsWith(tablets[1]) ? 'right' : 'left';
    const ledger = p.name.endsWith(' Ledger');
    return {
      ...p,
      shape: 'box',
      name: p.face ? (side === 'left' ? 'Tablet' : 'Right tablet') : p.name,
      side: p.face || ledger ? side : undefined,
      section: ledger ? 'Ledger' : p.z < 500 ? 'Kerbs' : 'Upright',
    };
  });
}

export const constructionModels = {
  [pediment.id]: {
    ...pediment,
    url: pedimentUrl,
    limits,
    build: (size: typeof original) =>
      buildLP(size).filter((part) => part.section !== 'Accessories'),
  },
  [twin.id]: {
    ...twin,
    url: twinUrl,
    limits: twinLimits,
    build: buildTwinParts,
  },
} as const;

export const constructionName = (value: Construction) =>
  constructionModels[value.id].name;
export function createTwin(): Construction {
  return {
    id: twin.id,
    revision: 1,
    dimensionsMm: { ...twinSize },
    activeSide: 'left',
    rightItems: [],
  };
}
export const supportsConstruction = (id?: string | null) =>
  id === '100' || id === '101';

export type Construction = {
  id: keyof typeof constructionModels;
  activeSide?: 'left' | 'right';
  rightItems?: string[];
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
  ['secondTabletPrice', 'Right tablet'],
  ['secondLedgerPrice', 'Right ledger'],
  ['supportsPrice', 'Posts and columns'],
  ['roofPrice', 'Cornice, gables, roof and cross'],
] as const;

export function isConstructionDesign(snapshot: {
  construction?: unknown;
  shapeUrl?: string | null;
}) {
  return (
    snapshot.construction != null ||
    Object.values(constructionModels).some(
      (model) => model.url === snapshot.shapeUrl,
    )
  );
}

// Resolve in millimetres. Keep the existing per-surface dimensions as derived
// values so all current content tools receive the same physical face size.
export function resolveConstruction(
  productId: string | null | undefined,
  value: Construction,
) {
  if (
    !supportsConstruction(productId) ||
    typeof value?.id !== 'string' ||
    !Object.prototype.hasOwnProperty.call(constructionModels, value.id) ||
    value.revision !== 1
  )
    throw new Error('Unsupported monument construction or revision');
  const paired = value.id === twin.id;
  const model = constructionModels[value.id];
  const ranges = model.limits;
  if (
    paired &&
    ((value.activeSide !== 'left' && value.activeSide !== 'right') ||
      !Array.isArray(value.rightItems) ||
      value.rightItems.some((key) => typeof key !== 'string'))
  )
    throw new Error('Invalid twin monument surfaces');
  const size = value.dimensionsMm;
  for (const key of ['width', 'length', 'height'] as const) {
    const n = size?.[key];
    if (!Number.isInteger(n) || n < ranges[key][0] || n > ranges[key][1])
      throw new Error('Invalid monument ' + key);
  }
  const parts = model.build(size);
  const tablet = parts.find((p) => p.name === 'Tablet')!;
  const ledger = parts.find((p) => p.section === 'Ledger')!;
  const base = parts.find((p) => p.name === 'Plinth')!;
  const faces = [
    {
      id: paired ? tablets[0] : 'tablet.main.front',
      target: 'headstone',
      width: tablet.w,
      height: tablet.h,
    },
    { id: 'base.main.front', target: 'base', width: base.w, height: base.h },
    {
      id: paired ? 'ledger.left.top' : 'ledger.main.top',
      target: 'ledger',
      width: ledger.w,
      height: ledger.d,
    },
    ...(paired
      ? ([
          {
            id: tablets[1],
            target: 'headstone',
            width: tablet.w,
            height: tablet.h,
          },
          {
            id: 'ledger.right.top',
            target: 'ledger',
            width: ledger.w,
            height: ledger.d,
          },
        ] as const)
      : []),
  ] as const;
  const patch = {
    construction: paired
      ? {
          ...createTwin(),
          dimensionsMm: { ...size },
          activeSide: value.activeSide,
          rightItems: [...value.rightItems!],
        }
      : createPediment(size),
    shapeUrl: model.url,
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
