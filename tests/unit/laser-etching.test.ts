import { existsSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import {
  getDesignTemplates,
  applyDesignerTemplate,
  getAvailableTemplatePhotoSlots,
} from '#/lib/designer-templates';
import { useHeadstoneStore } from '#/lib/headstone-store';
import {
  applyDesignSnapshot,
  captureDesignSnapshot,
} from '#/lib/project-serializer';
import { calculateAuthoritativeImagePrice } from '#/lib/authoritative-image-pricing';

const layouts = getDesignTemplates(
  false,
  true,
  '4',
  '/shapes/headstones/serpentine.svg',
);
const heart = getDesignTemplates(
  false,
  true,
  '4',
  '/shapes/headstones/headstone_27.svg',
);

it('only adds the photographic layouts on the intended silhouettes', () => {
  expect(layouts.filter((t) => t.laserLayers).map((t) => t.id)).toEqual([
    'still-waters',
    'wings-of-peace',
  ]);
  expect(heart.filter((t) => t.laserLayers).map((t) => t.id)).toEqual([
    'rose-garden-premium',
  ]);
  for (const [shape, items] of [
    ['serpentine', layouts],
    ['heart', heart],
  ] as const) {
    for (const t of items.filter((t) => t.laserLayers)) {
      expect(
        existsSync(
          'public/images/template-previews/studio/' +
            shape +
            '/' +
            t.id +
            '.webp',
        ),
      ).toBe(true);
      for (const image of t.laserLayers!)
        expect(existsSync('public' + image.src)).toBe(true);
    }
  }
});

it('round trips the engraving, keeps uploads and removes only generated layers on template change', async () => {
  const initial = useHeadstoneStore.getState();
  const catalog = {
    product: {
      id: '4',
      name: 'Laser Etched Black Granite Headstone',
      type: 'headstone',
      laser: '1',
      additions: [{ type: 'image' }],
    },
  } as NonNullable<typeof initial.catalog>;
  try {
    useHeadstoneStore.setState({
      productId: '4',
      catalog,
      shapeUrl: '/shapes/headstones/serpentine.svg',
      widthMm: 600,
      heightMm: 600,
      calculateImageCost: vi.fn(),
      calculateInscriptionCost: vi.fn(),
      calculateMotifCost: vi.fn(),
    });
    applyDesignerTemplate(layouts[0]);
    const state = useHeadstoneStore.getState();
    expect(state.selectedImages).toHaveLength(1);
    expect(state.selectedImages[0]).toMatchObject({
      typeId: 21,
      colorMode: 'bw',
      laserEffect: 'landscape',
      widthMm: 576,
      heightMm: 234,
    });
    expect(
      getAvailableTemplatePhotoSlots(
        state.inscriptions,
        catalog,
        state.selectedImages,
        state.shapeUrl,
      ),
    ).toHaveLength(1);
    expect(
      calculateAuthoritativeImagePrice(state.selectedImages, {
        '21': {
          id: '21',
          code: 'Granite-Image',
          name: 'Granite Image',
          type: 'image',
          priceModel: {
            code: 'Granite Image',
            name: 'Granite Image',
            currency: 'Dollars',
            quantityType: 'Units',
            prices: [],
          },
        },
      }),
    ).toBe(0);
    state.setWidthMm(500);
    state.setHeightMm(800);
    expect(useHeadstoneStore.getState().selectedImages[0]).toMatchObject({
      widthMm: 480,
      heightMm: 312,
    });
    state.setWidthMm(600);
    state.setHeightMm(600);
    const photo = {
      ...state.selectedImages[0],
      id: 'template-photo-0-test',
      imageUrl: '/uploads/test.png',
      laserEffect: 'portrait' as const,
    };
    useHeadstoneStore.setState({
      selectedImages: [
        { ...state.selectedImages[0], laserIntensity: 0.38 },
        photo,
      ],
    });
    const snapshot = JSON.parse(JSON.stringify(captureDesignSnapshot()));
    useHeadstoneStore.setState({ selectedImages: [] });
    await applyDesignSnapshot(snapshot);
    expect(useHeadstoneStore.getState().selectedImages).toEqual(
      snapshot.selectedImages,
    );
    applyDesignerTemplate(layouts[1]);
    expect(
      useHeadstoneStore.getState().selectedImages.map((i) => i.imageUrl),
    ).toEqual([
      photo.imageUrl,
      '/jpg/backgrounds/forever/l/7.jpg',
      '/additions/2225/_2225.webp',
    ]);
    applyDesignerTemplate(layouts.find((t) => t.id === 'one-person')!);
    expect(useHeadstoneStore.getState().selectedImages).toEqual([photo]);
  } finally {
    useHeadstoneStore.setState(initial, true);
  }
});

it('offers every compatible laser layout once before choosing a shape', () => {
  const expected = new Set([...layouts, ...heart].map((t) => t.id));
  for (const shape of [
    null,
    'serpentine.svg',
    'headstone_27.svg',
    'headstone_46.svg',
    'square.svg',
  ]) {
    const ids = getDesignTemplates(
      false,
      true,
      '4',
      shape && '/shapes/headstones/' + shape,
      true,
    ).map((t) => t.id);
    expect(new Set(ids)).toEqual(expected);
    expect(ids).toHaveLength(expected.size);
  }
});
