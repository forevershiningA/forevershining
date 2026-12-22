import { beforeEach, expect, test, vi } from 'vitest';
import {
  createPediment,
  resolveConstruction,
  isConstructionDesign,
  pedimentUrl,
} from '#/lib/monument-construction';
import { useHeadstoneStore } from '#/lib/headstone-store';
import {
  applyDesignSnapshot,
  captureDesignSnapshot,
} from '#/lib/project-serializer';
import type { CatalogData } from '#/lib/xml-parser';

vi.mock('server-only', () => ({}));
const initial = useHeadstoneStore.getInitialState();
beforeEach(() => {
  useHeadstoneStore.setState(initial, true);
});

test.each(['100', '101'])(
  'resolves %s and round-trips the editable dimensions',
  async (productId) => {
    const version = createPediment();
    const { parts, faces, patch } = resolveConstruction(productId, version);
    expect(parts).toHaveLength(10);
    expect(new Set(faces.map((f) => f.id)).size).toBe(3);
    expect(patch).toMatchObject({
      widthMm: 595,
      heightMm: 1000,
      baseHeightMm: 100,
      ledgerWidthMm: 795,
      ledgerDepthMm: 2090,
      kerbDepthMm: 2435,
    });
    useHeadstoneStore.setState({
      productId,
      productConfigurationReadyId: productId,
      catalog: {
        product: { id: productId, shapes: [] },
      } as unknown as CatalogData,
    });
    const state = useHeadstoneStore.getState();
    const legacy = captureDesignSnapshot();
    state.setConstruction(
      createPediment({ ...version.dimensionsMm, width: 995 }),
    );
    useHeadstoneStore.setState({
      selectedAdditions: ['K2213-1'],
      additionOffsets: {
        'K2213-1': {
          targetSurface: 'ledger',
          scale: 1,
          xPos: 0,
          yPos: 0,
          rotationZ: 0,
        },
      },
    });
    const saved = captureDesignSnapshot();
    expect(saved).toMatchObject({
      widthMm: 695,
      ledgerWidthMm: 895,
      shapeUrl: pedimentUrl,
    });
    state.setShapeUrl('/shapes/headstones/square.svg');
    expect(useHeadstoneStore.getState().construction).toBeNull();
    await applyDesignSnapshot({ ...saved, ledgerDepthMm: 999 });
    expect(captureDesignSnapshot()).toEqual(saved);
    await applyDesignSnapshot(legacy);
    expect(captureDesignSnapshot()).toEqual(legacy);
    expect(isConstructionDesign(legacy)).toBe(false);
  },
);
test('stale selection cannot apply a shape while loading a different catalogue', () => {
  useHeadstoneStore.setState({
    productId: '100',
    productConfigurationReadyId: '101',
  });
  useHeadstoneStore.getState().setConstruction(createPediment());
  expect(useHeadstoneStore.getState().construction).toBeNull();
});
test('rejects incompatible, corrupt or missing construction data', async () => {
  const spec = createPediment();
  for (const id of ['103', '124', null])
    expect(() => resolveConstruction(id, spec)).toThrow();
  for (const width of [-1, NaN, 9999, 1000.5])
    expect(() =>
      resolveConstruction(
        '100',
        createPediment({ ...spec.dimensionsMm, width }),
      ),
    ).toThrow();
  await expect(
    applyDesignSnapshot({ productId: '100', shapeUrl: pedimentUrl }),
  ).rejects.toThrow();
  await expect(
    applyDesignSnapshot({
      productId: '101',
      construction: JSON.parse('{"revision":2,"id":"pediment-single"}'),
    }),
  ).rejects.toThrow();
});

