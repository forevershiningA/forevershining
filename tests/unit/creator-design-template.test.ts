import { expect, it } from 'vitest';
import { createPublicCreatorDesignTemplate } from '../../lib/creator-design-template';

it('preserves catalog components and motif placement without private project content', () => {
  const motifId = 'motif-butterfly';
  const template = createPublicCreatorDesignTemplate({
    productId: '124',
    shapeUrl: '/shapes/headstones/serpentine.svg',
    headstoneMaterialUrl: '/textures/forever/l/Blue-Pearl.webp',
    baseMaterialUrl: 'https://example.test/private.jpg',
    selectedMotifs: [
      {
        id: motifId,
        svgPath: '/shapes/motifs/butterfly_020.svg',
        color: '#c99d44',
      },
      { id: 'uploaded', svgPath: '/uploads/private.svg', color: '#000' },
    ],
    motifOffsets: {
      [motifId]: {
        xPos: 0,
        yPos: -27.1676,
        heightMm: 260,
        scale: 1,
        rotationZ: 0,
        coordinateSpace: 'offset',
      },
    },
    selectedImages: [{ imageUrl: '/uploads/private.jpg' }],
    inscriptions: [{ text: 'Private inscription' }],
    metadata: { currentProjectId: 'private', screenshot: 'private' },
  });
  expect(template?.headstoneMaterialUrl).toBe(
    '/textures/forever/l/Blue-Pearl.webp',
  );
  expect(template?.selectedMotifs?.map(({ id }) => id)).toEqual([motifId]);
  expect(template?.motifOffsets?.[motifId]?.yPos).toBe(-27.1676);
  expect(JSON.stringify(template)).not.toContain('private');
  expect(template).not.toHaveProperty('metadata');
  expect(template).not.toHaveProperty('inscriptions');
  expect(template).not.toHaveProperty('selectedImages');
});
