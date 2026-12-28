import { readdirSync } from 'node:fs';
import sharp from 'sharp';
import stones from '../../lib/granite-slab-names.json';
import { expect, it } from 'vitest';
import {
  graniteDetailUrl,
  graniteTileSize,
  surfaceRepeat,
  graniteRenderUrl,
  graniteRepeat,
} from '../../lib/granite-slabs';

it.each(stones)('preserves physical grain scale for %s', (name) => {
  const url = '/textures/forever/l/' + name + '.webp';
  for (const compact of [true, false]) {
    const path = graniteRenderUrl(url, compact, true);
    expect(path).toBe(
      '/textures/forever/slabs/' +
        name +
        '-' +
        (compact ? 2048 : 4096) +
        '.webp',
    );
    expect(graniteDetailUrl(path)).toBe(
      '/textures/forever/slabs/' + name + '-detail.webp',
    );
    expect(surfaceRepeat(0.6, graniteTileSize(path))).toBeCloseTo(0.6 / 2.8);
    expect(graniteRepeat(path, 2.45)).toBeCloseTo(0.875);
    expect(graniteRepeat(path, 0.07)).toBeCloseTo(0.025);
  }
});
it('keeps laser granite and other swatches unchanged', () => {
  for (const url of [
    '/textures/forever/l/Glory-Black-2.webp',
    '/other/G439.webp',
  ]) {
    expect(graniteDetailUrl(url)).toBeUndefined();
    expect(graniteRenderUrl(url, false)).toBe(url);
    expect(graniteRepeat(url, 0.07)).toBe(1);
    expect(graniteRepeat(url, 2.45)).toBeCloseTo(7);
  }
});

it.each(stones)(
  'ships both colour resolutions and the detail map for %s',
  async (name) => {
    const url = '/textures/forever/l/' + name + '.webp';
    const large = graniteRenderUrl(url, false, true);
    for (const [file, size] of [
      [large, 4096],
      [graniteRenderUrl(url, true, true), 2048],
      [graniteDetailUrl(large), 1024],
    ] as const) {
      const metadata = await sharp('public' + file).metadata();
      expect(metadata).toMatchObject({
        width: size,
        height: size,
        format: 'webp',
      });
    }
  },
);

it('covers every named stone swatch in the Forever catalogue', () => {
  const names = readdirSync('public/textures/forever/l')
    .filter((file) => /^[A-Z].*\.webp$/.test(file))
    .map((file) => file.slice(0, -5));
  expect([...stones].sort()).toEqual(names.sort());
});
