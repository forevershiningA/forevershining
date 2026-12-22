'use client';

import {
  createPediment,
  createTwin,
  twin,
  pediment,
  supportsConstruction,
} from '#/lib/monument-construction';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRightIcon,
  ArrowUpTrayIcon,
  CheckIcon,
  InformationCircleIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { Shape } from '#/lib/db';
import { data } from '#/app/_internal/_data';
import type { ShapeData } from '#/lib/xml-parser';
import { putSerpentineFirst } from '#/lib/shape-ordering';
import {
  BLUE_PEARL_TEXTURE,
  LASER_ETCHED_BLACK_GRANITE_TEXTURE,
} from '#/lib/headstone-constants';
import {
  getDesignerProductBySlug,
  getDesignerTemplateHref,
} from '#/lib/designer-product-routes';
import DesignerGalleryHeader from '#/components/designer/DesignerGalleryHeader';
import { selectCatalogShape } from '#/lib/select-catalog-shape';

type ShapeCategory = { id: string; name: string; description: string };

const shapeCategories: ShapeCategory[] = [
  {
    id: 'traditional',
    name: 'Traditional',
    description: 'Classic headstone shapes',
  },
  { id: 'modern', name: 'Modern', description: 'Contemporary designs' },
  {
    id: 'military',
    name: 'Military',
    description: 'Military-inspired memorial shapes',
  },
  {
    id: 'first-responders',
    name: 'First Responders',
    description:
      'Memorial shapes honoring firefighters, police officers, and emergency medical responders',
  },
  {
    id: pediment.category,
    name: 'Custom Projects',
    description: 'Complete monuments with integrated stonework.',
  },
  { id: 'custom', name: 'Custom', description: 'Upload your own SVG shape' },
];

const petMiniHeadstoneShapeCategories = shapeCategories.filter(
  (category) => category.id === 'traditional',
);

function formatShapeCount(count: number) {
  return `${count} shape${count !== 1 ? 's' : ''}`;
}

const filenameFromCatalogUrl = (url?: string) => url?.split('/').pop() ?? '';

const getPetRockPreviewSrc = (catalogShape: ShapeData) => {
  const filename = filenameFromCatalogUrl(catalogShape.url);
  if (catalogShape.code === 'Bowl-Cat' || filename === 'pet_bowl_cat.jpg') {
    return '/shapes/headstones/cat_bowl_a.svg';
  }
  if (catalogShape.code === 'Bowl' || filename === 'bowl.jpg') {
    return '/shapes/headstones/pet_bowl_a.svg';
  }
  return filename
    ? `/shapes/headstones/${filename}`
    : '/shapes/headstones/pet_bone.svg';
};

const getPetRockShapeUrl = (catalogShape: ShapeData) => {
  const filename = filenameFromCatalogUrl(catalogShape.url);
  if (catalogShape.code === 'Bowl-Cat' || filename === 'pet_bowl_cat.jpg') {
    return '/shapes/headstones/pet_bowl_outline.svg?petRock=cat';
  }
  if (catalogShape.code === 'Bowl' || filename === 'bowl.jpg') {
    return '/shapes/headstones/pet_bowl_outline.svg?petRock=dog';
  }
  return filename
    ? `/shapes/headstones/${filename}`
    : '/shapes/headstones/pet_bone.svg';
};

const plaqueShapeImages = [
  'landscape.svg',
  'portrait.svg',
  'oval_horizontal.svg',
  'oval_vertical.svg',
  'circle.svg',
];

function selectConstruction(productId: string, shapeId: string) {
  const state = useHeadstoneStore.getState();
  if (
    !supportsConstruction(productId) ||
    state.productConfigurationReadyId !== productId ||
    state.productId !== productId
  )
    return false;
  if (state.construction?.id !== shapeId)
    state.setConstruction(
      shapeId === twin.id ? createTwin() : createPediment(),
    );
  return useHeadstoneStore.getState().construction?.id === shapeId;
}

