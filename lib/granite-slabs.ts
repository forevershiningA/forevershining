import { LASER_ETCHED_BLACK_GRANITE_TEXTURE } from './headstone-constants';
import names from './granite-slab-names.json';
import { GRANITE_TILE_SIZE_M } from './granite-material';

const slabPath = '/textures/forever/slabs/';
const swatches = new Map(
  names.map((name) => ['/textures/forever/l/' + name + '.webp', name] as const),
);

// Resolve only at render time. Saved designs keep their catalogue URLs.
export function graniteRenderUrl(
  url: string,
  compact = typeof window === 'undefined' ||
    window.matchMedia('(max-width: 900px), (pointer: coarse)').matches,
  studio = false,
) {
  if (!studio && url === LASER_ETCHED_BLACK_GRANITE_TEXTURE) return url;
  const name = swatches.get(url);
  return name ? slabPath + name + (compact ? '-2048.webp' : '-4096.webp') : url;
}

export function graniteRepeat(url: string, metres: number) {
  return surfaceRepeat(metres, graniteTileSize(url));
}
export const GRANITE_SLAB_SIZE_M = 8 * GRANITE_TILE_SIZE_M;
export function graniteTileSize(url: string) {
  return url.startsWith(slabPath) ? GRANITE_SLAB_SIZE_M : GRANITE_TILE_SIZE_M;
}
export function graniteDetailUrl(url: string) {
  if (!url.startsWith(slabPath)) return undefined;
  return url.replace(/-(2048|4096)\.webp$/, '-detail.webp');
}
export function surfaceRepeat(length: number, tile: number) {
  const repeat = length / tile;
  return tile === GRANITE_SLAB_SIZE_M ? repeat : Math.max(1, repeat);
}
