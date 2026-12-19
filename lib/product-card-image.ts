const studioProducts = new Set([
  '1',
  '4',
  '5',
  '8',
  '9',
  '22',
  '23',
  '32',
  '34',
  '52',
  '100',
  '101',
  '124',
  '135',
  '2350',
]);

export function getProductCardImage(id: string) {
  if (id === '30') return '/visuals/home-carousel/laser-plaque.webp';
  return studioProducts.has(id) ? `/visuals/home-styles/${id}.webp` : undefined;
}
