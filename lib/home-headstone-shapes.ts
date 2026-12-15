import { getDesignerProductStepHref } from '#/lib/designer-product-routes';

const laserEtchedHeadstoneDescription =
  'Laser-Etched Black Granite Headstone - precise laser engraving of intricate images, motifs, logos and photographs on granite surfaces.';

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
      'Traditional Engraved Headstone - available in a range of durable natural stones and colours, with a finish made to last.',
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
