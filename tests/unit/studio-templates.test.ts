import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getDesignTemplates } from '#/lib/designer-templates';
import { studioProducts, studioPath, studioShape } from '#/lib/studio-products';

describe('product template galleries', () => {
  it('offers Rose Garden Heart only on the laser-etched heart', () => {
    const heart = '/shapes/headstones/headstone_27.svg';
    const id = 'rose-garden-heart';
    const sample = getDesignTemplates(false, true, '4', heart).find(
      (t) => t.id === id,
    )!;
    expect(sample.id).toBe(id);
    expect(sample.lines.map(([field]) => field)).toEqual([
      'tribute',
      'name',
      'dates',
      'epitaph',
    ]);
    expect(
      existsSync(
        'public/images/template-previews/studio/heart/' + id + '.webp',
      ),
    ).toBe(true);
    for (const item of sample.artwork ?? [])
      expect(existsSync('public' + item.path), item.path).toBe(true);
    for (const templates of [
      getDesignTemplates(false, true, '4', '/shapes/headstones/serpentine.svg'),
      getDesignTemplates(false, true, '124', heart),
      getDesignTemplates(false, true, '22', heart),
    ]) {
      expect(templates.some((t) => t.id === id)).toBe(false);
    }
  });

  for (const [id, { prefix, shapes }] of Object.entries(studioProducts)) {
    it(
      prefix + ' has twelve usable layouts and previews per supported shape',
      () => {
        const plaque = ['5', '9', '30', '32', '34', '52', '135'].includes(id);
        for (const shape of shapes) {
          const url =
            shape === 'cat_bowl'
              ? '/shapes/headstones/pet_bowl_outline.svg?petRock=cat'
              : '/shapes/headstones/' + shape + '.svg';
          expect(studioShape(id, url)).toBe(shape);
          const templates = getDesignTemplates(plaque, id !== '52', id, url);
          expect(templates).toHaveLength(12);
          expect(new Set(templates.map((t) => t.id)).size).toBe(12);
          expect(templates.some((t) => t.photos.length)).toBe(id !== '52');
          for (const template of templates) {
            const path =
              'public/images/template-previews/' +
              studioPath(id, shape, template.id) +
              '.webp';
            expect(existsSync(path), path).toBe(true);
            for (const [field, x, y, size] of template.lines) {
              expect(
                template.sampleText?.[field],
                template.name + ' ' + field,
              ).toBeTruthy();
              expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThan(0.5);
              expect(size).toBeGreaterThan(0);
            }
            for (const item of template.artwork ?? [])
              expect(existsSync('public' + item.path), item.path).toBe(true);
          }
        }
      },
    );
  }
  it('does not propagate pet names and materials to other galleries', () => {
    const first = (id: string) => getDesignTemplates(false, true, id)[0];
    expect(first('8').sampleText?.name).toBe('Charlie');
    expect(first('1').lettering?.font).toMatch(/Stencil/);
    expect(first('101').lettering?.color).toBe('#d8b058');
    expect(first('100').sampleText?.name).toBe('Alex Morgan');
    expect(first('100').lettering?.color).toBe('#eeeeee');
  });
});
