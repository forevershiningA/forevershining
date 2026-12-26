'use client';

import {
  architecturalItems,
  constructionName,
  resolveConstruction,
} from '#/lib/monument-construction';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import OverlayPortal from '#/components/shared/OverlayPortal';

import { useHeadstoneStore } from '#/lib/headstone-store';
import { data } from '#/app/_internal/_data';
import { getAdditionPricing } from '#/lib/addition-pricing';
import {
  constructionTotals,
  calculateCheckPriceInscriptionPrice,
  calculateCheckPriceMotifPrice,
  calculateCheckPriceQuote,
} from '#/lib/check-price-calculations';
import {
  calculateImagePrice,
  fetchImagePricing,
  type ImagePricingMap,
} from '#/lib/image-pricing';
import { getImageSizeOption } from '#/lib/image-size-config';
import { EMBLEM_SIZES } from '#/app/_internal/_emblems-loader';
import type { CatalogData } from '#/lib/xml-parser';
import {
  getCheckPriceMaterialName,
  getShapeNameFromUrl,
  isStainlessSteelHeadstoneProduct,
  loadCatalogForProduct,
} from '#/lib/check-price-utils';
import {
  formatDimensionPair,
  formatDimensionTriplet,
  formatImperialFractionFromMm,
} from '#/lib/unit-system';
import { useUnitSystem } from '#/lib/use-unit-system';
import { getFixingTypeLabel } from '#/lib/fixing-type';
import { formatAudPrice } from '#/lib/currency';
import { useCurrency } from '#/lib/use-currency';
import { useDesignerSceneVisible } from '#/lib/designer-scene-visible';
import {
  ArrowLeftIcon,
  CloudArrowUpIcon,
  PhotoIcon,
  Square3Stack3DIcon,
  LanguageIcon,
  SparklesIcon,
  CubeIcon,
  PlusCircleIcon,
} from '@heroicons/react/24/outline';

function quoteIcon(id: string) {
  if (id.startsWith('image-')) return PhotoIcon;
  if (id.startsWith('inscription-')) return LanguageIcon;
  if (id.startsWith('motif-') || id.startsWith('emblem-')) return SparklesIcon;
  if (id.startsWith('addition-')) return PlusCircleIcon;
  return id === 'product' ? CubeIcon : Square3Stack3DIcon;
}

type QuoteRow = {
  id: string;
  title: string;
  details: string[];
  qty: number | string;
  unitPrice: number | null;
  total: number | null;
};

