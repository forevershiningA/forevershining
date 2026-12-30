'use client';

import { Canvas, useThree } from '@react-three/fiber';
import { useDesignerSceneVisible } from '#/lib/designer-scene-visible';
import {
  Suspense,
  useEffect,
  useState,
  useRef,
  useMemo,
  useCallback,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { PerspectiveCamera } from '@react-three/drei';
import { usePathname } from 'next/navigation';
import Scene from './Scene';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { useMobileNavStore } from '#/lib/mobile-nav-store';
import type { CatalogData } from '#/lib/xml-parser';
import {
  constructionTotals,
  calculateCheckPriceBorderPrice,
  calculateCheckPriceProductPrices,
} from '#/lib/check-price-calculations';
import { data } from '#/app/_internal/_data';
import { loadCatalogForProduct } from '#/lib/check-price-utils';
import { formatDimensionPair } from '#/lib/unit-system';
import { useUnitSystem } from '#/lib/use-unit-system';
import { formatAudPrice } from '#/lib/currency';
import { useCurrency } from '#/lib/use-currency';
import UnitCurrencySelects from '#/components/designer/navigation/UnitCurrencySelects';

import {
  CAMERA_3D_POSITION_Z,
  CAMERA_HEADSTONE_3D_POSITION_Z,
  CAMERA_FOV,
  CAMERA_NEAR,
  CAMERA_FAR,
} from '#/lib/headstone-constants';
import { logger } from '#/lib/logger';
import { getDesignerStepSlug } from '#/lib/designer-route-state';
import { reportWebGLEvent } from '#/lib/client-webgl-report';

const STUDIO_BACKDROP_PATHS: Record<string, string> = {
  '#f8f8f8': '/visuals/designer-studio-cyclorama-gallery-white.webp',
  '#d8d8d8': '/visuals/designer-studio-cyclorama-soft-gray.webp',
  '#d4c5a9': '/visuals/designer-studio-cyclorama-warm-stone.webp',
  '#787878': '/visuals/designer-studio-cyclorama-slate-studio.webp',
  '#2c2c2c': '/visuals/designer-studio-cyclorama-charcoal.webp',
  '#0d1b2a': '/visuals/designer-studio-cyclorama-midnight.webp',
};

const CANVAS_STEP_GROUPS = [
  {
    label: 'Setup',
    steps: [
      { slug: 'select-product', label: 'Select Product' },
      { slug: 'select-shape', label: 'Select Shape' },
      { slug: 'select-border', label: 'Select Border', when: 'border' },
      { slug: 'select-material', label: 'Select Material' },
      { slug: 'select-size', label: 'Select Size' },
      { slug: 'select-fastening', label: 'Fastening Type', when: 'bronze' },
      { slug: 'corners', label: 'Corners', when: 'stainless-plaque' },
      { slug: 'holes', label: 'Holes', when: 'stainless-plaque' },
    ],
  },
  {
    label: 'Design',
    steps: [
      { slug: 'inscriptions', label: 'Add Your Inscriptions' },
      { slug: 'select-images', label: 'Add Your Image' },
      {
        slug: 'select-additions',
        label: 'Select Additions',
        when: 'additions',
      },
      { slug: 'select-emblems', label: 'Select Emblems', when: 'bronze' },
      { slug: 'select-motifs', label: 'Select Motifs' },
      { slug: 'check-price', label: 'Check Price' },
      { slug: 'save-design', label: 'Save Design' },
    ],
  },
] as const;

type CanvasStepCondition =
  | 'border'
  | 'bronze'
  | 'stainless-plaque'
  | 'additions';

function CanvasStepContextMenu({
  x,
  y,
  onClose,
}: {
  x: number;
  y: number;
  onClose: () => void;
}) {
  const hasConstruction = useHeadstoneStore((s) => !!s.construction);
  const menuRef = useRef<HTMLDivElement>(null);
  const productId = useHeadstoneStore((state) => state.productId);
  const catalog = useHeadstoneStore((state) => state.catalog);
  const productType = catalog?.product.type;
  const isPlaque = productType === 'plaque' || productType === 'bronze_plaque';
  const hasBorder = catalog?.product.border === '1';
  const isBronzePlaque = productId === '5';
  const isStainlessPlaque = productId === '52';
  const excludesAdditions =
    isPlaque ||
    catalog?.product.laser === '1' ||
    productId === '1' ||
    productId === '23';

  const matchesCondition = useCallback(
    (condition: CanvasStepCondition | undefined) => {
      if (!condition) return true;
      if (condition === 'border') return isPlaque && hasBorder;
      if (condition === 'bronze') return isBronzePlaque;
      if (condition === 'stainless-plaque') return isStainlessPlaque;
      return !excludesAdditions;
    },
    [excludesAdditions, hasBorder, isBronzePlaque, isPlaque, isStainlessPlaque],
  );

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) onClose();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', onClose);
    window.addEventListener('scroll', onClose, true);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', onClose);
      window.removeEventListener('scroll', onClose, true);
    };
  }, [onClose]);

  const selectStep = (slug: string) => {
    window.dispatchEvent(
      new CustomEvent('navigateDesignerStep', { detail: { slug } }),
    );
    onClose();
  };

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Designer steps"
      className="day:border-[#d8cfc2] day:bg-[#fbf9f5] day:text-[#302719] fixed z-[100] w-60 overflow-hidden rounded-xl border border-white/15 bg-[#15100c]/95 py-1.5 text-white shadow-2xl shadow-black/40 backdrop-blur-md"
      style={{ left: x, top: y }}
      onContextMenu={(event) => event.preventDefault()}
    >
      {CANVAS_STEP_GROUPS.map((group) => {
        const visibleSteps = group.steps.filter((step) =>
          matchesCondition('when' in step ? step.when : undefined),
        );
        if (visibleSteps.length === 0) return null;

        return (
          <div key={group.label} className="py-1">
            <p className="day:text-[#8e7d68] px-3 pt-1 pb-1 text-[10px] font-bold tracking-[0.18em] text-white/45 uppercase">
              {group.label}
            </p>
            {visibleSteps.map((step) => (
              <button
                key={step.slug}
                type="button"
                role="menuitem"
                className="day:hover:bg-[#eee6d9] flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-white/10"
                onClick={() => selectStep(step.slug)}
              >
                {hasConstruction && step.slug === 'select-shape'
                  ? 'Select Finish'
                  : step.label}
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function CameraController() {
  const { controls, camera, size } = useThree();
  const pathname = usePathname();
  const productType = useHeadstoneStore((state) => state.catalog?.product.type);
  const hasInitialized = useRef(false);
  const wasSelectSizeStep = useRef(false);
  const isSelectSizeStep = getDesignerStepSlug(pathname) === 'select-size';
  const isMobileDesignerStep =
    getDesignerStepSlug(pathname) !== null && size.width < 768;

  useEffect(() => {
    // FullMonumentFit owns the camera for full monuments.  Waiting for the
    // catalog also avoids applying this generic pose during production
    // hydration, before the product type is available.
    // The sizing step owns its camera through AutoFit so the active element
    // remains centred above the mobile configuration sheet.
    if (isSelectSizeStep || isMobileDesignerStep) {
      wasSelectSizeStep.current = true;
      return;
    }
    if (!controls || !camera || !productType || productType === 'full-monument')
      return;
    if (hasInitialized.current && !wasSelectSizeStep.current) return;

    if ((controls as any).reset) {
      (controls as any).reset();
    }

    // Mobile leaves room for the bottom controls, so frame the memorial a
    // little higher in the visible viewport instead of letting its base meet
    // the sheet edge.
    const targetY = window.innerWidth < 768 ? 3.55 : 3.8;
    const cameraPositionZ =
      productType === 'headstone'
        ? CAMERA_HEADSTONE_3D_POSITION_Z
        : CAMERA_3D_POSITION_Z;
    camera.position.set(0, 4.13, cameraPositionZ);
    camera.lookAt(0, targetY, 0);
    camera.updateProjectionMatrix();

    (controls as any).target.set(0, targetY, 0);
    (controls as any).update();

    hasInitialized.current = true;
    wasSelectSizeStep.current = false;
  }, [controls, camera, isSelectSizeStep, isMobileDesignerStep, productType]);

  return null;
}

// Product Name Header Component - Apple Studio Look
function ProductNameHeader() {
  const pathname = usePathname();
  const isMobileNavOpen = useMobileNavStore((state) => state.isOpen);
  const isSelectSizeStep = getDesignerStepSlug(pathname) === 'select-size';
  const catalog = useHeadstoneStore((s) => s.catalog);
  const productId = useHeadstoneStore((s) => s.productId);
  const construction = useHeadstoneStore((s) => s.construction);
  const shapeUrl = useHeadstoneStore((s) => s.shapeUrl);
  const headstoneMaterialUrl = useHeadstoneStore((s) => s.headstoneMaterialUrl);
  const widthMm = useHeadstoneStore((s) => s.widthMm);
  const heightMm = useHeadstoneStore((s) => s.heightMm);
  const baseWidthMm = useHeadstoneStore((s) => s.baseWidthMm);
  const baseHeightMm = useHeadstoneStore((s) => s.baseHeightMm);
  const baseThickness = useHeadstoneStore((s) => s.baseThickness);
  const ledgerWidthMm = useHeadstoneStore((s) => s.ledgerWidthMm);
  const ledgerHeightMm = useHeadstoneStore((s) => s.ledgerHeightMm);
  const kerbWidthMm = useHeadstoneStore((s) => s.kerbWidthMm);
  const kerbHeightMm = useHeadstoneStore((s) => s.kerbHeightMm);
  const editingObject = useHeadstoneStore((s) => s.editingObject);
  const uprightThickness = useHeadstoneStore((s) => s.uprightThickness);
  const showBase = useHeadstoneStore((s) => s.showBase);
  const inscriptionCost = useHeadstoneStore((s) => s.inscriptionCost);
  const motifCost = useHeadstoneStore((s) => s.motifCost);
  const imageCost = useHeadstoneStore((s) => s.imageCost);
  const additionCost = useHeadstoneStore((s) => s.additionCost);
  const emblemCost = useHeadstoneStore((s) => s.emblemCost);
  const borderName = useHeadstoneStore((s) => s.borderName);
  const fixedSizes = useHeadstoneStore((s) => s.fixedSizes);
  const shapes = useHeadstoneStore((s) => s.shapes);
  const setActivePanel = useHeadstoneStore((s) => s.setActivePanel);
  const unitSystem = useUnitSystem();
  const [resolvedCatalog, setResolvedCatalog] = useState<CatalogData | null>(
    null,
  );
  const fallbackProductId = useMemo(
    () => productId ?? data.products[0]?.id ?? null,
    [productId],
  );
  const activeCatalog = catalog ?? resolvedCatalog;
  const isPlaqueProduct =
    activeCatalog?.product.type === 'plaque' ||
    activeCatalog?.product.type === 'bronze_plaque' ||
    productId === '5';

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

  const displayProductName = useMemo(() => {
    logger.log('[ThreeScene] Product name calc:', {
      catalogName: catalog?.product?.name,
      catalogId: catalog?.product?.id,
      productId,
      fallbackProductId,
      fallbackName: data.products.find((p) => p.id === productId)?.name,
    });

    // Safety check: Only use catalog name if it matches the selected product ID
    if (activeCatalog?.product?.name) {
      return activeCatalog.product.name;
    }

    // Fall back to static product list
    if (!productId) {
      return 'Design Your Own Headstone';
    }
    return (
      data.products.find((p) => p.id === productId)?.name ??
      'Design Your Own Headstone'
    );
  }, [activeCatalog, productId, fallbackProductId, catalog]);

  const totalPrice = useMemo(() => {
    const productPrices = calculateCheckPriceProductPrices({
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
    });
    return (
      Object.values(productPrices).reduce((sum, amount) => sum + amount, 0) +
      calculateCheckPriceBorderPrice(productId, borderName) +
      imageCost +
      inscriptionCost +
      motifCost +
      additionCost +
      emblemCost
    );
  }, [
    productId,
    borderName,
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
    imageCost,
    inscriptionCost,
    motifCost,
    additionCost,
    emblemCost,
  ]);

  const activeDimension = useMemo(() => {
    switch (editingObject) {
      case 'base':
        return { label: 'Base', widthMm: baseWidthMm, heightMm: baseHeightMm };
      case 'ledger':
        return {
          label: 'Ledger',
          widthMm: ledgerWidthMm,
          heightMm: ledgerHeightMm,
        };
      case 'kerbset':
        return {
          label: 'Kerbset',
          widthMm: kerbWidthMm,
          heightMm: kerbHeightMm,
        };
      default:
        return {
          label: isPlaqueProduct ? 'Plaque' : 'Headstone',
          widthMm,
          heightMm,
        };
    }
  }, [
    editingObject,
    baseWidthMm,
    baseHeightMm,
    ledgerWidthMm,
    ledgerHeightMm,
    kerbWidthMm,
    kerbHeightMm,
    widthMm,
    heightMm,
    isPlaqueProduct,
  ]);
  const displayShapeName = useMemo(() => {
    if (!shapeUrl || shapeUrl.startsWith('data:')) {
      return shapeUrl ? 'Custom Shape' : null;
    }

    const filename = shapeUrl
      .split('?')[0]
      .split('/')
      .pop()
      ?.replace(/\.svg$/i, '');
    if (!filename) {
      return null;
    }

    const storedShape = shapes.find(
      (shape) =>
        shape.image
          ?.split('/')
          .pop()
          ?.replace(/\.svg$/i, '') === filename,
    );
    if (storedShape) {
      return storedShape.name;
    }

    return filename
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }, [shapeUrl, shapes]);
  const sizeLabel = useMemo(() => {
    const dimensionLabel =
      activeDimension.label === 'Headstone' && displayShapeName
        ? displayShapeName
        : activeDimension.label;

    return `${dimensionLabel} · ${formatDimensionPair(activeDimension.widthMm, activeDimension.heightMm, unitSystem).replace(/\s*×\s*/g, '×')}`;
  }, [activeDimension, displayShapeName, unitSystem]);
  const { currency, rates } = useCurrency();
  const priceLabel = formatAudPrice(
    construction ? constructionTotals(totalPrice).total : totalPrice,
    currency,
    rates,
  );

  return (
    <>
      <UnitCurrencySelects className="pointer-events-auto absolute top-6 right-6 z-10 hidden lg:flex" />

      {/* Product context and quote action share one studio toolbar. */}
      <div className="day:border-[#d8cfc2] day:bg-[#fbf9f5]/95 day:shadow-[#49392b]/12 absolute top-6 left-1/2 z-10 hidden h-12 max-w-[min(38rem,calc(100vw-470px))] -translate-x-1/2 items-stretch rounded-full border border-white/10 bg-black/80 p-1 shadow-xl backdrop-blur-md lg:flex">
        {displayProductName && (
          <div className="pointer-events-none flex min-w-0 items-center gap-2 px-2.5 py-1.5 pr-3">
            <svg
              className="day:text-[#9a742f] h-3.5 w-3.5 shrink-0 text-[#DEBD68]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 21h14M5 21V9a7 7 0 1114 0v12"
              />
            </svg>
            <span className="min-w-0 leading-none">
              <span className="day:text-[#2a2118] block truncate text-sm font-semibold tracking-wide text-white">
                {displayProductName}
              </span>
            </span>
          </div>
        )}
        {displayProductName && (
          <div className="day:bg-[#d8cfc2] my-1 h-4 w-px self-center bg-white/20" />
        )}
        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(new CustomEvent('proceedToPurchase'))
          }
          className="day:ml-1 day:bg-[#9a742f] day:text-white day:hover:bg-[#856325] pointer-events-auto flex cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm font-semibold tracking-wide text-white transition-colors hover:bg-white/10"
        >
          <svg
            className="day:text-white h-3.5 w-3.5 shrink-0 text-[#DEBD68]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13 5.4 5M7 13l-2 2h13M9 19.5h.01M17 19.5h.01"
            />
          </svg>
          Proceed to Purchase
        </button>
      </div>

      {/* On mobile keep the quote action below the fixed header. The bottom
          sheet otherwise covers it while editing a design step. */}
      {activeDimension.widthMm > 0 && activeDimension.heightMm > 0 && (
        <div
          className={`pointer-events-auto absolute top-20 left-1/2 z-40 w-[calc(100vw-2rem)] -translate-x-1/2 md:top-auto md:bottom-8 md:w-auto ${
            isSelectSizeStep || isMobileNavOpen ? 'hidden md:block' : ''
          }`}
        >
          <button
            type="button"
            onClick={() => setActivePanel('checkprice')}
            aria-label="Open check price breakdown"
            className="day:border-[#d8cfc2] day:bg-[#fbf9f5]/95 day:text-[#2a2118] day:shadow-[#49392b]/15 day:hover:bg-[#f3eee6] flex h-9 w-full cursor-pointer items-center justify-between gap-1.5 rounded-xl border border-white/10 bg-black/80 px-3 py-1.5 font-sans text-base text-white shadow-xl backdrop-blur-md transition-colors hover:bg-black/90 sm:gap-4 md:h-12 md:rounded-full md:px-4 md:px-5 md:py-3"
          >
            <span className="day:text-[#62584d] flex min-w-0 flex-1 items-center gap-1 text-sm leading-none text-white/80 md:gap-1.5">
              <span className="truncate font-bold">{sizeLabel}</span>
              <svg
                className="day:text-[#9a8e80] h-3.5 w-3.5 shrink-0 text-white/45"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="m6 9 6 6 6-6"
                />
              </svg>
            </span>
            <div className="day:bg-[#d8cfc2] h-4 w-px shrink-0 bg-white/20"></div>
            <span className="day:text-[#9a6e20] shrink-0 font-bold whitespace-nowrap text-[#f3d48f]">
              {priceLabel}
            </span>
          </button>
        </div>
      )}
    </>
  );
}

export default function ThreeScene({
  captureOnly = false,
}: {
  captureOnly?: boolean;
}) {
  const is2DMode = useHeadstoneStore((s) => s.is2DMode);
  const loading = useHeadstoneStore((s) => s.loading);
  const isMaterialChange = useHeadstoneStore((s) => s.isMaterialChange);
  const shapeUrl = useHeadstoneStore((s) => s.shapeUrl);
  const hideScenery = useHeadstoneStore((s) => s.hideScenery);
  const solidBgColor = useHeadstoneStore((s) => s.solidBgColor);
  const studioBackdropPath =
    STUDIO_BACKDROP_PATHS[solidBgColor] ??
    '/visuals/designer-studio-cyclorama-warm-stone.webp';
  const isDarkBackdrop =
    hideScenery && (solidBgColor === '#2c2c2c' || solidBgColor === '#0d1b2a');
  const loadingTextClass = isDarkBackdrop ? 'text-white' : 'text-black';
  const loadingSpinnerClass = isDarkBackdrop
    ? 'border-white/30 border-t-white'
    : 'border-black/30 border-t-black';
  const pathname = usePathname();
  const isSelectSizeStep = getDesignerStepSlug(pathname) === 'select-size';
  const isMaterialStep = getDesignerStepSlug(pathname) === 'select-material';
  const isDesignsPage = pathname?.startsWith('/designs/');

  const [isVisible, setIsVisible] = useState(true);
  const [showLoader, setShowLoader] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  useEffect(() => {
    if (!sceneReady || !isVisible || captureOnly) return;
    useDesignerSceneVisible.setState(true);
    return () => useDesignerSceneVisible.setState(false);
  }, [sceneReady, isVisible, captureOnly]);
  const [shouldAnimateFade, setShouldAnimateFade] = useState(true);
  const [targetRotation, setTargetRotation] = useState(0);
  const [isCompactDevice, setIsCompactDevice] = useState(false);
  const [contextMenuPosition, setContextMenuPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const currentRotation = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const hasInitiallyLoaded = useRef(false);
  const glRef = useRef<any>(null);
  // Track whether the scene has ever rendered (so we don't re-trigger the
  // select-size fade when the user navigates there from an already-visible scene).
  const sceneHasEverBeenReadyRef = useRef(false);
  const handleSceneReady = useCallback(() => {
    sceneHasEverBeenReadyRef.current = true;
    setSceneReady(true);
    setShouldAnimateFade(false);
  }, []);
  const contextLostHandler = useRef<any>(null);
  const contextRestoredHandler = useRef<any>(null);
  const previousPathRef = useRef<string | null>(null);
  const hasPlayedSelectSizeFade = useRef(false);

  // Fade in/out on /select-size page
  useEffect(() => {
    if (isSelectSizeStep) {
      if (
        !hasPlayedSelectSizeFade.current &&
        !sceneHasEverBeenReadyRef.current
      ) {
        // True first page load arriving at /select-size before the scene has rendered.
        hasPlayedSelectSizeFade.current = true;
        setShouldAnimateFade(true);
        setSceneReady(false);
      } else {
        // Scene was already rendered (or we're returning to this route) — show immediately.
        hasPlayedSelectSizeFade.current = true;
        setShouldAnimateFade(false);
        setSceneReady(true);
      }
    } else {
      // When navigating away from select-size, just stop animating.
      setShouldAnimateFade(false);
    }

    previousPathRef.current = pathname ?? null;
  }, [pathname, isSelectSizeStep]);

  const rotateLeft = () => {
    setTargetRotation((prev) => prev - Math.PI / 6); // -30 degrees
  };

  const rotateRight = () => {
    setTargetRotation((prev) => prev + Math.PI / 6); // +30 degrees
  };

  const openCanvasStepMenu = useCallback(
    (event: ReactMouseEvent<HTMLDivElement>) => {
      event.preventDefault();
      const menuWidth = 240;
      const menuHeight = 440;
      const padding = 8;
      setContextMenuPosition({
        x: Math.max(
          padding,
          Math.min(event.clientX, window.innerWidth - menuWidth - padding),
        ),
        y: Math.max(
          padding,
          Math.min(event.clientY, window.innerHeight - menuHeight - padding),
        ),
      });
    },
    [],
  );

  useEffect(() => {
    currentRotation.current = 0;
    setTargetRotation(0);
  }, [shapeUrl]);

  // A full 2x render target is unnecessarily expensive on small/coarse-pointer
  // devices, where the difference is not perceptible but fragment work is.
  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px), (pointer: coarse)');
    const update = () => setIsCompactDevice(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  // Only remove our listeners. Fiber releases the context after Drei disposes its render targets.
  useEffect(() => {
    return () => {
      if (glRef.current) {
        const gl = glRef.current;

        // Remove event listeners
        if (contextLostHandler.current) {
          gl.domElement.removeEventListener(
            'webglcontextlost',
            contextLostHandler.current,
          );
        }
        if (contextRestoredHandler.current) {
          gl.domElement.removeEventListener(
            'webglcontextrestored',
            contextRestoredHandler.current,
          );
        }
      }
    };
  }, []);

  // Only show loader after initial load (prevents double loader on page load)
  useEffect(() => {
    if (!hasInitiallyLoaded.current && !loading) {
      // Mark as initially loaded once loading completes
      hasInitiallyLoaded.current = true;
    }

    if (hasInitiallyLoaded.current && loading) {
      // Only show loader for subsequent loads
      setShowLoader(true);
    } else if (!loading) {
      setShowLoader(false);
    }
  }, [loading]);

  // Detect if canvas is in viewport
  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsVisible(entry.isIntersecting);
        });
      },
      {
        threshold: 0.1, // Trigger when at least 10% is visible
        rootMargin: '100px', // Start loading 100px before entering viewport
      },
    );

    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <>
      {showLoader && !isMaterialStep && (
        <div className="absolute inset-0 z-50 grid place-items-center bg-transparent">
          <div
            className={`flex flex-col items-center gap-4 ${loadingTextClass}`}
          >
            <div
              className={`h-16 w-16 animate-spin rounded-full border-[6px] ${loadingSpinnerClass}`}
            />
            <div className="font-mono text-sm opacity-90">
              Loading Headstone…
            </div>
          </div>
        </div>
      )}

      {isVisible && (
        <div
          ref={containerRef}
          className="relative h-dvh w-full"
          style={
            hideScenery
              ? {
                  backgroundColor: solidBgColor,
                  backgroundImage: `url('${studioBackdropPath}')`,
                  backgroundPosition: 'center',
                  backgroundSize: 'cover',
                }
              : undefined
          }
        >
          {/* Product Name Overlay (above canvas) */}
          <ProductNameHeader />

          {isMaterialStep && (isMaterialChange || showLoader) && (
            <div
              className="pointer-events-none absolute inset-0 z-40 grid place-items-center"
              role="status"
              aria-live="polite"
              aria-label="Loading material preview"
            >
              <div
                className={`flex items-center gap-3 rounded-full border px-4 py-3 text-sm font-medium shadow-xl backdrop-blur-md ${loadingTextClass} ${isDarkBackdrop ? 'border-white/15 bg-black/65' : 'border-black/15 bg-white/80'}`}
              >
                <span
                  className={`h-5 w-5 animate-spin rounded-full border-2 ${loadingSpinnerClass}`}
                  aria-hidden="true"
                />
                Loading material…
              </div>
            </div>
          )}

          <div
            onContextMenu={
              sceneReady && !captureOnly ? openCanvasStepMenu : undefined
            }
            className={`h-full w-full transition-opacity duration-500 ${sceneReady ? 'opacity-100' : 'opacity-0'}`}
          >
            <Canvas
              key="main-canvas"
              shadows
              // The designer is predominantly static. Components explicitly
              // invalidate while an interaction or transition is in progress.
              frameloop="demand"
              dpr={isCompactDevice ? [1, 1.25] : [1, 2]}
              gl={{
                alpha: true,
                // Captures render to a short-lived off-screen target instead of
                // keeping a costly copy of every interactive frame.
                preserveDrawingBuffer: false,
                antialias: true,
                powerPreference: 'high-performance',
                failIfMajorPerformanceCaveat: false,
                stencil: false,
                depth: true,
              }}
              onCreated={({ gl }) => {
                glRef.current = gl;
                gl.localClippingEnabled = true;

                // Handle WebGL context loss
                contextLostHandler.current = (event: Event) => {
                  event.preventDefault();
                  console.warn('WebGL context lost, attempting to restore...');
                  reportWebGLEvent('context-lost');
                };

                contextRestoredHandler.current = () => {
                  reportWebGLEvent('context-restored');
                  // Force a re-render
                  window.dispatchEvent(new Event('resize'));
                };

                gl.domElement.addEventListener(
                  'webglcontextlost',
                  contextLostHandler.current,
                );
                gl.domElement.addEventListener(
                  'webglcontextrestored',
                  contextRestoredHandler.current,
                );
              }}
              camera={{
                position: [0, 4.13, CAMERA_3D_POSITION_Z],
                fov: CAMERA_FOV,
                near: CAMERA_NEAR,
                far: CAMERA_FAR,
              }}
              style={{
                background: 'transparent',
                width: '100%',
                height: '100%',
              }}
              className={isDesignsPage ? 'canvas-with-border' : ''}
            >
              <Suspense fallback={null}>
                <Scene
                  targetRotation={targetRotation}
                  currentRotation={currentRotation}
                  onReady={handleSceneReady}
                />
                <CameraController />
              </Suspense>
            </Canvas>
          </div>

          {contextMenuPosition && (
            <CanvasStepContextMenu
              {...contextMenuPosition}
              onClose={() => setContextMenuPosition(null)}
            />
          )}

          {/* Rotation Controls */}
          {!is2DMode && (
            <>
              {/* Left Arrow */}
              <button
                onClick={rotateLeft}
                className="day:border-[#d8cfc2] day:bg-[#fbf9f5]/95 day:shadow-[#49392b]/12 day:hover:bg-white absolute top-[45%] left-3 hidden h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 shadow-lg backdrop-blur-sm transition-all hover:scale-110 hover:bg-white/20 hover:shadow-xl hover:shadow-[#cfac6c]/50 md:top-1/2 md:left-8 md:flex md:h-12 md:w-12"
                aria-label="Rotate left"
              >
                <svg
                  className="day:text-[#2a2118] h-5 w-5 text-white md:h-6 md:w-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </button>

              {/* Right Arrow */}
              <button
                onClick={rotateRight}
                className="day:border-[#d8cfc2] day:bg-[#fbf9f5]/95 day:shadow-[#49392b]/12 day:hover:bg-white absolute top-[45%] right-3 hidden h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 shadow-lg backdrop-blur-sm transition-all hover:scale-110 hover:bg-white/20 hover:shadow-xl hover:shadow-[#cfac6c]/50 md:top-1/2 md:right-8 md:flex md:h-12 md:w-12"
                aria-label="Rotate right"
              >
                <svg
                  className="day:text-[#2a2118] h-5 w-5 text-white md:h-6 md:w-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
