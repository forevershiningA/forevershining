import { expect, test } from 'vitest';
import { buildLP, original, structuralVolume } from '#/lib/monument-lp';
test('LP matches the assembled CAD solids', () => {
  const parts = buildLP(original);
  expect(parts).toHaveLength(13);
  expect(parts.find((p) => p.name === 'Cover slab')).toMatchObject({
    w: 795,
    d: 2090,
    h: 50,
    y: 45,
  });
  expect(parts.find((p) => p.name === 'Tablet')).toMatchObject({
    w: 595,
    d: 50,
    h: 1000,
    z: 400,
  });
  expect(structuralVolume(parts)).toBeCloseTo(
    (2 * (895 + 2235) * 100 * 300 +
      795 * 2090 * 50 +
      895 * 300 * 100 +
      595 * 50 * 1000 +
      2 * 100 * 280 * 1000 +
      895 * 300 * 135) /
      1e9,
    8,
  );
});
test('LP parts stay within the footprint and do not intersect', () => {
  for (const width of [800, 895, 1200])
    for (const length of [2000, 2435, 2800])
      for (const height of [1300, 1600, 1900]) {
        const parts = buildLP({ width, length, height });
        for (const [i, p] of parts.entries()) {
          expect(
            p.x >= 0 &&
              p.y >= 0 &&
              p.z >= 0 &&
              p.x + p.w <= width &&
              p.y + p.d <= length &&
              p.z + p.h <= height,
          ).toBe(true);
          for (const q of parts.slice(i + 1)) {
            expect(
              p.x + p.w <= q.x ||
                q.x + q.w <= p.x ||
                p.y + p.d <= q.y ||
                q.y + q.d <= p.y ||
                p.z + p.h <= q.z ||
                q.z + q.h <= p.z,
              p.name + ' / ' + q.name,
            ).toBe(true);
          }
        }
      }
});

import { projectMessage } from '#/lib/custom-monument';
test('custom enquiry uses the selected technology and measured dimensions', () => {
  const params = new URLSearchParams(
    'project=pediment&style=100&width=995&height=1600&length=2435',
  );
  expect(projectMessage(params)).toContain('laser-etched');
  expect(projectMessage(params)).toContain('995 × 2435 × 1600');
  params.set('style', '101');
  expect(projectMessage(params)).toContain('traditional');
  params.set('style', '103');
  expect(projectMessage(params)).toBeUndefined();
});
