'use client';

import React from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useHeadstoneStore, type ShapeOption } from '#/lib/headstone-store';
import { isContourSupported } from '#/components/three/InsetContourLine';
import { putSerpentineFirst } from '#/lib/shape-ordering';
import { getDesignerTemplateHref } from '#/lib/designer-product-routes';
import { DesignerOptionButton } from '#/components/designer/ui/DesignerControl';

type ShapeSelectorProps = {
  shapes: ShapeOption[];
  disableInternalScroll?: boolean;
  navigateAfterSelect?: boolean;
};

const headstoneShapeCategories = [
  { id: 'all', label: 'All' },
  { id: 'traditional', label: 'Traditional' },
  { id: 'modern', label: 'Modern' },
  { id: 'military', label: 'Military' },
  { id: 'first-responders', label: 'First Responders' },
] as const;

const filenameFromCatalogUrl = (url?: string) => url?.split('/').pop() ?? '';

const getPetRockPreviewSrc = (code?: string, url?: string) => {
  const filename = filenameFromCatalogUrl(url);
  if (code === 'Bowl-Cat' || filename === 'pet_bowl_cat.jpg') {
    return '/shapes/headstones/cat_bowl_a.svg';
  }
  if (code === 'Bowl' || filename === 'bowl.jpg') {
    return '/shapes/headstones/pet_bowl_a.svg';
  }
  return filename
    ? `/shapes/headstones/${filename}`
    : '/shapes/headstones/pet_bone.svg';
};

const getPetRockShapeUrl = (code?: string, url?: string) => {
  const filename = filenameFromCatalogUrl(url);
  if (code === 'Bowl-Cat' || filename === 'pet_bowl_cat.jpg') {
    return '/shapes/headstones/pet_bowl_outline.svg?petRock=cat';
  }
  if (code === 'Bowl' || filename === 'bowl.jpg') {
    return '/shapes/headstones/pet_bowl_outline.svg?petRock=dog';
  }
  return filename
    ? `/shapes/headstones/${filename}`
    : '/shapes/headstones/pet_bone.svg';
};