vi.mock('#/lib/catalog-db', () => ({ catalog: {} }));
test.each(['100', '101'])(
  'catalogue and order agree on all seven lines for %s',
  async (productId) => {
    const { calculateAuthoritativeQuote } = await import(
      '#/lib/server/design-pricing'
    );
    const { parseCatalogXML } = await import('#/lib/xml-parser');
    const { getCatalogData } = await import('#/lib/server/xml-data');
    const { calculateEstimatedDesignPricing } = await import(
      '#/lib/estimated-design-pricing'
    );
    const construction = createPediment();
    const snapshot = {
      ...captureDesignSnapshot(),
      productId,
      construction,
      shapeUrl: pedimentUrl,
      showBase: false,
      widthMm: 1,
      baseWidthMm: 1,
    };
    const confirmed = await calculateAuthoritativeQuote(snapshot);
    expect(confirmed.breakdown).toMatchObject({
      headstonePrice: 3532.65,
      basePrice: 767.62,
      ledgerPrice: 593.13,
      kerbsetPrice: 636.75,
      leftPillarPrice: 2591.79,
      rightPillarPrice: 2591.79,
      pedimentPrice: 767.62,
      subtotal: 11481.35,
    });
    const catalog = await parseCatalogXML(
      (await getCatalogData(productId))!,
      productId,
    );
    const estimate = calculateEstimatedDesignPricing({
      ...initial,
      productId,
      catalog,
      ...resolveConstruction(productId, construction).patch,
    });
    expect(confirmed.totalCents).toBe(1262949);
    expect(estimate.totalCents).toBe(confirmed.totalCents);
    const { buildPdfQuoteFromProject } = await import('#/lib/design-quote');
    const pdf = buildPdfQuoteFromProject(
      { designState: resolveConstruction(productId, construction).patch },
      estimate,
    );
    expect(pdf.items.map((item) => item.label)).toEqual(
      expect.arrayContaining(['Left pillar', 'Right pillar', 'Pediment']),
    );
    expect(pdf.items.reduce((sum, item) => sum + item.amount, 0)).toBeCloseTo(
      pdf.subtotal,
      2,
    );
    expect(pdf.total).toBe(12629.49);
    const wider = await calculateAuthoritativeQuote({
      ...snapshot,
      construction: createPediment({
        ...construction.dimensionsMm,
        width: 995,
      }),
    });
    expect(wider.breakdown.ledgerPrice).toBe(636.75);
    expect(wider.breakdown.kerbsetPrice).toBeGreaterThan(636.75);
    expect(wider.breakdown.pedimentPrice).toBeGreaterThan(767.62);
    expect(wider.breakdown.leftPillarPrice).toBe(2591.79);
    const taller = await calculateAuthoritativeQuote({
      ...snapshot,
      construction: createPediment({
        ...construction.dimensionsMm,
        height: 1700,
      }),
    });
    expect(taller.breakdown.leftPillarPrice).toBeGreaterThan(2591.79);
    expect(taller.breakdown.pedimentPrice).toBe(767.62);
    await expect(
      calculateAuthoritativeQuote({ ...snapshot, construction: undefined }),
    ).rejects.toThrow('Missing construction data');
  },
  30000,
);
test.each(['100', '101'])(
  'Twin Gable pricing and side assignments survive restore for %s',
  async (productId) => {
    const { createTwin, twinUrl } = await import('#/lib/monument-construction');
    const { selectTwinSide } = await import('#/lib/headstone-store');
    const { parseCatalogXML } = await import('#/lib/xml-parser');
    const { getCatalogData } = await import('#/lib/server/xml-data');
    const { calculateAuthoritativeQuote } = await import(
      '#/lib/server/design-pricing'
    );

    const catalog = await parseCatalogXML(
      (await getCatalogData(productId))!,
      productId,
    );
    useHeadstoneStore.setState({
      productId,
      productConfigurationReadyId: productId,
      catalog,
    });
    const store = useHeadstoneStore.getState();
    store.setConstruction(createTwin());
    const snapshot = captureDesignSnapshot();
    expect(snapshot.shapeUrl).toBe(twinUrl);
    const { calculateEstimatedDesignPricing } = await import(
      '#/lib/estimated-design-pricing'
    );
    const { buildPdfQuoteFromProject } = await import('#/lib/design-quote');
    for (const dimensionsMm of [
      { width: 2500, length: 2200, height: 2400 },
      createTwin().dimensionsMm,
      { width: 3000, length: 2800, height: 2900 },
    ]) {
      const construction = { ...createTwin(), dimensionsMm };
      const { patch, faces } = resolveConstruction(productId, construction);
      expect(new Set(faces.map((f) => f.id)).size).toBe(5);
      const confirmed = await calculateAuthoritativeQuote({
        ...snapshot,
        construction,
      });
      const estimate = calculateEstimatedDesignPricing({
        ...useHeadstoneStore.getState(),
        ...patch,
      });
      expect(estimate.totalCents).toBe(confirmed.totalCents);
      const pdf = buildPdfQuoteFromProject({ designState: patch }, estimate);
      expect(pdf.total).toBe(confirmed.totalCents / 100);
      expect(pdf.items.reduce((s, item) => s + item.amount, 0)).toBeCloseTo(
        pdf.subtotal,
        2,
      );
      const b = confirmed.breakdown;
      if (dimensionsMm.width === 2700) {
        expect(b.subtotal).toBe(37614.95);
        expect(confirmed.totalCents).toBe(4137645);
      }
      expect(b.secondTabletPrice).toBe(b.headstonePrice);
      expect(b.secondLedgerPrice).toBe(b.ledgerPrice);
      const base = (width: number) =>
        Math.round((294 + 0.34 * (width - 300)) * 1.283 * 100) / 100;
      expect(b.basePrice).toBe(base(dimensionsMm.width - 60 + 460));
      expect(b.kerbsetPrice).toBe(base(dimensionsMm.width));
      expect(b.roofPrice).toBeCloseTo(
        [
          dimensionsMm.width - 60 + 640,
          dimensionsMm.width - 260 + 75,
          dimensionsMm.width - 260 + 75,
          180 + 180,
          50 + 50,
          70 + 50,
          70 + 50,
          dimensionsMm.width / 2 - 130 + 540,
          dimensionsMm.width / 2 - 130 + 540,
        ].reduce((s, w) => s + base(w), 0),
        2,
      );
    }
    const { getDesignTemplates, applyDesignerTemplate } = await import(
      '#/lib/designer-templates'
    );
    const template = getDesignTemplates(false, true, productId, twinUrl).find(
      (t) => t.lines.some(([key]) => key === 'secondName'),
    )!;
    applyDesignerTemplate(template);
    const lines = useHeadstoneStore.getState().inscriptions;
    const second = lines.find((line) => line.id.includes(':secondName:'))!;
    expect(useHeadstoneStore.getState().construction?.rightItems).toContain(
      'text:' + second.id,
    );
    selectTwinSide('right');
    useHeadstoneStore.setState({ selectedAdditions: ['A'] });
    selectTwinSide('left');
    useHeadstoneStore.setState({ selectedAdditions: ['A', 'B'] });
    const current = useHeadstoneStore.getState().construction!;
    store.setConstruction({
      ...current,
      dimensionsMm: { ...current.dimensionsMm, width: 2800 },
    });
    const saved = captureDesignSnapshot();
    expect(saved.construction?.rightItems).toContain('addition:A');
    expect(saved.construction?.rightItems).not.toContain('addition:B');
    store.setConstruction(createPediment());
    await applyDesignSnapshot(saved);
    expect(captureDesignSnapshot()).toEqual(saved);
    expect(saved.widthMm).toBe(890);
    const first = lines.find((line) => line.id.includes(':name:'))!;
    store.setSelectedInscriptionId(second.id);
    expect(useHeadstoneStore.getState().construction?.activeSide).toBe('right');
    store.deleteInscription(second.id);
    const remaining = useHeadstoneStore.getState();
    expect(
      remaining.inscriptions.find((line) => line.id === first.id)?.text,
    ).toBe(first.text);
    expect(remaining.construction?.rightItems).not.toContain(
      'text:' + second.id,
    );
    store.setShapeUrl('/shapes/headstones/square.svg');
    expect(useHeadstoneStore.getState().construction).toBeNull();
  },
);
