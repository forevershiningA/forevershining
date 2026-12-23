import { getDesignerProductStepHref } from '#/lib/designer-product-routes';

const laserEtchedHeadstoneDescription =
  'Personalize this black granite headstone with a laser-etched portrait, an epitaph, or a favorite symbol.';

export const featuredHeadstoneShapes = [
  {
    id: '38',
    label: 'Heart-Shaped Headstone',
    image: 'headstone_27.svg',
    studioRender: 'heart.webp',
    studioDescription: laserEtchedHeadstoneDescription,
  },
  {
    id: '10',
    label: 'Serpentine-Shaped Headstone',
    image: 'serpentine.svg',
    studioRender: 'serpentine-bronze.webp',
    studioProductId: '124',
    studioDescription:
      'This upright headstone has a gently curved top. Choose a stone color and add an engraved inscription.',
  },
  {
    id: '55',
    label: 'Butterfly-Shaped Headstone',
    image: 'headstone_46.svg',
    studioRender: 'butterfly.webp',
    studioDescription: laserEtchedHeadstoneDescription,
  },
  {
    id: '56',
    label: 'Pentagon-Shaped Headstone',
    image: 'military/pentagon.svg',
    studioRender: 'pentagon.webp',
    studioDescription: laserEtchedHeadstoneDescription,
  },
  {
    id: '36',
    label: 'Cross-Shaped Headstone',
    image: 'headstone_25.svg',
    studioRender: 'cross.webp',
    studioDescription: laserEtchedHeadstoneDescription,
  },
];

export function featuredHeadstoneShapeHref(productId: string, shapeId: string) {
  return `${getDesignerProductStepHref('select-shape', productId)}?shapeId=${shapeId}`;
}