export default function CheckPricePanel() {
  const catalog = useHeadstoneStore((s) => s.catalog);
  const widthMm = useHeadstoneStore((s) => s.widthMm);
  const heightMm = useHeadstoneStore((s) => s.heightMm);
  const construction = useHeadstoneStore((s) => s.construction);
  const shapeUrl = useHeadstoneStore((s) => s.shapeUrl);
  const headstoneMaterialUrl = useHeadstoneStore((s) => s.headstoneMaterialUrl);
  const baseMaterialUrl = useHeadstoneStore((s) => s.baseMaterialUrl);
  const kerbsetMaterialUrl = useHeadstoneStore((s) => s.kerbsetMaterialUrl);
  const baseWidthMm = useHeadstoneStore((s) => s.baseWidthMm);
  const baseHeightMm = useHeadstoneStore((s) => s.baseHeightMm);
  const baseThickness = useHeadstoneStore((s) => s.baseThickness);
  const uprightThickness = useHeadstoneStore((s) => s.uprightThickness);
  const inscriptions = useHeadstoneStore((s) => s.inscriptions);
  const selectedMotifs = useHeadstoneStore((s) => s.selectedMotifs);
  const motifOffsets = useHeadstoneStore((s) => s.motifOffsets);
  const motifPriceModel = useHeadstoneStore((s) => s.motifPriceModel);
  const selectedImages = useHeadstoneStore((s) => s.selectedImages);
  const selectedEmblems = useHeadstoneStore((s) => s.selectedEmblems);
  const emblemOffsets = useHeadstoneStore((s) => s.emblemOffsets);
  const selectedAdditions = useHeadstoneStore((s) => s.selectedAdditions);
  const additionOffsets = useHeadstoneStore((s) => s.additionOffsets);
  const showBase = useHeadstoneStore((s) => s.showBase);
  const showInscriptionColor = useHeadstoneStore((s) => s.showInscriptionColor);
  const inscriptionPriceModel = useHeadstoneStore(
    (s) => s.inscriptionPriceModel,
  );
  const baseOption = useHeadstoneStore((s) => s.baseOption);
  const baseLidFinish = useHeadstoneStore((s) => s.baseLidFinish);
  const activePanel = useHeadstoneStore((s) => s.activePanel);
  const setActivePanel = useHeadstoneStore((s) => s.setActivePanel);
  const productId = useHeadstoneStore((s) => s.productId);
  const borderName = useHeadstoneStore((s) => s.borderName);
  const fixingType = useHeadstoneStore((s) => s.fixingType);
  const fixedSizes = useHeadstoneStore((s) => s.fixedSizes);
  const unitSystem = useUnitSystem();
  const { currency, rates } = useCurrency();
  const formatMoney = useCallback(
    (value: number | null) =>
      typeof value === 'number'
        ? formatAudPrice(value, currency, rates)
        : 'To be confirmed',
    [currency, rates],
  );
  const fallbackProductId = useMemo(
    () => productId ?? data.products[0]?.id ?? null,
    [productId],
  );

  const [imagePricingData, setImagePricingData] =
    useState<ImagePricingMap | null>(null);
  const [imagePricingError, setImagePricingError] = useState(false);
  const [resolvedCatalog, setResolvedCatalog] = useState<CatalogData | null>(
    null,
  );
  const sceneVisible = useDesignerSceneVisible();
  const activeCatalog = catalog ?? resolvedCatalog;
  const isStainlessSteelHeadstone = isStainlessSteelHeadstoneProduct(
    productId,
    activeCatalog,
  );

  const isOpen = activePanel === 'checkprice';

  useEffect(() => {
    let cancelled = false;
    if (catalog) {
      setResolvedCatalog(catalog);
      return;
    }
    if (!fallbackProductId) {
      setResolvedCatalog(null);
      return;
    }

    loadCatalogForProduct(fallbackProductId).then((loadedCatalog) => {
      if (!cancelled && loadedCatalog) {
        setResolvedCatalog(loadedCatalog);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [catalog, fallbackProductId]);

  useEffect(() => {
    if (!isOpen || !selectedImages.length || imagePricingData) return;
    let cancelled = false;
    setImagePricingError(false);
    fetchImagePricing()
      .then((data) => {
        if (!cancelled) setImagePricingData(data);
      })
      .catch(() => {
        if (!cancelled) setImagePricingError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, selectedImages.length, imagePricingData]);

  const handleClose = useCallback(() => {
    setActivePanel(null);
  }, [setActivePanel]);

  const catalogShapeName = useMemo(
    () => getShapeNameFromUrl(shapeUrl),
    [shapeUrl],
  );

  // Find the currently selected shape in the catalog (matched by URL)
  const selectedShape = useMemo(() => {
    if (construction) {
      const { patch } = resolveConstruction(productId, construction);
      return {
        lid: {
          initWidth: patch.ledgerWidthMm,
          initHeight: patch.ledgerHeightMm,
          initDepth: patch.ledgerDepthMm,
        },
        kerb: {
          initWidth: patch.kerbWidthMm,
          initHeight: patch.kerbHeightMm,
          initDepth: patch.kerbDepthMm,
        },
      };
    }
    if (!activeCatalog || !shapeUrl) return null;
    return (
      activeCatalog.product.shapes.find((s) => s.url === shapeUrl) ??
      activeCatalog.product.shapes[0] ??
      null
    );
  }, [activeCatalog, shapeUrl, construction, productId]);

  // Whether this is a full-monument product (has ledger + kerbset components)
  const isUrnProduct =
    activeCatalog?.product.type === 'urn' || productId === '2350';
  const isFullMonument = activeCatalog?.product.type === 'full-monument';

  const quoteTotals = useMemo(
    () =>
      calculateCheckPriceQuote({
        productId,
        catalog: activeCatalog,
        construction,
        shapeUrl,
        widthMm,
        heightMm,
        uprightThickness,
        headstoneMaterialUrl,
        fixedSizes,
        showBase,
        baseWidthMm,
        baseHeightMm,
        baseThickness,
        borderName,
        showInscriptionColor,
        inscriptionPriceModel,
        inscriptions,
        motifPriceModel,
        selectedMotifs,
        motifOffsets,
        selectedAdditions,
        additionOffsets,
        selectedEmblemsCount: selectedEmblems.length,
        selectedImages,
        imagePricing: imagePricingData,
      }),
    [
      productId,
      activeCatalog,
      construction,
      shapeUrl,
      widthMm,
      heightMm,
      uprightThickness,
      headstoneMaterialUrl,
      fixedSizes,
      showBase,
      baseWidthMm,
      baseHeightMm,
      baseThickness,
      borderName,
      showInscriptionColor,
      inscriptionPriceModel,
      inscriptions,
      motifPriceModel,
      selectedMotifs,
      motifOffsets,
      selectedAdditions,
      additionOffsets,
      selectedEmblems.length,
      selectedImages,
      imagePricingData,
    ],
  );
  const {
    headstonePrice = 0,
    basePrice = 0,
    ledgerPrice = 0,
    kerbsetPrice = 0,
    borderPrice = 0,
  } = quoteTotals.breakdown;

  // Get addition details
  const additionItems = useMemo(() => {
    return selectedAdditions.map((addId) => {
      const pricing = getAdditionPricing(
        addId,
        additionOffsets?.[addId]?.sizeVariant,
      );
      return {
        id: addId,
        baseId: pricing.baseId,
        name: pricing.addition?.name || 'Addition',
        type: pricing.addition?.type || 'application',
        sizeVariant: pricing.variant,
        price: pricing.price,
      };
    });
  }, [selectedAdditions, additionOffsets]);

  const imageItems = useMemo(() => {
    if (!selectedImages.length) return [];

    return selectedImages.map((img) => {
      const product = imagePricingData?.[String(img.typeId)];
      const sizeOption = getImageSizeOption(img.typeId, img.sizeVariant);
      const fallbackWidth = Math.max(0, Math.round(img.widthMm || 0));
      const fallbackHeight = Math.max(0, Math.round(img.heightMm || 0));
      const widthMm = sizeOption?.width ?? fallbackWidth;
      const heightMm = sizeOption?.height ?? fallbackHeight;
      const sizeLabel = formatDimensionPair(widthMm, heightMm, unitSystem);
      const price = product
        ? calculateImagePrice(product, widthMm, heightMm, img.colorMode)
        : null;

      const colorDisplay =
        img.colorMode === 'bw'
          ? 'Black & White'
          : img.colorMode === 'sepia'
            ? 'Sepia'
            : 'Full Colour';

      return {
        id: img.id,
        baseName: img.typeName || product?.name || 'Image',
        sizeLabel,
        colorDisplay,
        price,
      };
    });
  }, [selectedImages, imagePricingData, unitSystem]);

  const totalPrice = quoteTotals.subtotal;
  const amounts = construction ? constructionTotals(totalPrice) : null;

  // Get detailed motif items
  const motifItems = useMemo(() => {
    return selectedMotifs.map((motif) => {
      const offset = motifOffsets[motif.id];
      const heightMm = offset?.heightMm ?? 100;
      const isStainlessSteelMotif = isStainlessSteelHeadstone;

      // Get color display name
      let colorDisplay = 'Standard';
      if (isStainlessSteelMotif) {
        colorDisplay = getCheckPriceMaterialName(headstoneMaterialUrl);
      } else if (motif.color === '#c99d44') {
        colorDisplay = 'Gold Gilding';
      } else if (motif.color === '#eeeeee') {
        colorDisplay = 'Silver Gilding';
      } else if (motif.color !== '#000000' && motif.color !== '#ffffff') {
        const colorName = data.colors.find((c) => c.hex === motif.color)?.name;
        colorDisplay = colorName ? `Paint Fill (${colorName})` : 'Paint Fill';
      }

      // Get motif file name
      const motifFileName =
        motif.svgPath.split('/').pop()?.replace('.svg', '') || 'unknown';

      const isLaser = activeCatalog?.product.laser === '1';
      const individualPrice = calculateCheckPriceMotifPrice({
        productId,
        isLaser,
        motifPriceModel,
        heightMm,
        color: motif.color,
      });

      return {
        id: motif.id,
        name: motifFileName,
        svgPath: motif.svgPath,
        heightMm,
        color: motif.color,
        colorDisplay,
        isStainlessSteelMotif,
        price: individualPrice,
      };
    });
  }, [
    selectedMotifs,
    motifOffsets,
    motifPriceModel,
    activeCatalog,
    isStainlessSteelHeadstone,
    headstoneMaterialUrl,
    productId,
  ]);

  // Get detailed inscription items
  const inscriptionItems = useMemo(() => {
    return inscriptions
      .filter((line) => line.text?.trim())
      .map((line) => {
        const colorName =
          data.colors.find((c) => c.hex === line.color)?.name || line.color;

        return {
          id: line.id,
          text: line.text,
          font: line.font,
          sizeMm: line.sizeMm,
          color: line.color,
          colorName,
          price: calculateCheckPriceInscriptionPrice({
            productId,
            showInscriptionColor,
            inscriptionPriceModel,
            inscription: line,
          }),
        };
      });
  }, [inscriptions, productId, showInscriptionColor, inscriptionPriceModel]);

  const emblemItems = useMemo(() => {
    return selectedEmblems.map((emblem) => {
      const offset = emblemOffsets[emblem.id];
      const sizeEntry = EMBLEM_SIZES.find(
        (size) => size.variant === (offset?.sizeVariant ?? 3),
      );
      const sizeMm = sizeEntry?.heightMm ?? 100;

      return {
        id: emblem.id,
        name: emblem.emblemId.replace(/^br/, '').replace(/-/g, ' '),
        widthMm: offset?.widthMm ?? sizeMm,
        heightMm: offset?.heightMm ?? sizeMm,
        price: 109,
      };
    });
  }, [selectedEmblems, emblemOffsets]);

  const shapeName = construction
    ? constructionName(construction)
    : catalogShapeName.replace(/^./, (c) => c.toUpperCase());
  const quoteRows = useMemo<QuoteRow[]>(() => {
    if (!activeCatalog) return [];

    const rows: QuoteRow[] = [
      {
        id: 'product',
        title: activeCatalog.product.name || 'Headstone',
        details: isUrnProduct
          ? [
              `Shape: ${shapeName}`,
              `Background: ${getCheckPriceMaterialName(headstoneMaterialUrl)}`,
            ]
          : [
              `${shapeName} · ${getCheckPriceMaterialName(headstoneMaterialUrl)}`,
              `${formatDimensionTriplet(widthMm, heightMm, uprightThickness, unitSystem)}`,
              ...(productId === '5'
                ? [`Fixing: ${getFixingTypeLabel(fixingType)}`]
                : []),
            ],
        qty: 1,
        unitPrice: headstonePrice,
        total: headstonePrice,
      },
    ];
    for (const [id, title] of architecturalItems) {
      const amount = quoteTotals.breakdown[id];
      if (amount)
        rows.push({
          id,
          title,
          details: [],
          qty: 1,
          unitPrice: amount,
          total: amount,
        });
    }

    if (borderPrice > 0) {
      rows.push({
        id: 'stainless-border',
        title: 'Stainless Steel Border',
        details: [],
        qty: 1,
        unitPrice: borderPrice,
        total: borderPrice,
      });
    }

    if (showBase && basePrice > 0) {
      const baseAddition = activeCatalog.product.additions.find(
        (addition) => addition.type === 'base',
      );
      rows.push({
        id: 'base',
        title: baseAddition?.name ?? 'Base',
        details: [
          `Rectangle · ${getCheckPriceMaterialName(baseMaterialUrl)}`,
          `${formatDimensionTriplet(baseWidthMm, baseHeightMm, baseThickness, unitSystem)}`,
          ...(baseOption === 'flower-pots'
            ? [
                `Flower Pots: ${baseLidFinish === 'black' ? 'Black Lid' : baseLidFinish === 'silver' ? 'Silver Lid' : 'Gold Lid'}`,
              ]
            : []),
        ],
        qty: 1,
        unitPrice: basePrice,
        total: basePrice,
      });
    }

    if (isFullMonument && ledgerPrice > 0) {
      const ledgerAddition = activeCatalog.product.additions.find(
        (addition) => addition.type === 'ledger',
      );
      rows.push({
        id: 'ledger',
        title: ledgerAddition?.name ?? 'Ledger',
        details: [
          `Rectangle · ${getCheckPriceMaterialName(kerbsetMaterialUrl)}`,
          `${formatDimensionTriplet(
            selectedShape?.lid?.initWidth ?? 0,
            selectedShape?.lid?.initHeight ?? 0,
            selectedShape?.lid?.initDepth ?? 0,
            unitSystem,
          )}`,
        ],
        qty: 1,
        unitPrice: ledgerPrice,
        total: ledgerPrice,
      });
    }

    if (isFullMonument && kerbsetPrice > 0) {
      const kerbsetAddition = activeCatalog.product.additions.find(
        (addition) => addition.type === 'kerbset',
      );
      rows.push({
        id: 'kerbset',
        title: kerbsetAddition?.name ?? 'Kerbset',
        details: [
          `Rectangle · ${getCheckPriceMaterialName(headstoneMaterialUrl)}`,
          `${formatDimensionTriplet(
            selectedShape?.kerb?.initWidth ?? 0,
            selectedShape?.kerb?.initHeight ?? 0,
            selectedShape?.kerb?.initDepth ?? 0,
            unitSystem,
          )}`,
        ],
        qty: 1,
        unitPrice: kerbsetPrice,
        total: kerbsetPrice,
      });
    }

    const inscriptionAddition = activeCatalog.product.additions.find(
      (addition) => addition.type === 'inscription',
    );
    inscriptionItems.forEach((item) => {
      const qty = Math.max(1, item.text.trim().length);
      rows.push({
        id: `inscription-${item.id}`,
        title: inscriptionAddition?.name ?? 'Inscription',
        details: [
          item.text,
          `${
            unitSystem === 'imperial'
              ? `${formatImperialFractionFromMm(item.sizeMm)} in`
              : `${item.sizeMm} mm`
          } ${item.font}, colour: ${item.colorName}`,
        ],
        qty,
        unitPrice: qty > 0 ? item.price / qty : item.price,
        total: item.price,
      });
    });

    const motifAddition = activeCatalog.product.additions.find(
      (addition) => addition.type === 'motif',
    );
    motifItems.forEach((item) => {
      rows.push({
        id: `motif-${item.id}`,
        title: motifAddition?.name ?? 'Motif',
        details: [
          `File: ${item.name}`,
          `${item.heightMm} mm, ${item.isStainlessSteelMotif ? 'material' : 'colour'}: ${item.colorDisplay}`,
        ],
        qty: 1,
        unitPrice: item.price,
        total: item.price,
      });
    });

    emblemItems.forEach((item) => {
      rows.push({
        id: `emblem-${item.id}`,
        title: 'Bronze Emblem',
        details: [
          `Emblem: ${item.name}`,
          `Size: ${formatDimensionPair(item.widthMm, item.heightMm, unitSystem)}`,
        ],
        qty: 1,
        unitPrice: item.price,
        total: item.price,
      });
    });

    imageItems.forEach((item) => {
      rows.push({
        id: `image-${item.id}`,
        title: item.baseName,
        details: [item.colorDisplay + ' · ' + item.sizeLabel],
        qty: 1,
        unitPrice: item.price,
        total: item.price,
      });
    });

    additionItems.forEach((item) => {
      rows.push({
        id: `addition-${item.id}`,
        title: item.name,
        details: [`Type: ${item.type}`, `Size Variant: ${item.sizeVariant}`],
        qty: 1,
        unitPrice: item.price,
        total: item.price,
      });
    });

    return rows;
  }, [
    activeCatalog,
    additionItems,
    baseLidFinish,
    baseOption,
    baseHeightMm,
    baseMaterialUrl,
    basePrice,
    baseThickness,
    baseWidthMm,
    emblemItems,
    fixingType,
    headstoneMaterialUrl,
    headstonePrice,
    heightMm,
    imageItems,
    inscriptionItems,
    isUrnProduct,
    kerbsetMaterialUrl,
    kerbsetPrice,
    ledgerPrice,
    motifItems,
    productId,
    selectedShape,
    shapeName,
    quoteTotals.breakdown,
    showBase,
    borderPrice,
    isFullMonument,
    unitSystem,
    uprightThickness,
    widthMm,
  ]);

  if (!isOpen) return null;
  const showUnitPrice = quoteRows.some((row) => Number(row.qty) > 1);
  const unpriced = quoteRows.some((row) => row.total === null);
  const loadingImages = unpriced && !imagePricingData && !imagePricingError;
  function handleSave() {
    handleClose();
    window.dispatchEvent(
      new CustomEvent('navigateDesignerStep', {
        detail: { slug: 'save-design' },
      }),
    );
  }

  return (
    <OverlayPortal containerId="check-price-modal-root" zIndex={11000}>
      <div
        className="check-price-panel__overlay day:bg-[#49392b]/30 pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-sm"
        onClick={handleClose}
      >
        <div
          data-testid="designer-check-price-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="check-price-dialog-title"
          className="check-price-panel__modal day:border-[#ded5c7] day:bg-[#fbf9f5] day:text-[#2a2118] day:shadow-[#49392b]/20 day:ring-[#eee7dc] relative flex max-h-[90vh] w-full max-w-[64rem] flex-col overflow-hidden rounded-lg border border-white/10 bg-[#120804] text-white shadow-2xl ring-1 shadow-black/50 ring-white/5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={handleClose}
            className="day:border-[#d8cfc2] day:bg-[#f1ece4] day:text-[#62584d] day:hover:border-[#b98932] day:hover:bg-[#e9e0d2] day:hover:text-[#2a2118] absolute top-4 right-4 z-10 cursor-pointer rounded-full border border-white/15 bg-white/5 p-1.5 text-white/70 transition-colors hover:border-[#D4A84F]/60 hover:text-white"
            aria-label="Close dialog"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 6l8 8M14 6l-8 8"
              />
            </svg>
          </button>

          <header className="day:border-[#ded5c7] day:bg-[#f3eee6] border-b border-white/10 bg-white/[0.03] px-4 py-3 pr-14 sm:px-6 sm:py-5">
            <p className="day:text-[#78541c] text-xs font-semibold tracking-widest text-[#ecd39b] uppercase">
              Your design
            </p>
            <h2
              id="check-price-dialog-title"
              className="mt-1 font-serif text-2xl sm:text-3xl"
            >
              Price Summary
            </h2>
            <p className="day:text-[#62584d] mt-1 text-sm text-white/75">
              Review your design and estimated costs.
            </p>
          </header>
          <div className="check-price-panel__table min-h-0 overflow-y-auto">
            {!activeCatalog ? (
              <p role="status" className="p-6">
                Loading pricing data…
              </p>
            ) : (
              <table className="w-full text-left text-sm tabular-nums">
                <thead className="day:bg-[#f0e9df] day:text-[#62584d] sticky top-0 bg-[#201b16] text-xs text-stone-300">
                  <tr>
                    <th scope="col" className="px-4 py-3 sm:px-6">
                      Product
                    </th>
                    <th scope="col" className="px-1 text-center sm:px-4">
                      Qty
                    </th>
                    {showUnitPrice && (
                      <th
                        scope="col"
                        className="hidden px-4 text-right sm:table-cell"
                      >
                        Unit price
                      </th>
                    )}
                    <th scope="col" className="px-4 text-right sm:px-6">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="day:divide-[#e2dbd0] divide-y divide-white/10">
                  {quoteRows.map((row) => {
                    const Icon = quoteIcon(row.id);
                    return (
                      <tr key={row.id}>
                        <td className="px-4 py-3 sm:px-6 sm:py-4">
                          <div className="flex items-start gap-3">
                            <span className="day:bg-[#f1ece2] day:text-[#78541c] hidden size-10 shrink-0 items-center justify-center rounded-lg bg-white/5 text-[#ecd39b] sm:flex">
                              <Icon className="size-5" aria-hidden="true" />
                            </span>
                            <div className="[overflow-wrap:anywhere]">
                              <p className="font-semibold">{row.title}</p>
                              {row.details.map((detail, i) => (
                                <p
                                  key={i}
                                  className="day:text-[#62584d] mt-0.5 text-xs text-white/75 sm:text-sm"
                                >
                                  {detail}
                                </p>
                              ))}
                              {showUnitPrice && Number(row.qty) > 1 && (
                                <p className="mt-1 text-xs sm:hidden">
                                  {formatMoney(row.unitPrice)} each
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-1 text-center sm:px-4">{row.qty}</td>
                        {showUnitPrice && (
                          <td className="hidden px-4 text-right sm:table-cell">
                            {formatMoney(row.unitPrice)}
                          </td>
                        )}
                        <td className="px-4 text-right text-xs font-semibold sm:px-6 sm:text-sm">
                          {row.total === 0 && row.id.startsWith('image-')
                            ? 'Included'
                            : formatMoney(row.total)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
          <footer className="day:border-[#ded5c7] day:bg-[#f3eee6] shrink-0 border-t border-white/10 bg-white/[0.04] px-4 py-3 sm:px-6 sm:py-4">
            {amounts && amounts.tax !== 0 && (
              <div className="day:border-[#ded5c7] mb-3 space-y-1 border-b border-white/10 pb-3 text-sm tabular-nums">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatMoney(totalPrice)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (10%)</span>
                  <span>{formatMoney(amounts.tax)}</span>
                </div>
              </div>
            )}
            <div aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-x-3 font-semibold">
                <span>
                  {unpriced && !loadingImages
                    ? 'Partial estimate'
                    : 'Estimated total'}
                </span>
                <span className="day:text-[#775219] text-xl text-[#f0d89f] tabular-nums sm:text-2xl">
                  {loadingImages || !activeCatalog
                    ? 'Calculating…'
                    : formatMoney(amounts?.total ?? totalPrice) +
                      ' ' +
                      currency}
                </span>
              </div>
              {unpriced && !loadingImages && (
                <p className="day:text-[#874312] mt-1 text-sm font-medium text-amber-200">
                  Items marked “To be confirmed” are excluded from this
                  estimate.
                </p>
              )}
            </div>
            <p className="day:text-[#62584d] mt-1 text-xs text-white/75 sm:text-sm">
              Final pricing will be confirmed when you place your order.
            </p>
            <div className="check-price-panel__actions mt-4 flex flex-wrap justify-end gap-2 text-sm font-semibold">
              <button
                type="button"
                onClick={handleClose}
                className="day:border-[#cbbb9d] day:bg-white day:text-[#624819] day:hover:bg-[#f7f4ee] inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/25 px-4 hover:bg-white/10 sm:w-auto"
              >
                <ArrowLeftIcon className="size-4" />
                Continue Designing
              </button>
              {sceneVisible && (
                <button
                  type="button"
                  onClick={handleSave}
                  className="day:bg-[#856325] day:text-white day:hover:bg-[#70501b] inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#c49a45] px-5 text-[#121110] hover:bg-[#d5ad55] sm:w-auto"
                >
                  <CloudArrowUpIcon className="size-5" />
                  Save Design
                </button>
              )}
            </div>
          </footer>
        </div>
      </div>

      <style>
        {`
          @media print {
            .check-price-panel__overlay {
              position: static !important;
              inset: auto !important;
              background: transparent !important;
              padding: 0 !important;
            }
            .check-price-panel__modal {
              box-shadow: none !important;
              border: none !important;
              max-height: none !important;
            }
            .check-price-panel__table {
              max-height: none !important;
              overflow: visible !important;
            }
            .check-price-panel__actions {
              display: none !important;
            }
          }
        `}
      </style>
    </OverlayPortal>
  );
}