export default function ShapeSelector({
  shapes,
  disableInternalScroll = false,
  navigateAfterSelect = true,
}: ShapeSelectorProps) {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = React.useState('all');
  const setShapeUrl = useHeadstoneStore((s) => s.setShapeUrl);
  const setWidthMm = useHeadstoneStore((s) => s.setWidthMm);
  const setHeightMm = useHeadstoneStore((s) => s.setHeightMm);
  const currentShapeUrl = useHeadstoneStore((s) => s.shapeUrl);
  const isPlaque = useHeadstoneStore(
    (s) => s.catalog?.product?.type === 'plaque',
  );
  const isUrn = useHeadstoneStore((s) => s.catalog?.product?.type === 'urn');
  const isFullColourPlaque = useHeadstoneStore(
    (s) => s.catalog?.product?.id === '32',
  );
  const catalogShapes =
    useHeadstoneStore((s) => s.catalog?.product.shapes) ?? [];
  const showInsetContour = useHeadstoneStore((s) => s.showInsetContour);
  const setShowInsetContour = useHeadstoneStore((s) => s.setShowInsetContour);
  const productId = useHeadstoneStore((s) => s.productId);
  const isPetRock = productId === '135';
  // Filter shapes based on product type
  const filteredShapes = React.useMemo(() => {
    const rectangleShapes = ['landscape.svg', 'portrait.svg'];
    const allPlaqueShapes = [
      ...rectangleShapes,
      'oval_horizontal.svg',
      'oval_vertical.svg',
      'circle.svg',
    ];
    const productShapes = shapes.filter((shape) => {
      const img = shape.image ?? '';
      if (isFullColourPlaque) return rectangleShapes.includes(img);
      if (isPlaque) return allPlaqueShapes.includes(img);
      return !allPlaqueShapes.includes(img);
    });
    const categoryShapes =
      !isPlaque && selectedCategory !== 'all'
        ? productShapes.filter((shape) => shape.category === selectedCategory)
        : productShapes;
    return putSerpentineFirst(categoryShapes);
  }, [shapes, isPlaque, isFullColourPlaque, selectedCategory]);

  // Urn and pet rock products use catalog shapes from XML, not the static DB list.
  if (isUrn || isPetRock) {
    const visibleCatalogShapes = isPetRock
      ? catalogShapes.filter((shape) => shape.code !== 'Portrait')
      : catalogShapes;

    return (
      <div className="space-y-3">
        <div
          className={`grid grid-cols-3 gap-2 pr-2 ${disableInternalScroll ? '' : 'custom-scrollbar overflow-y-auto'}`}
        >
          {visibleCatalogShapes.map((catalogShape) => {
            const svgPath = isPetRock
              ? getPetRockShapeUrl(catalogShape.code, catalogShape.url)
              : `/shapes/urns/${(catalogShape.code ?? catalogShape.name).toLowerCase()}.svg`;
            const previewPath = isPetRock
              ? getPetRockPreviewSrc(catalogShape.code, catalogShape.url)
              : svgPath;
            const isSelected = currentShapeUrl === svgPath;
            return (
              <button
                key={catalogShape.code ?? catalogShape.name}
                onClick={() => {
                  setShapeUrl(svgPath);
                  setWidthMm(catalogShape.table.initWidth);
                  setHeightMm(catalogShape.table.initHeight);
                  if (navigateAfterSelect) {
                    router.push(getDesignerTemplateHref(productId));
                  }
                }}
                className="group relative cursor-pointer"
                title={catalogShape.name}
              >
                <div
                  className={`relative aspect-square transition-all ${
                    isSelected
                      ? 'border-2 border-[#D7B356]'
                      : 'border-2 border-transparent group-hover:border-[#D7B356]'
                  }`}
                >
                  <Image
                    src={previewPath}
                    alt={catalogShape.name}
                    fill
                    className="day:brightness-0 object-contain"
                    sizes="100px"
                  />
                  {isSelected && (
                    <div className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#D7B356]">
                      <svg
                        className="h-2.5 w-2.5 text-black"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={3}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-center p-2">
                  <div
                    className={`line-clamp-2 text-center text-xs ${isSelected ? 'day:text-[#8a641c] text-[#D7B356]' : 'day:text-[#514a43] text-slate-200'}`}
                  >
                    {catalogShape.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const getShapeUrl = (shape: ShapeOption) => {
    if (shape.image) {
      return shape.image.startsWith('/')
        ? shape.image
        : `/shapes/headstones/${shape.image}`;
    }
    return shape.previewUrl ?? null;
  };

  const handleShapeSelect = (shape: ShapeOption) => {
    const shapeUrl = getShapeUrl(shape);
    if (!shapeUrl) {
      return;
    }
    setShapeUrl(shapeUrl);
    if (navigateAfterSelect) router.push(getDesignerTemplateHref(productId));
  };

  return (
    <div className="space-y-3">
      {!isPlaque && (
        <div className="flex touch-pan-x snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {headstoneShapeCategories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setSelectedCategory(category.id)}
              aria-pressed={selectedCategory === category.id}
              className={`shrink-0 snap-start rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--designer-focus)] ${
                selectedCategory === category.id
                  ? 'border-[#D7B356] bg-[#D7B356] text-slate-950'
                  : 'day:border-[#bdb4a6] day:text-[#514a43] day:hover:border-[#9a742f] day:hover:bg-white/55 day:hover:text-[#302719] border-white/15 text-slate-300 hover:border-[#D7B356]/60 hover:text-white'
              }`}
            >
              {category.label}
            </button>
          ))}
        </div>
      )}
      {/* Show the contour option only for shapes that support it. */}
      {!isPlaque && isContourSupported(currentShapeUrl) && (
        <div className="px-1 py-1">
          <div
            role="group"
            aria-label="Inset contour border"
            className="flex items-center gap-2"
          >
            <div className="mr-auto min-w-0 text-xs font-medium text-[var(--designer-text-muted)]">
              Inset Contour Border
            </div>
            {[
              { label: 'Off', value: false },
              { label: 'On', value: true },
            ].map((option) => (
              <DesignerOptionButton
                key={option.label}
                selected={showInsetContour === option.value}
                onClick={() => setShowInsetContour(option.value)}
                className="min-w-20 rounded-md px-3 py-1.5 text-xs font-semibold"
              >
                {option.label}
              </DesignerOptionButton>
            ))}
          </div>
        </div>
      )}
      <div
        className={`grid grid-cols-3 gap-2 pr-2 ${disableInternalScroll ? '' : 'custom-scrollbar overflow-y-auto'}`}
      >
        {filteredShapes.map((shape) => {
          const shapeUrl = getShapeUrl(shape);
          const isSelected = shapeUrl ? currentShapeUrl === shapeUrl : false;
          const coverSrc = shapeUrl ?? '/shapes/headstones/square.svg';

          return (
            <button
              key={shape.id}
              onClick={() => handleShapeSelect(shape)}
              className="group relative cursor-pointer disabled:cursor-not-allowed"
              title={shape.name}
              disabled={!shapeUrl}
            >
              {/* Shape Image */}
              <div
                className={`relative aspect-square transition-all ${
                  isSelected
                    ? 'border-2 border-[#D7B356]'
                    : 'border-2 border-transparent group-hover:border-[#D7B356]'
                }`}
              >
                <Image
                  src={coverSrc}
                  alt={shape.name}
                  fill
                  className="day:brightness-0 object-contain"
                  sizes="100px"
                />
                {isSelected && (
                  <div className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#D7B356]">
                    <svg
                      className="h-2.5 w-2.5 text-black"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={3}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                )}
              </div>

              {/* Shape Name */}
              <div className="flex items-center justify-center p-2">
                <div
                  className={`line-clamp-2 text-center text-xs ${isSelected ? 'day:text-[#8a641c] text-[#D7B356]' : 'day:text-[#514a43] text-slate-200'}`}
                >
                  {shape.name}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