export default function ShapeSelectionGrid({ shapes }: { shapes: Shape[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [shapeQuery, setShapeQuery] = useState('');
  const [selectedShapeId, setSelectedShapeId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const requestedShapeId = useSearchParams().get('shapeId');
  const setShapeUrl = useHeadstoneStore((s) => s.setShapeUrl);
  const currentShapeUrl = useHeadstoneStore((s) => s.shapeUrl);
  const setHeadstoneMaterialUrl = useHeadstoneStore(
    (s) => s.setHeadstoneMaterialUrl,
  );
  const setBaseMaterialUrl = useHeadstoneStore((s) => s.setBaseMaterialUrl);
  const setBorderName = useHeadstoneStore((s) => s.setBorderName);
  const catalog = useHeadstoneStore((s) => s.catalog);
  const productId = useHeadstoneStore((s) => s.productId);
  const readyProductId = useHeadstoneStore(
    (s) => s.productConfigurationReadyId,
  );
  const failedProductId = useHeadstoneStore(
    (s) => s.productConfigurationFailedId,
  );
  const setProductId = useHeadstoneStore((s) => s.setProductId);

  // Check product type — use fallbackProduct.category as a safety net while
  // the catalog XML is still loading asynchronously.
  const routeProduct = getDesignerProductBySlug(pathname.split('/')[1]);
  const presetProductId = routeProduct?.id;
  const presetShape =
    presetProductId === '4' || presetProductId === '124'
      ? shapes.find(
          (shape) =>
            shape.id === requestedShapeId &&
            !plaqueShapeImages.includes(shape.image),
        )
      : supportsConstruction(presetProductId) && requestedShapeId === twin.id
        ? twin
        : undefined;
  const fallbackProduct =
    data.products.find((p) => p.id === productId) ?? routeProduct;
  const productName =
    routeProduct?.name ?? catalog?.product?.name ?? fallbackProduct?.name ?? '';
  const isPetPlaqueProduct = productId === '9' || productId === '135';
  const isPetRock = productId === '135';
  const isPetMiniHeadstone = productId === '8';
  const isMiniHeadstone = productId === '22';
  const isPlaque =
    catalog?.product.type === 'plaque' ||
    (catalog === null &&
      (fallbackProduct?.category === 'plaques' || isPetPlaqueProduct));
  const isUrn =
    catalog?.product.type === 'urn' ||
    (catalog === null && fallbackProduct?.category === 'urns');
  const isFullColourPlaque = catalog?.product?.id === '32';
  const isStainlessSteelPlaque = productId === '52';
  const isBlackGraniteProduct = (
    catalog?.product?.name ??
    fallbackProduct?.name ??
    ''
  )
    .toLocaleLowerCase()
    .includes('black granite');
  const isStainlessSteelHeadstone =
    productId === '1' ||
    productId === '23' ||
    (catalog?.product?.type === 'headstone' &&
      catalog.product.name.toLowerCase().includes('stainless steel'));
  const isTraditionalShapesOnly =
    isPetMiniHeadstone || isMiniHeadstone || isStainlessSteelHeadstone;
  const canUseShapeCategoryFilters =
    (catalog?.product?.id === productId &&
      (catalog.product.type === 'headstone' ||
        catalog.product.type === 'full-monument')) ||
    fallbackProduct?.category === 'headstones' ||
    fallbackProduct?.category === 'monuments';
  const useBlackShapePreview =
    canUseShapeCategoryFilters || isBlackGraniteProduct;

  useEffect(() => {
    if (!presetShape || !presetProductId || readyProductId !== presetProductId)
      return;

    if (presetShape === twin) {
      if (selectConstruction(presetProductId, twin.id))
        router.replace(getDesignerTemplateHref(presetProductId));
      return;
    }
    setShapeUrl(`/shapes/headstones/${presetShape.image}`);
    const textureUrl =
      presetProductId === '124'
        ? BLUE_PEARL_TEXTURE
        : LASER_ETCHED_BLACK_GRANITE_TEXTURE;
    setHeadstoneMaterialUrl(textureUrl);
    setBaseMaterialUrl(textureUrl);
    router.replace(getDesignerTemplateHref(presetProductId));
  }, [
    readyProductId,
    presetProductId,
    presetShape,
    router,
    setBaseMaterialUrl,
    setHeadstoneMaterialUrl,
    setShapeUrl,
  ]);

  useEffect(() => {
    if (!canUseShapeCategoryFilters && selectedCategory !== 'all') {
      setSelectedCategory('all');
    }
  }, [canUseShapeCategoryFilters, selectedCategory]);

  if (presetShape && presetProductId) {
    return (
      <div className="day:bg-[#f7f4ee] day:text-[#1a1714] grid min-h-dvh place-items-center bg-[#0c0b0a] px-4 text-white">
        {failedProductId === presetProductId ? (
          <div className="flex flex-col items-center gap-4 text-center">
            <p role="alert">We couldn’t load the 3D designer.</p>
            <button
              type="button"
              onClick={() => void setProductId(presetProductId)}
              className="day:bg-[#1d1a17] day:text-white min-h-11 rounded-sm bg-[#cfac6c] px-4 text-sm font-semibold text-[#1d1a17] focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              Try Again
            </button>
          </div>
        ) : (
          <div
            role="status"
            className="flex flex-col items-center gap-4 text-center"
          >
            <span
              aria-hidden="true"
              className="day:border-[#d8cfbf] day:border-t-[#9a742f] size-10 rounded-full border-2 border-white/20 border-t-[#cfac6c] motion-safe:animate-spin"
            />
            <span>Preparing your 3D design…</span>
          </div>
        )}
      </div>
    );
  }

  // Handle urn shape selection — applies fixed dimensions from catalog
  const handleUrnShapeSelect = (catalogShape: ShapeData) => {
    const svgPath = `/shapes/urns/${(catalogShape.code ?? catalogShape.name).toLowerCase()}.svg`;
    selectCatalogShape(catalogShape, svgPath);
    continueWithSelectedShape();
  };

  const handlePetRockShapeSelect = (catalogShape: ShapeData) => {
    selectCatalogShape(catalogShape, getPetRockShapeUrl(catalogShape));
    continueWithSelectedShape();
  };

  const handleShapeSelect = (shape: Shape) => {
    if (shape.id === pediment.id || shape.id === twin.id) {
      if (productId && selectConstruction(productId, shape.id))
        continueWithSelectedShape();
      return;
    }
    setSelectedShapeId(shape.id);
    // Plaque shapes (ovals and circle) are in /shapes/masks/, others in /shapes/headstones/
    const plaqueShapes = [
      'oval_horizontal.svg',
      'oval_vertical.svg',
      'circle.svg',
    ];
    const isPlaqueShape = plaqueShapes.includes(shape.image);
    const isNonRectangularBronzeShape =
      productId === '5' &&
      (shape.image.includes('oval_') || shape.image === 'circle.svg');
    const shapeUrl = isPlaqueShape
      ? `/shapes/masks/${shape.image}`
      : `/shapes/headstones/${shape.image}`;
    setShapeUrl(shapeUrl);
    if (isNonRectangularBronzeShape) {
      setBorderName('Border 4');
    }
    continueWithSelectedShape();
  };

  function continueWithSelectedShape() {
    router.push(getDesignerTemplateHref(productId));
  }

  // Pet rock shapes come from catalog XML. They are fixed-size plaque shapes,
  // but should not use the generic bronze/memorial plaque shape list.
  if (isPetRock) {
    const catalogShapes = (catalog?.product.shapes ?? []).filter(
      (catalogShape) => catalogShape.code !== 'Portrait',
    );
    const isLoadingCatalog = catalog === null;

    return (
      <div className="day:bg-[#f7f4ee] min-h-screen bg-[#0c0b0a]">
        <DesignerGalleryHeader
          title="Select Your Shape"
          productName={productName}
          fallbackProduct={fallbackProduct}
          description="Choose from the fixed pet rock shapes available for this laser etched black granite plaque."
        />

        <div className="mx-auto max-w-7xl px-4 pt-6 pb-20 md:px-6 md:pt-8 lg:px-8">
          {isLoadingCatalog ? (
            <div className="py-20 text-center">
              <p className="day:text-[#786e61] text-stone-400">
                Loading pet rock shapes…
              </p>
            </div>
          ) : catalogShapes.length === 0 ? (
            <div className="py-20 text-center">
              <h3 className="day:text-[#1a1714] font-serif text-xl font-normal text-white">
                No shapes found
              </h3>
              <p className="day:text-[#786e61] mt-2 text-xs text-stone-400 md:text-sm">
                No pet rock shapes available in catalog
              </p>
            </div>
          ) : (
            <>
              <div className="mb-6 flex items-center justify-between gap-4 md:mb-8">
                <div>
                  <h2 className="day:text-[#1a1714] font-serif text-2xl font-normal tracking-tight text-white md:text-3xl">
                    Pet Rock Shapes
                    <span className="day:text-[#9a742f] ml-2.5 font-sans text-xs font-semibold tracking-wider text-[#c49a45] uppercase">
                      {catalogShapes.length}{' '}
                      {catalogShapes.length === 1 ? 'shape' : 'shapes'}
                    </span>
                  </h2>
                  <p className="day:text-[#6a6156] mt-1 text-xs text-white/65 md:text-sm">
                    Select a shape to continue your custom configuration.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 items-stretch gap-3.5 sm:grid-cols-3 md:gap-5 lg:grid-cols-4 xl:grid-cols-5">
                {catalogShapes.map((catalogShape) => {
                  const previewSrc = getPetRockPreviewSrc(catalogShape);
                  const usesOriginalPreviewColors =
                    previewSrc.endsWith('/cat_bowl_a.svg');
                  return (
                    <button
                      key={catalogShape.code ?? catalogShape.name}
                      onClick={() => handlePetRockShapeSelect(catalogShape)}
                      className="group day:border-[#dfd7ca] day:bg-white day:shadow-[0_8px_24px_rgba(40,30,20,0.06)] day:hover:border-[#9a742f] day:hover:shadow-[0_14px_34px_rgba(40,30,20,0.12)] relative flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-white/10 bg-[#161412] text-left transition-all duration-300 hover:-translate-y-1 hover:border-[#c49a45]/70 hover:shadow-xl"
                    >
                      <div
                        className={`relative aspect-[4/3] w-full overflow-hidden p-4 md:aspect-square md:p-6 ${
                          useBlackShapePreview
                            ? 'day:border-[#ebe4d8] border-b border-[#ded7ca] bg-gradient-to-b from-[#f5f1e8] to-[#e8e2d5]'
                            : 'day:border-[#ebe4d8] day:from-[#f8f5ee] day:to-[#ede6d8] border-b border-white/8 bg-gradient-to-b from-[#1c1a17] to-[#141210]'
                        }`}
                      >
                        <Image
                          src={previewSrc}
                          alt={catalogShape.name}
                          fill
                          className={`day:brightness-0 day:invert-0 object-contain p-4 transition-transform duration-500 ease-out will-change-transform group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 md:p-6 ${
                            isBlackGraniteProduct
                              ? 'brightness-0'
                              : usesOriginalPreviewColors
                                ? ''
                                : 'brightness-0 invert-[60%]'
                          }`}
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                        />
                      </div>
                      <div className="flex flex-1 flex-col gap-2 p-3.5 md:p-4">
                        <h3 className="day:text-[#1a1714] day:group-hover:text-[#9a742f] line-clamp-2 text-center font-serif text-base leading-snug font-normal text-white transition-colors group-hover:text-[#f0d89f] md:text-lg">
                          {catalogShape.name}
                        </h3>
                        <p className="day:border-[#dfd7ca] day:bg-[#f7f4ee] day:text-[#786e61] rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-center text-xs text-white/60">
                          {catalogShape.table.initWidth} ×{' '}
                          {catalogShape.table.initHeight} mm
                        </p>
                        <div className="mt-auto pt-2">
                          <span className="day:border-[#9a742f]/40 day:bg-[#f7f4ee] day:text-[#78541c] day:group-hover:border-[#9a742f] day:group-hover:bg-[#9a742f] day:group-hover:text-white inline-flex min-h-9 w-full items-center justify-between gap-2 rounded-lg border border-[#c49a45]/50 bg-transparent px-3 py-1.5 text-xs font-semibold text-[#f0d89f] transition-all duration-200 group-hover:border-[#c49a45] group-hover:bg-[#c49a45] group-hover:text-[#121110]">
                            <span>Select Shape</span>
                            <ArrowRightIcon className="size-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const handleCustomUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const svgDataUrl = e.target?.result as string;
        setShapeUrl(svgDataUrl);
        continueWithSelectedShape();
      };
      reader.readAsDataURL(file);
    } else {
      alert('Please upload a valid SVG file');
    }
  };

  // Urn shape grid — shapes come from catalog XML, not the static DB list
  if (isUrn) {
    const catalogShapes = catalog?.product.shapes ?? [];
    const isLoadingCatalog = catalog === null;
    return (
      <div className="day:bg-[#f7f4ee] min-h-screen bg-[#0c0b0a]">
        <DesignerGalleryHeader
          title="Select Your Shape"
          productName={productName}
          fallbackProduct={fallbackProduct}
          description="Choose the shape for your urn. Each shape has its own dimensions and unique character."
        />

        <div className="mx-auto max-w-7xl px-4 pt-6 pb-20 md:px-6 md:pt-8 lg:px-8">
          {isLoadingCatalog ? (
            <div className="py-20 text-center">
              <p className="day:text-[#786e61] text-stone-400">
                Loading urn shapes…
              </p>
            </div>
          ) : catalogShapes.length === 0 ? (
            <div className="py-20 text-center">
              <h3 className="day:text-[#1a1714] font-serif text-xl font-normal text-white">
                No shapes found
              </h3>
              <p className="day:text-[#786e61] mt-2 text-xs text-stone-400 md:text-sm">
                No urn shapes available in catalog
              </p>
            </div>
          ) : (
            <>
              <div className="mb-6 flex items-center justify-between gap-4 md:mb-8">
                <div>
                  <h2 className="day:text-[#1a1714] font-serif text-2xl font-normal tracking-tight text-white md:text-3xl">
                    Urn Shapes
                    <span className="day:text-[#9a742f] ml-2.5 font-sans text-xs font-semibold tracking-wider text-[#c49a45] uppercase">
                      {catalogShapes.length}{' '}
                      {catalogShapes.length === 1 ? 'shape' : 'shapes'}
                    </span>
                  </h2>
                  <p className="day:text-[#6a6156] mt-1 text-xs text-white/65 md:text-sm">
                    Select a shape to continue your custom configuration.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 items-stretch gap-3.5 sm:grid-cols-3 md:gap-5 lg:grid-cols-4 xl:grid-cols-5">
                {catalogShapes.map((catalogShape) => {
                  const svgPath = `/shapes/urns/${(catalogShape.code ?? catalogShape.name).toLowerCase()}.svg`;
                  return (
                    <button
                      key={catalogShape.code ?? catalogShape.name}
                      onClick={() => handleUrnShapeSelect(catalogShape)}
                      className="group day:border-[#dfd7ca] day:bg-white day:shadow-[0_8px_24px_rgba(40,30,20,0.06)] day:hover:border-[#9a742f] day:hover:shadow-[0_14px_34px_rgba(40,30,20,0.12)] relative flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-white/10 bg-[#161412] text-left transition-all duration-300 hover:-translate-y-1 hover:border-[#c49a45]/70 hover:shadow-xl"
                    >
                      <div
                        className={`relative aspect-[4/3] w-full overflow-hidden p-4 md:aspect-square md:p-6 ${
                          useBlackShapePreview
                            ? 'day:border-[#ebe4d8] border-b border-[#ded7ca] bg-gradient-to-b from-[#f5f1e8] to-[#e8e2d5]'
                            : 'day:border-[#ebe4d8] day:from-[#f8f5ee] day:to-[#ede6d8] border-b border-white/8 bg-gradient-to-b from-[#1c1a17] to-[#141210]'
                        }`}
                      >
                        <Image
                          src={svgPath}
                          alt={catalogShape.name}
                          fill
                          className="day:brightness-0 day:invert-0 object-contain p-4 brightness-0 invert-[60%] transition-transform duration-500 ease-out will-change-transform group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 md:p-6"
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                        />
                      </div>
                      <div className="flex flex-1 flex-col gap-2 p-3.5 md:p-4">
                        <h3 className="day:text-[#1a1714] day:group-hover:text-[#9a742f] line-clamp-2 text-center font-serif text-base leading-snug font-normal text-white transition-colors group-hover:text-[#f0d89f] md:text-lg">
                          {catalogShape.name}
                        </h3>
                        <p className="day:border-[#dfd7ca] day:bg-[#f7f4ee] day:text-[#786e61] rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-center text-xs text-white/60">
                          {catalogShape.table.initWidth} ×{' '}
                          {catalogShape.table.initHeight} mm
                        </p>
                        <div className="mt-auto pt-2">
                          <span className="day:border-[#9a742f]/40 day:bg-[#f7f4ee] day:text-[#78541c] day:group-hover:border-[#9a742f] day:group-hover:bg-[#9a742f] day:group-hover:text-white inline-flex min-h-9 w-full items-center justify-between gap-2 rounded-lg border border-[#c49a45]/50 bg-transparent px-3 py-1.5 text-xs font-semibold text-[#f0d89f] transition-all duration-200 group-hover:border-[#c49a45] group-hover:bg-[#c49a45] group-hover:text-[#121110]">
                            <span>Select Shape</span>
                            <ArrowRightIcon className="size-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // Filter shapes based on product type
  // For full-colour plaques (product 32): ONLY landscape and portrait rectangles
  // For other plaques: landscape, portrait, ovals, circle
  // For headstones: EXCLUDE plaque shapes, show all others
  const uniqueShapes = shapes.reduce((acc, shape) => {
    const rectangleShapes = ['landscape.svg', 'portrait.svg'];
    const isDuplicate = acc.some((s) => s.image === shape.image);
    const isPlaqueShape = plaqueShapeImages.includes(shape.image);
    const isRectangleShape = rectangleShapes.includes(shape.image);

    let shouldInclude: boolean;
    if (isFullColourPlaque || isStainlessSteelPlaque) {
      shouldInclude = isRectangleShape;
    } else if (isPlaque) {
      shouldInclude = isPlaqueShape;
    } else if (isTraditionalShapesOnly) {
      shouldInclude = !isPlaqueShape && shape.category === 'traditional';
    } else {
      shouldInclude = !isPlaqueShape;
    }

    if (!isDuplicate && shouldInclude) {
      acc.push(shape);
    }
    return acc;
  }, [] as Shape[]);

  const showCustomProjects =
    supportsConstruction(productId) &&
    (!presetProductId || presetProductId === productId);
  if (showCustomProjects) uniqueShapes.push(pediment, twin);
  const visibleShapeCategories = (
    isTraditionalShapesOnly ? petMiniHeadstoneShapeCategories : shapeCategories
  ).filter(
    (category) =>
      (category.id !== pediment.category || showCustomProjects) &&
      (category.id !== 'custom' || canUseShapeCategoryFilters),
  );
  const normalizedShapeQuery = shapeQuery.trim().toLocaleLowerCase();
  const categoryShapeCounts = Object.fromEntries(
    visibleShapeCategories.map((category) => [
      category.id,
      uniqueShapes.filter((shape) => shape.category === category.id).length,
    ]),
  );
  const filteredShapes = putSerpentineFirst(
    uniqueShapes.filter((shape) => {
      const matchesCategory =
        selectedCategory === 'all' || shape.category === selectedCategory;
      const matchesQuery =
        normalizedShapeQuery.length === 0 ||
        shape.name.toLocaleLowerCase().includes(normalizedShapeQuery);
      return matchesCategory && matchesQuery;
    }),
  );
  const selectedCategoryDetails = visibleShapeCategories.find(
    (category) => category.id === selectedCategory,
  );
  const resultsHeading =
    selectedCategory === 'all'
      ? `${formatShapeCount(filteredShapes.length)} available`
      : `${selectedCategoryDetails?.name ?? 'Shapes'} · ${formatShapeCount(
          filteredShapes.length,
        )}`;

  return (
    <div className="day:bg-[#f7f4ee] min-h-screen bg-[#0c0b0a]">
      {/* Studio Header Section */}
      <DesignerGalleryHeader
        title="Select Your Shape"
        productName={productName}
        description={
          isTraditionalShapesOnly
            ? `Choose from the first 11 traditional shapes available for this${
                isPetMiniHeadstone
                  ? ' pet mini'
                  : isMiniHeadstone
                    ? ' mini'
                    : ' stainless steel'
              } headstone.`
            : 'Choose the outline for your memorial. You can adjust its dimensions and base next, or upload a custom SVG.'
        }
      />

      {/* Category Filter Bar */}
      {canUseShapeCategoryFilters && (
        <div className="day:border-[#dfd7ca] day:bg-[#f7f4ee]/95 sticky top-0 z-20 border-b border-white/10 bg-[#121110]/95 backdrop-blur-md">
          <div className="relative mx-auto max-w-7xl px-4 py-2 md:px-6 md:py-2.5 lg:px-8">
            <div className="-mx-4 flex snap-x items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
              <button
                onClick={() => setSelectedCategory('all')}
                aria-pressed={selectedCategory === 'all'}
                className={`min-h-9 shrink-0 snap-start rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide transition-all duration-200 md:text-sm ${
                  selectedCategory === 'all'
                    ? 'day:border-[#9a742f] day:bg-[#9a742f] day:text-white border-[#c49a45] bg-[#c49a45] text-[#121110] shadow-sm'
                    : 'day:border-[#d6cebf] day:bg-[#eee8dc]/70 day:text-[#5a5248] day:hover:border-[#9a742f]/50 day:hover:bg-[#e7e0d2] day:hover:text-[#1a1714] border-white/15 bg-white/[0.04] text-white/75 hover:border-[#c49a45]/50 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <span>All Shapes</span>
                <span
                  className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                    selectedCategory === 'all'
                      ? 'day:bg-white/20 day:text-white bg-black/20 text-[#121110]'
                      : 'day:bg-[#dfd7ca] day:text-[#6a6156] bg-white/10 text-white/60'
                  }`}
                >
                  {uniqueShapes.length}
                </span>
              </button>
              {visibleShapeCategories.map((category) => {
                const count = categoryShapeCounts[category.id] ?? 0;
                const isSelected = selectedCategory === category.id;
                return (
                  <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    aria-pressed={isSelected}
                    className={`min-h-9 shrink-0 snap-start rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide transition-all duration-200 md:text-sm ${
                      isSelected
                        ? 'day:border-[#9a742f] day:bg-[#9a742f] day:text-white border-[#c49a45] bg-[#c49a45] text-[#121110] shadow-sm'
                        : 'day:border-[#d6cebf] day:bg-[#eee8dc]/70 day:text-[#5a5248] day:hover:border-[#9a742f]/50 day:hover:bg-[#e7e0d2] day:hover:text-[#1a1714] border-white/15 bg-white/[0.04] text-white/75 hover:border-[#c49a45]/50 hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    <span>{category.name}</span>
                    {category.id !== 'custom' && (
                      <span
                        className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                          isSelected
                            ? 'day:bg-white/20 day:text-white bg-black/20 text-[#121110]'
                            : 'day:bg-[#dfd7ca] day:text-[#6a6156] bg-white/10 text-white/60'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Shapes Grid Section */}
      <div className="mx-auto max-w-7xl px-4 pt-4 pb-20 md:px-6 md:pt-5 lg:px-8">
        {selectedCategory !== 'custom' && (
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between md:mb-5">
            <h2 className="day:text-[#1a1714] font-serif text-xl font-normal tracking-tight text-white md:text-2xl">
              {resultsHeading}
            </h2>
            <label className="relative block w-full sm:max-w-xs">
              <span className="sr-only">Search shapes by name</span>
              <MagnifyingGlassIcon
                className="day:text-[#756c62] pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/45"
                aria-hidden="true"
              />
              <input
                type="search"
                value={shapeQuery}
                onChange={(event) => setShapeQuery(event.target.value)}
                placeholder="Search shapes…"
                className="day:border-[#dfd7ca] day:bg-white day:text-[#1a1714] day:placeholder:text-[#8a8175] day:focus:border-[#9a742f] h-9 w-full rounded-full border border-white/15 bg-white/[0.04] pr-4 pl-10 text-xs text-white outline-none placeholder:text-white/45 focus:border-[#c49a45] focus:ring-2 focus:ring-[#c49a45]/20 md:text-sm"
              />
            </label>
          </div>
        )}

        {selectedCategory === 'custom' ? (
          /* Custom Upload Section */
          <div className="py-8">
            <input
              ref={fileInputRef}
              type="file"
              accept=".svg,image/svg+xml"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="mx-auto max-w-2xl">
              <button
                onClick={handleCustomUpload}
                className="group day:border-[#d6cebf] day:bg-white day:shadow-sm day:hover:border-[#9a742f] relative w-full overflow-hidden rounded-2xl border border-dashed border-white/20 bg-[#161412] p-10 text-center transition-all duration-300 hover:border-[#c49a45]/70 hover:bg-white/[0.02]"
              >
                <div className="flex flex-col items-center gap-4">
                  <div className="day:bg-[#9a742f]/10 day:text-[#9a742f] flex size-14 items-center justify-center rounded-full bg-[#c49a45]/10 text-[#c49a45]">
                    <ArrowUpTrayIcon className="size-7" />
                  </div>
                  <div>
                    <h3 className="day:text-[#1a1714] font-serif text-xl font-normal text-white">
                      Upload Custom SVG Shape
                    </h3>
                    <p className="day:text-[#5a5248] mt-1.5 text-xs text-stone-300 md:text-sm">
                      Click to browse or drag and drop your SVG outline file
                      here
                    </p>
                    <span className="day:border-[#dfd7ca] day:bg-[#f7f4ee] day:text-[#786e61] mt-3 inline-block rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-white/60">
                      Accepted format: .svg vector outline
                    </span>
                  </div>
                </div>
              </button>

              <div className="day:border-[#dfd7ca] day:bg-white day:shadow-sm mt-6 rounded-2xl border border-white/10 bg-[#161412] p-6">
                <h4 className="day:text-[#1a1714] mb-3 flex items-center gap-2 font-serif text-base font-medium text-white">
                  <InformationCircleIcon className="day:text-[#9a742f] size-5 text-[#c49a45]" />
                  SVG Design Specifications
                </h4>
                <ul className="day:text-[#5a5248] space-y-2 text-xs leading-relaxed text-stone-300 md:text-sm">
                  <li>• Vector file must be in standard SVG format.</li>
                  <li>
                    • Recommended aspect ratio: 400×600px or proportional
                    memorial dimensions.
                  </li>
                  <li>
                    • Use simple closed paths for optimal 3D extrusion and stone
                    carving.
                  </li>
                  <li>
                    • Avoid embedded raster images, clipping masks, or gradient
                    filters.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        ) : filteredShapes.length === 0 ? (
          <div className="py-20 text-center">
            <h3 className="day:text-[#1a1714] font-serif text-xl font-normal text-white md:text-2xl">
              {normalizedShapeQuery
                ? `No shapes match “${shapeQuery.trim()}”`
                : 'No shapes found'}
            </h3>
            <p className="day:text-[#5a5248] mt-2 text-xs text-stone-300 md:text-sm">
              {normalizedShapeQuery
                ? 'Try another name or reset the search.'
                : 'Try choosing another category.'}
            </p>
            {normalizedShapeQuery && (
              <button
                type="button"
                onClick={() => setShapeQuery('')}
                className="day:border-[#9a742f] day:bg-[#9a742f] day:text-white day:hover:bg-[#856325] mt-5 inline-flex min-h-10 items-center justify-center rounded-lg border border-[#c49a45] bg-[#c49a45] px-5 text-xs font-semibold text-[#121110] transition-colors hover:bg-[#d5ad55] md:text-sm"
              >
                Reset search
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 items-stretch gap-3.5 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5">
              {filteredShapes.map((shape) => {
                const isSelected =
                  selectedShapeId === shape.id ||
                  (!selectedShapeId &&
                    currentShapeUrl != null &&
                    currentShapeUrl.endsWith(`/${shape.image}`));
                // Plaque shapes (ovals and circle) are in /shapes/masks/, others in /shapes/headstones/
                const plaqueShapes = [
                  'oval_horizontal.svg',
                  'oval_vertical.svg',
                  'circle.svg',
                ];
                const isPlaqueShape = plaqueShapes.includes(shape.image);
                const shapeUrl = isPlaqueShape
                  ? `/shapes/masks/${shape.image}`
                  : `/shapes/headstones/${shape.image}`;
                return (
                  <article
                    key={shape.id}
                    className={`group relative flex h-full flex-col overflow-hidden rounded-xl border transition-all duration-250 hover:-translate-y-0.5 motion-reduce:transform-none ${
                      isSelected
                        ? 'day:border-[#9a742f] day:bg-white day:shadow-[0_8px_20px_rgba(154,116,47,0.14)] day:ring-1 day:ring-[#9a742f] border-[#c49a45] bg-[#161412] ring-1 ring-[#c49a45]'
                        : 'day:border-[#dfd7ca] day:bg-white day:hover:border-[#9a742f] day:hover:shadow-[0_10px_24px_rgba(40,30,20,0.09)] border-white/10 bg-[#161412] hover:border-[#c49a45]/70 hover:shadow-lg'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={
                        (shape.id === pediment.id || shape.id === twin.id) &&
                        readyProductId !== productId
                      }
                      onClick={() => handleShapeSelect(shape)}
                      aria-pressed={isSelected}
                      className="flex w-full flex-1 cursor-pointer flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#9a742f]"
                    >
                      <div
                        className={`relative aspect-[4/3] w-full overflow-hidden ${
                          useBlackShapePreview
                            ? 'bg-gradient-to-b from-[#f6f2e9] to-[#ece5d7]'
                            : 'day:from-[#f7f4ec] day:to-[#eee7d8] bg-gradient-to-b from-[#1c1a17] to-[#141210]'
                        }`}
                      >
                        {isSelected && (
                          <span
                            className="day:bg-[#9a742f] day:text-white absolute top-2.5 right-2.5 z-10 flex size-6 items-center justify-center rounded-full bg-[#c49a45] text-[#121110] shadow-sm"
                            aria-label="Selected shape"
                          >
                            <CheckIcon
                              className="size-3.5 stroke-[2.5]"
                              aria-hidden="true"
                            />
                          </span>
                        )}
                        <Image
                          src={shapeUrl}
                          alt={shape.name}
                          fill
                          className={`object-contain p-5 brightness-0 transition-transform duration-500 ease-out will-change-transform group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 md:p-6 ${
                            useBlackShapePreview
                              ? 'opacity-[0.86] drop-shadow-[0_8px_10px_rgba(30,24,18,0.18)]'
                              : 'day:invert-0 day:opacity-[0.86] day:drop-shadow-[0_6px_8px_rgba(30,24,18,0.14)] drop-shadow-[0_8px_6px_rgba(0,0,0,0.55)] invert-[68%]'
                          }`}
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                        />
                      </div>

                      <div className="flex flex-1 flex-col justify-center px-3 py-2.5 md:py-3">
                        <h3 className="day:text-[#1a1714] day:group-hover:text-[#9a742f] text-center font-serif text-sm leading-snug font-normal text-white transition-colors group-hover:text-[#f0d89f] md:text-base">
                          {shape.name}
                        </h3>
                      </div>
                    </button>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Category Info Cards */}
      {selectedCategory !== 'all' && selectedCategory !== 'custom' && (
        <div className="mx-auto max-w-7xl px-4 pb-12 md:px-6 lg:px-8">
          {visibleShapeCategories
            .filter((cat) => cat.id === selectedCategory)
            .map((category) => (
              <div
                key={category.id}
                className="day:border-[#dfd7ca] day:bg-white day:shadow-sm rounded-2xl border border-white/10 bg-[#161412] p-6 text-center md:p-8"
              >
                <h3 className="day:text-[#1a1714] font-serif text-xl font-normal text-white md:text-2xl">
                  {category.name} Shapes
                </h3>
                <p className="day:text-[#5a5248] mx-auto mt-2 max-w-xl text-xs leading-relaxed text-stone-300 md:text-sm">
                  {category.description}
                </p>
              </div>
            ))}
        </div>
      )}

      {/* Bottom Studio Guidance */}
      <div className="mx-auto max-w-7xl px-4 pb-16 md:px-6 lg:px-8">
        <div className="day:border-[#dfd7ca] day:bg-white day:shadow-sm rounded-2xl border border-white/10 bg-[#161412] p-6 text-center md:p-8">
          <h3 className="day:text-[#1a1714] font-serif text-xl font-normal text-white md:text-2xl">
            Need help choosing or creating a custom shape?
          </h3>
          <p className="day:text-[#5a5248] mx-auto mt-2 max-w-xl text-xs leading-relaxed text-stone-300 md:text-sm">
            Our specialists can advise on cemetery sizing limits, traditional
            carving outlines, and custom architectural shapes.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/contact"
              className="day:border-[#9a742f] day:bg-[#9a742f] day:text-white day:hover:bg-[#856325] inline-flex items-center gap-2 rounded-lg border border-[#c49a45] bg-[#c49a45] px-4 py-2 text-xs font-semibold text-[#121110] transition-colors hover:bg-[#d5ad55] md:text-sm"
            >
              Consult a Specialist
            </Link>
            <button
              type="button"
              onClick={() => setSelectedCategory('custom')}
              className="day:border-[#d6cebf] day:bg-[#f7f4ee] day:text-[#5a5248] day:hover:bg-[#eee8dc] day:hover:text-[#1a1714] inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/[0.08] md:text-sm"
            >
              Upload Custom SVG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
