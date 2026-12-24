import { expect, it } from 'vitest';
import { getPublishedDesigns } from '#/lib/design-publication';
import { getDesignPresentation } from '#/lib/design-presentation';
import { getDesignFromSlug } from '#/lib/saved-designs-data';
import { getMemorialTypePageData } from '#/lib/memorial-product-pages';

it('lists only editable designs with an unambiguous detail route', () => {
  const designs = getPublishedDesigns();
  expect(designs.length).toBeGreaterThan(0);
  const failures = designs.filter(
    (design) =>
      getDesignPresentation(design).personalization.state !== 'available' ||
      getDesignFromSlug(design.slug, design)?.id !== design.id,
  );
  expect(failures.map((design) => design.id)).toEqual([]);
});

it('describes engraving separately from laser etching', () => {
  const { products } = getMemorialTypePageData('full-monuments');
  const description = products.find(
    (product) => product.id === '101',
  )?.description;
  expect(description).toMatch(/engraved lettering/i);
  expect(description).not.toMatch(/laser/i);
});
