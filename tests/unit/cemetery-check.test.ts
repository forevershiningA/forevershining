import { expect, it } from 'vitest';
import {
  cemeteries,
  cemeteryRange,
  checkSelection,
  compatible,
  matchesCemeteryQuery,
} from '../../lib/cemetery-check';
import { useHeadstoneStore } from '../../lib/headstone-store';
import {
  captureDesignSnapshot,
  applyDesignSnapshot,
} from '../../lib/project-serializer';

it('intersects cemetery and product ranges without changing free designs', () => {
  expect(cemeteryRange(undefined, true, 40, 1200, 100, 800)).toBeUndefined();
  expect(cemeteryRange(609, true, 40, 1200, 100, 800)).toEqual({
    min: 100,
    max: 609,
  });
  expect(cemeteryRange(609, true, 40, 1200, 100, 550)).toEqual({
    min: 100,
    max: 550,
  });
  expect(cemeteryRange(380, false, 40, 1200, 100, 800)).toEqual({
    min: 380,
    max: 380,
  });
  expect(cemeteryRange(380, false, 40, 1200, 400, 800)).toBeNull();
});

it('uses unique cemetery links and resolves each published preset', () => {
  expect(new Set(cemeteries.map((c) => c.id)).size).toBe(cemeteries.length);
  for (const cemetery of cemeteries) {
    expect(new URL(cemetery.source).protocol).toBe('https:');
    for (const size of cemetery.sizes) {
      if (!size.dimensions) {
        expect(size.presetId).toBeUndefined();
        continue;
      }
      const d = size.dimensions;
      const result = checkSelection(
        { id: cemetery.id, preset: size.presetId },
        d.product === 'upright' ? '124' : '5',
        true,
        d.widthMm,
        d.heightMm,
        d.thicknessMm ?? 0,
      );
      expect(result.limits).toBe(d);
      expect(result.mismatch).toBe(false);
    }
  }
});

it('shares size presets across materials within the same memorial category', () => {
  for (const id of ['5', '30', '32', '34', '52']) {
    expect(compatible('bronze-plaque', id)).toBe(true);
    expect(compatible('plaque', id)).toBe(true);
    expect(compatible('upright', id)).toBe(false);
  }
  for (const id of ['1', '4', '22', '23', '124']) {
    expect(compatible('upright', id)).toBe(true);
    expect(compatible('bronze-plaque', id)).toBe(false);
  }
  for (const id of ['8', '9', '100', '2350', 'unknown']) {
    expect(compatible('plaque', id)).toBe(false);
    expect(compatible('upright', id)).toBe(false);
  }
});

it('applies catalogue dimensions and section limits across materials', () => {
  const perth = { id: 'pinnaroo-valley', preset: 'large-bronze' };
  expect(checkSelection(perth, '34', true, 300, 200, 0).fit).toMatchObject({
    widthMm: 560,
    heightMm: 305,
  });
  expect(checkSelection(perth, '5', true, 560, 305, 0).status).toBe(
    'Matches catalogue size',
  );
  expect(
    checkSelection(
      { id: 'forest-hill-madison', preset: 'forest-rest' },
      '34',
      true,
      780,
      350,
      0,
    ).fit,
  ).toMatchObject({ widthMm: 762, heightMm: 304 });
  expect(
    checkSelection(
      { id: 'beechmount', preset: 'child-bronze' },
      '5',
      true,
      700,
      400,
      0,
    ).fit?.widthMm,
  ).toBe(609);
  expect(
    checkSelection({ id: 'enfield' }, '34', true, 700, 400, 0).limits,
  ).toBeUndefined();
});

const adult = { id: 'mount-pleasant', preset: 'adult-marker' };
it('leaves a free design unconstrained', () => {
  for (const selection of [
    null,
    undefined,
    { id: 'arlington' },
    { id: 'missing' },
    adult,
  ]) {
    expect(
      checkSelection(selection, '124', true, 700, 600, 300).limits,
    ).toBeUndefined();
  }
});
it('only reduces oversized axes and respects the whole mm ceiling', () => {
  const check = (w: number) => checkSelection(adult, '34', true, w, 400, 0);
  expect(check(609).mismatch).toBe(false);
  expect(check(610).fit).toMatchObject({ widthMm: 609, heightMm: 400 });
  expect(check(610).mismatch).toBe(true);
});
it('checks depth only for upright monuments', () => {
  const lot = { id: 'green-wood', preset: 'lot-37830' };
  expect(checkSelection(lot, '124', true, 500, 500, 260).fit?.thicknessMm).toBe(
    254,
  );
  expect(checkSelection(lot, '124', false, 500, 500, 260).fit).toBeUndefined();
});
it('distinguishes smaller catalogue variants from maximums', () => {
  const s = { id: 'springvale', preset: 'standard-bronze' };
  expect(checkSelection(s, '5', true, 360, 280, 0).status).toBe(
    'Different from catalogue size',
  );
  expect(checkSelection(s, '34', true, 380, 280, 0).mismatch).toBe(false);
});
it('restores a saved selection, clears it for legacy projects and on reset', async () => {
  useHeadstoneStore.setState({ cemeterySelection: adult });
  const snapshot = captureDesignSnapshot();
  useHeadstoneStore.getState().resetDesign();
  expect(useHeadstoneStore.getState().cemeterySelection).toBeNull();
  await applyDesignSnapshot(snapshot);
  expect(useHeadstoneStore.getState().cemeterySelection).toEqual(adult);
  await applyDesignSnapshot({ ...snapshot, cemeterySelection: undefined });
  expect(useHeadstoneStore.getState().cemeterySelection).toBeNull();
});

it('matches multi-word cemetery queries and curly apostrophes consistently', () => {
  expect(
    matchesCemeteryQuery(
      "queen's calgary",
      'Queen’s Park Cemetery',
      'Calgary, Alberta',
    ),
  ).toBe(true);
  expect(
    matchesCemeteryQuery(
      'madison forest',
      'Forest Hill Cemetery',
      'Madison, Wisconsin',
    ),
  ).toBe(true);
  expect(
    matchesCemeteryQuery(
      'perth, wa',
      'Pinnaroo Valley Memorial Park',
      'Perth, Western Australia',
    ),
  ).toBe(false);
  expect(
    matchesCemeteryQuery(
      'perth, australia',
      'Pinnaroo Valley Memorial Park',
      'Perth, Western Australia',
    ),
  ).toBe(true);
  expect(matchesCemeteryQuery('   ', 'Any Cemetery', 'Anywhere')).toBe(true);
});
