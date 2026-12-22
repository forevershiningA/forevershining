import { miniShapes } from './laser-template-layouts';

const traditional = Object.keys(miniShapes).map((file) =>
  file.replace('.svg', ''),
);
const plaques = [
  'landscape',
  'portrait',
  'oval_horizontal',
  'oval_vertical',
  'circle',
];
export const studioProducts: Record<
  string,
  { prefix: string; shapes: string[] }
> = {
  '1': { prefix: 'light-transmitting', shapes: traditional },
  '23': { prefix: 'light-reflective', shapes: traditional },
  '100': {
    prefix: 'laser-monument',
    shapes: [...traditional, 'pediment-single', 'twin-gable'],
  },
  '101': {
    prefix: 'traditional-monument',
    shapes: [...traditional, 'pediment-single', 'twin-gable'],
  },
  '103': { prefix: 'polish-monument', shapes: ['serpentine'] },
  '5': { prefix: 'bronze', shapes: plaques },
  '30': { prefix: 'granite-plaque', shapes: plaques },
  '32': { prefix: 'colour-plaque', shapes: plaques.slice(0, 2) },
  '34': { prefix: 'traditional-plaque', shapes: plaques },
  '52': { prefix: 'yag-plaque', shapes: plaques },
  '2350': { prefix: 'urn', shapes: ['heart', 'oval', 'rectangle', 'triangle'] },
  '8': { prefix: 'pet-mini', shapes: traditional },
  '9': { prefix: 'pet-plaque', shapes: plaques },
  '135': {
    prefix: 'pet-rock',
    shapes: [
      'pet_bone',
      'pet_paw',
      'pet_heart',
      'pet_bowl_outline',
      'cat_bowl',
      'portrait',
    ],
  },
};
export const isPet = (id?: string | null) =>
  id === '8' || id === '9' || id === '135';
export function studioShape(id: string, url?: string | null) {
  const product = studioProducts[id];
  if (!product) return;
  const file = url
    ?.split('/')
    .pop()
    ?.split('?')[0]
    .replace(/\.svg$/, '');
  if (id === '135' && url?.includes('petRock=cat')) return 'cat_bowl';
  if (!file || (file === 'square' && !product.shapes.includes(file)))
    return product.shapes[0];
  return product.shapes.includes(file) ? file : undefined;
}
export function studioPath(
  id: string,
  shape: string | undefined,
  template: string,
) {
  const { prefix, shapes } = studioProducts[id];
  return (
    'studio/' +
    prefix +
    '/' +
    (shape ?? shapes[0]) +
    '/' +
    prefix +
    '-' +
    template
  );
}
