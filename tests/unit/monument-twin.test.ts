import { expect, it } from 'vitest';
import {
  buildTwin,
  twinSize,
  tablets,
  newTwin,
  twinDraft,
} from '../../lib/monument-twin';

it('matches the assembled envelope and both inscription planes in mm', () => {
  const parts = buildTwin(twinSize);
  expect(Math.max(...parts.map((p) => p.x + p.w))).toBe(2700);
  expect(Math.max(...parts.map((p) => p.y + p.d))).toBe(2465);
  expect(Math.max(...parts.map((p) => p.z + p.h))).toBe(2633);
  expect(
    parts.filter((p) => p.face).map((p) => [p.x, p.y, p.z, p.w, p.d, p.h]),
  ).toEqual([
    [260, 2250, 680, 840, 75, 1125],
    [1600, 2250, 680, 840, 75, 1125],
  ]);
});
it('keeps face identities and separate text after resizing and reopening', () => {
  const draft = newTwin();
  draft.active = tablets[1];
  draft.faces[tablets[0]].name = 'Anna';
  draft.faces[tablets[1]].name = 'Adam';
  draft.dimensionsMm = { width: 2900, length: 2600, height: 2700 };
  const restored = twinDraft.parse(JSON.parse(JSON.stringify(draft)));
  expect(restored).toEqual(draft);
  restored.faces[restored.active].name = '';
  expect(restored.faces[tablets[0]].name).toBe('Anna');
  const faces = buildTwin(restored.dimensionsMm).filter((p) => p.face);
  expect(faces.map((p) => p.face)).toEqual(tablets);
  expect(faces[1].x - faces[0].x - faces[0].w).toBe(500);
  expect(
    twinDraft.safeParse({
      ...draft,
      faces: { [tablets[0]]: draft.faces[tablets[0]] },
    }).success,
  ).toBe(false);
});
