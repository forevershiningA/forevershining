'use client';

import DesignerRangeInput from '#/components/designer/ui/DesignerRangeInput';

import React, {
  useEffect,
  useMemo,
  useState,
  useRef,
  useCallback,
} from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowUpTrayIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  NoSymbolIcon,
} from '@heroicons/react/24/outline';
import {
  useHeadstoneStore,
  type Material as MaterialOption,
} from '#/lib/headstone-store';
import SegmentedControl from '#/components/ui/SegmentedControl';
import { DesignerOptionButton } from '#/components/designer/ui/DesignerControl';
import { getDesignerProductStepHref } from '#/lib/designer-product-routes';
import { bronzes, data } from '#/app/_internal/_data';
import { resolveMaterialAssetPath } from '#/lib/material-utils';
import { preloadSceneTexture } from '#/lib/preload-texture';
import { useImageCropState } from './useImageCropState';
import type { MaskShape } from '#/lib/image-mask';
import { isContourSupported } from '#/components/three/InsetContourLine';

type MaterialSelectorProps = {
  materials: MaterialOption[];
  disableInternalScroll?: boolean;
  forceTarget?: 'headstone' | 'base' | 'ledger' | 'kerbset';
};

export default function MaterialSelector({
  materials,
  disableInternalScroll = false,
  forceTarget,
}: MaterialSelectorProps) {
  const router = useRouter();
  const setHeadstoneMaterialUrl = useHeadstoneStore(
    (s) => s.setHeadstoneMaterialUrl,
  );
  const setBaseMaterialUrl = useHeadstoneStore((s) => s.setBaseMaterialUrl);
  const setLedgerMaterialUrl = useHeadstoneStore((s) => s.setLedgerMaterialUrl);
  const setKerbsetMaterialUrl = useHeadstoneStore(
    (s) => s.setKerbsetMaterialUrl,
  );
  const setIsMaterialChange = useHeadstoneStore((s) => s.setIsMaterialChange);
  const currentHeadstoneMaterialUrl = useHeadstoneStore(
    (s) => s.headstoneMaterialUrl,
  );
  const currentBaseMaterialUrl = useHeadstoneStore((s) => s.baseMaterialUrl);
  const currentLedgerMaterialUrl = useHeadstoneStore(
    (s) => s.ledgerMaterialUrl,
  );
  const currentKerbsetMaterialUrl = useHeadstoneStore(
    (s) => s.kerbsetMaterialUrl,
  );
  const selected = useHeadstoneStore((s) => s.selected);
  const editingObject = useHeadstoneStore((s) => s.editingObject);
  const setEditingObject = useHeadstoneStore((s) => s.setEditingObject);
  const setSelected = useHeadstoneStore((s) => s.setSelected);
  const catalog = useHeadstoneStore((s) => s.catalog);
  const productId = useHeadstoneStore((s) => s.productId);
  const selectSizeHref = getDesignerProductStepHref('select-size', productId);
  const showBase = useHeadstoneStore((s) => s.showBase);
  const showLedger = useHeadstoneStore((s) => s.showLedger);
  const showKerbset = useHeadstoneStore((s) => s.showKerbset);
  const widthMm = useHeadstoneStore((s) => s.widthMm);
  const heightMm = useHeadstoneStore((s) => s.heightMm);
  const setCropCanvasData = useHeadstoneStore((s) => s.setCropCanvasData);
  const shapeUrl = useHeadstoneStore((s) => s.shapeUrl);
  const showInsetContour = useHeadstoneStore((s) => s.showInsetContour);
  const insetContourColor = useHeadstoneStore((s) => s.insetContourColor);
  const setInsetContourColor = useHeadstoneStore((s) => s.setInsetContourColor);
  const isPlaque = catalog?.product.type === 'plaque';
  const isBronzePlaque = productId === '5';
  const isFullColourPlaque = productId === '32';
  const isStainlessSteel = productId === '52';
  const isUrn = catalog?.product.type === 'urn';
  const usesBackgrounds = isFullColourPlaque || isUrn;
  const isGraniteSwatchCarousel = !usesBackgrounds && !isBronzePlaque;
  const isFullMonument = catalog?.product.type === 'full-monument';
  const isTraditionalEngravedHeadstone =
    productId === '124' || catalog?.product.id === '124';
  const activeMaterialTarget = forceTarget ?? editingObject;
  const hasSandblastedShapeOutline = React.useMemo(() => {
    const shapePath = shapeUrl?.split(/[?#]/)[0];
    return data.shapes.some(
      (shape) =>
        shapePath === `/shapes/headstones/${shape.image}` &&
        shape.sandblastedBorders === true,
    );
  }, [shapeUrl]);
  const showInsetContourColor =
    isTraditionalEngravedHeadstone &&
    activeMaterialTarget === 'headstone' &&
    (hasSandblastedShapeOutline ||
      (showInsetContour && isContourSupported(shapeUrl)));
  const [bgTab, setBgTab] = React.useState<'background' | 'color'>(
    'background',
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const outlineColorsRef = useRef<HTMLDivElement>(null);

  // Background crop state using the existing crop system
  const {
    uploadedImage,
    showCropSection,
    setShowCropSection,
    selectedMask,
    setSelectedMask,
    cropScale,
    setCropScale,
    cropRotation,
    setCropRotation,
    flipX,
    setFlipX,
    flipY,
    setFlipY,
    maskMetrics,
    cropArea,
    setCropArea,
    hasFixedSizes,
    allowFreeformHandles,
    resetCropState,
    openUploadForImage,
  } = useImageCropState();

  // Set mask to rectangle matching plaque orientation
  const isLandscape = widthMm > heightMm;
  useEffect(() => {
    if (showCropSection) {
      const mask: MaskShape = isLandscape ? 'rectangle' : 'square';
      setSelectedMask(mask);
    }
  }, [showCropSection, isLandscape, setSelectedMask]);

  // Update crop canvas data in store when crop state changes
  const updateCropAreaCallback = useCallback(
    (newCropArea: typeof cropArea) => {
      setCropArea(newCropArea);
    },
    [setCropArea],
  );

  useEffect(() => {
    if (showCropSection && uploadedImage) {
      setCropCanvasData({
        uploadedImage,
        selectedMask,
        cropColorMode: 'full',
        cropScale,
        cropRotation,
        flipX,
        flipY,
        cropArea,
        hasFixedSizes,
        allowFreeformHandles,
        maskMetrics,
        updateCropArea: updateCropAreaCallback,
      });
    }
    // Don't clear on unmount — let handleApplyBackground or handleCancelCrop clear it
  }, [
    showCropSection,
    uploadedImage,
    selectedMask,
    cropScale,
    cropRotation,
    flipX,
    flipY,
    cropArea,
    hasFixedSizes,
    allowFreeformHandles,
    maskMetrics,
    setCropCanvasData,
    updateCropAreaCallback,
  ]);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    if (file.size > 10 * 1024 * 1024) {
      alert('Image size must be less than 10 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const imageUrl = e.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        openUploadForImage(imageUrl, { width: img.width, height: img.height });
      };
      img.src = imageUrl;
    };
    reader.readAsDataURL(file);
    // Reset input so re-selecting the same file works
    event.target.value = '';
  };

  const handleApplyBackground = async () => {
    if (!uploadedImage) return;

    try {
      // Create canvas for processing
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.src = uploadedImage;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      // Calculate crop area in pixels
      const cropX = (cropArea.x / 100) * img.width;
      const cropY = (cropArea.y / 100) * img.height;
      const cropW = (cropArea.width / 100) * img.width;
      const cropH = (cropArea.height / 100) * img.height;

      canvas.width = cropW;
      canvas.height = cropH;

      // Apply transforms
      ctx.save();
      ctx.translate(cropW / 2, cropH / 2);
      ctx.rotate((cropRotation * Math.PI) / 180);
      ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      ctx.scale(cropScale / 100, cropScale / 100);
      ctx.drawImage(
        img,
        cropX,
        cropY,
        cropW,
        cropH,
        -cropW / 2,
        -cropH / 2,
        cropW,
        cropH,
      );
      ctx.restore();

      // Upload the cropped JPEG to wiecznapamiec.pl via the proxy API route.
      const blob = await new Promise<Blob | null>((res) =>
        canvas.toBlob(res, 'image/jpeg', 0.92),
      );
      if (!blob) throw new Error('canvas.toBlob returned null');

      const form = new FormData();
      form.append(
        'file',
        new File([blob], 'background.jpg', { type: 'image/jpeg' }),
      );

      const response = await fetch('/api/upload-background', {
        method: 'POST',
        body: form,
      });
      if (!response.ok) throw new Error(`Upload failed: ${response.status}`);
      const { url } = (await response.json()) as { url: string };

      setIsMaterialChange(true);
      setHeadstoneMaterialUrl(url);
      setTimeout(() => setIsMaterialChange(false), 100);

      // Reset crop state
      setCropCanvasData(null);
      resetCropState();
    } catch (error) {
      console.error('Failed to process background image:', error);
    }
  };

  const handleCancelCrop = () => {
    setCropCanvasData(null);
    resetCropState();
  };

  const buildTextureUrl = (material: MaterialOption) => {
    const basePath = isBronzePlaque
      ? '/textures/phoenix/l/'
      : '/textures/forever/l/';
    return (
      resolveMaterialAssetPath(material.textureUrl, basePath) ??
      resolveMaterialAssetPath(material.image, basePath)
    );
  };

  const buildThumbnailUrl = (
    material: MaterialOption,
    fallbackTexture: string | null,
  ) => {
    const basePath = isBronzePlaque
      ? '/textures/phoenix/l/'
      : '/textures/forever/l/';
    const thumb = resolveMaterialAssetPath(material.thumbnailUrl, basePath);
    if (thumb) {
      return thumb;
    }
    return fallbackTexture;
  };

  // Use bronze materials for Bronze Plaque (id 5), otherwise use regular materials
  const displayMaterials = useMemo(() => {
    if (isBronzePlaque) {
      return bronzes.map((b) => ({
        id: b.id,
        name: b.name,
        image: b.image,
        category: 'bronze',
      }));
    }
    if (usesBackgrounds) {
      return materials.filter((m) => m.category === bgTab);
    }
    return materials;
  }, [isBronzePlaque, usesBackgrounds, materials, bgTab]);

  const twinOverview = useHeadstoneStore(
    (s) => s.construction?.id === 'twin-gable' && s.overviewRequest > 0,
  );
  // Keep the material tab open without reselecting a stone after a double-click.
  useEffect(() => {
    if (twinOverview) return;
    if (forceTarget) {
      if (editingObject !== forceTarget) {
        setEditingObject(forceTarget);
      }
      if (selected !== forceTarget) {
        setSelected(forceTarget);
      }
      return;
    }
    if (selected !== editingObject) {
      setSelected(editingObject);
    }
  }, [
    editingObject,
    forceTarget,
    selected,
    setEditingObject,
    setSelected,
    twinOverview,
  ]);

  useEffect(() => {
    if (isPlaque && editingObject !== 'headstone') {
      setEditingObject('headstone');
      setSelected('headstone');
    }
  }, [editingObject, isPlaque, setEditingObject, setSelected]);

  // Initialise SS plaque to brushed finish when the URL isn't already one of the two SS swatches
  const isStainlessFinishUrl = (url: string | null | undefined) =>
    url?.includes('ss-swatch') ?? false;
  const normalizeStainlessFinishUrl = (url: string | null | undefined) => {
    if (url?.includes('high-polished-ss-swatch'))
      return '/textures/forever/l/high-polished-ss-swatch.webp';
    return '/textures/forever/l/brushed-ss-swatch.webp';
  };
  useEffect(() => {
    if (
      isStainlessSteel &&
      !isStainlessFinishUrl(currentHeadstoneMaterialUrl)
    ) {
      setHeadstoneMaterialUrl('/textures/forever/l/brushed-ss-swatch.webp');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStainlessSteel]);

  // Determine current material URL based on what's being edited
  const materialTarget = forceTarget ?? editingObject;
  const currentMaterialUrl =
    materialTarget === 'base'
      ? currentBaseMaterialUrl
      : materialTarget === 'ledger'
        ? currentLedgerMaterialUrl
        : materialTarget === 'kerbset'
          ? currentKerbsetMaterialUrl
          : currentHeadstoneMaterialUrl;

  const selectedMaterialName =
    displayMaterials.find(
      (material) => buildTextureUrl(material) === currentMaterialUrl,
    )?.name ?? null;

  const targetOptions = useMemo(() => {
    if (isPlaque) {
      return [{ label: 'Headstone', value: 'headstone' }];
    }

    const options: { label: string; value: string }[] = [
      { label: 'Headstone', value: 'headstone' },
    ];

    if (showBase) {
      options.push({ label: 'Base', value: 'base' });
    }
    if (isFullMonument && showLedger) {
      options.push({ label: 'Ledger', value: 'ledger' });
    }
    if (isFullMonument && showKerbset) {
      options.push({ label: 'Kerbset', value: 'kerbset' });
    }

    return options;
  }, [isFullMonument, isPlaque, showBase, showKerbset, showLedger]);

  const handleMaterialSelect = async (material: MaterialOption) => {
    const materialUrl = buildTextureUrl(material);
    if (!materialUrl) {
      return;
    }

    setIsMaterialChange(true);
    await preloadSceneTexture(materialUrl);
    const targetObject = isPlaque
      ? 'headstone'
      : (forceTarget ?? editingObject);

    if (targetObject === 'base') {
      setBaseMaterialUrl(materialUrl);
    } else if (targetObject === 'ledger') {
      setLedgerMaterialUrl(materialUrl);
    } else if (targetObject === 'kerbset') {
      setKerbsetMaterialUrl(materialUrl);
    } else {
      setHeadstoneMaterialUrl(materialUrl);
    }

    setSelected(targetObject);
    setEditingObject(targetObject);

    setTimeout(() => setIsMaterialChange(false), 100);
  };

  // Resize helper — keeps center fixed, maintains aspect ratio
  const resizeCropArea = (newHeight: number) => {
    setCropArea((prev) => {
      const centerX = prev.x + prev.width / 2;
      const centerY = prev.y + prev.height / 2;
      const currentAspectRatio = prev.width / prev.height;
      const newWidth = newHeight * currentAspectRatio;
      return {
        x: centerX - newWidth / 2,
        y: centerY - newHeight / 2,
        width: newWidth,
        height: newHeight,
      };
    });
  };

  const BRUSHED_URL = '/textures/forever/l/brushed-ss-swatch.webp';
  const POLISHED_URL = '/textures/forever/l/high-polished-ss-swatch.webp';

  if (isStainlessSteel) {
    const ssFinishes = [
      { label: 'Brushed Finish', url: BRUSHED_URL },
      { label: 'Highly Polished Finish', url: POLISHED_URL },
    ];
    const activeSsUrl = isStainlessFinishUrl(currentHeadstoneMaterialUrl)
      ? normalizeStainlessFinishUrl(currentHeadstoneMaterialUrl)
      : BRUSHED_URL;

    return (
      <div className="space-y-3">
        <div className="text-xs font-medium tracking-[0.16em] text-white/50 uppercase">
          Finish
        </div>
        <div className="grid grid-cols-2 gap-2">
          {ssFinishes.map(({ label, url }) => {
            const isSelected = activeSsUrl === url;
            return (
              <button
                key={url}
                onClick={() => {
                  setIsMaterialChange(true);
                  setHeadstoneMaterialUrl(url);
                  setSelected('headstone');
                  setEditingObject('headstone');
                  setTimeout(() => setIsMaterialChange(false), 100);
                }}
                className={`group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                  isSelected
                    ? 'day:border-[#9a742f] day:bg-white day:shadow-[0_8px_24px_rgba(154,116,47,0.18)] day:ring-2 day:ring-[#9a742f] border-[#c49a45] bg-[#161412] shadow-[0_8px_20px_rgba(196,154,69,0.25)] ring-2 ring-[#c49a45]'
                    : 'day:border-[#dfd7ca] day:bg-white day:shadow-[0_4px_16px_rgba(40,30,20,0.06)] day:hover:border-[#9a742f] border-white/10 bg-[#161412] hover:border-[#c49a45]/70'
                }`}
                title={label}
              >
                <div className="day:border-[#ebe4d8] day:bg-gradient-to-b day:from-[#f8f5ee] day:to-[#ede6d8] relative aspect-square overflow-hidden border-b border-white/8 bg-gradient-to-b from-[#1c1a17] to-[#141210]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={label}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out will-change-transform group-hover:scale-105"
                  />
                  {isSelected && (
                    <span className="day:bg-[#9a742f] day:text-white absolute top-2 right-2 inline-flex size-6 items-center justify-center rounded-full bg-[#c49a45] text-[#121110] shadow-sm">
                      <CheckIcon className="size-3.5 stroke-[2.5]" />
                    </span>
                  )}
                </div>
                <div className="flex min-h-11 items-center justify-center px-2 py-2">
                  <div
                    className={`line-clamp-2 text-center font-sans text-xs leading-snug font-medium transition-colors ${
                      isSelected
                        ? 'day:text-[#9a742f] text-[#f0d89f]'
                        : 'day:text-[#1a1714] day:group-hover:text-[#9a742f] text-white/90 group-hover:text-[#f0d89f]'
                    }`}
                  >
                    {label}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // When in crop mode, show crop controls instead of material grid
  if (usesBackgrounds && showCropSection && uploadedImage) {
    return (
      <div className="space-y-4">
        <div className="mb-4 flex items-center justify-between">
          <h4 className="font-medium text-white">Crop Background</h4>
        </div>

        {/* Position and Resize Crop Area */}
        <div>
          <div className="mb-3 text-sm font-medium text-white">
            Position and Resize Crop Area
          </div>

          {/* Size Slider */}
          <div className="space-y-2">
            <div className="text-xs text-white/60">Adjust Size</div>
            <DesignerRangeInput
              type="range"
              min="20"
              max="80"
              value={cropArea.height}
              onChange={(e) => resizeCropArea(parseInt(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-gradient-to-r from-[#D7B356] to-[#E4C778] [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#1F1F1F] [&::-webkit-slider-thumb]:bg-[#D7B356]"
            />
            <div className="flex items-center justify-between">
              <button
                onClick={() =>
                  resizeCropArea(Math.max(20, cropArea.height - 5))
                }
                className="flex flex-col items-center gap-1 text-xs text-white/60 hover:text-white"
              >
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M20 12H4"
                  />
                </svg>
                Smaller
              </button>
              <button
                onClick={() =>
                  resizeCropArea(Math.min(80, cropArea.height + 5))
                }
                className="flex flex-col items-center gap-1 text-xs text-white/60 hover:text-white"
              >
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Larger
              </button>
            </div>
          </div>

          {/* Rotation Slider */}
          <div className="mt-4 space-y-2">
            <div className="text-sm text-white/80">
              SELECT ROTATION: {cropRotation}°
            </div>
            <DesignerRangeInput
              type="range"
              min="-180"
              max="180"
              value={cropRotation}
              onChange={(e) => setCropRotation(parseInt(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-gradient-to-r from-[#D7B356] to-[#E4C778] [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#1F1F1F] [&::-webkit-slider-thumb]:bg-[#D7B356]"
            />
            <div className="flex items-center justify-between">
              <button
                onClick={() =>
                  setCropRotation(Math.max(-180, cropRotation - 5))
                }
                className="flex flex-col items-center gap-1 text-xs text-white/60 hover:text-white"
              >
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M20 12H4"
                  />
                </svg>
                Decrease
              </button>
              <button
                onClick={() => setCropRotation(Math.min(180, cropRotation + 5))}
                className="flex flex-col items-center gap-1 text-xs text-white/60 hover:text-white"
              >
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Increase
              </button>
            </div>
          </div>

          {/* Crop Button */}
          <button
            onClick={handleApplyBackground}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 bg-[#1F1F1F] px-4 py-3 font-medium text-white transition-colors hover:bg-[#2A2A2A]"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            Apply Background
          </button>

          {/* Flip buttons */}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              onClick={() => setFlipX(!flipX)}
              className="flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-[#1F1F1F] px-3 py-2 text-sm text-white transition-colors hover:bg-[#2A2A2A]"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
                />
              </svg>
              Flip X
            </button>
            <button
              onClick={() => setFlipY(!flipY)}
              className="flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-[#1F1F1F] px-3 py-2 text-sm text-white transition-colors hover:bg-[#2A2A2A]"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"
                />
              </svg>
              Flip Y
            </button>
          </div>

          {/* Cancel */}
          <button
            onClick={handleCancelCrop}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-2 text-sm font-medium text-red-400 transition-colors hover:bg-red-950/50"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {!isPlaque && !isUrn && (
        <div className="mb-4">
          <SegmentedControl
            className="p-0.5 md:p-1 [&_button]:py-1.5 [&_button]:text-[13px] md:[&_button]:py-2 md:[&_button]:text-sm"
            value={forceTarget ?? editingObject}
            onChange={(value) => {
              const nextTarget = value as
                | 'headstone'
                | 'base'
                | 'ledger'
                | 'kerbset';
              setEditingObject(nextTarget);
              setSelected(nextTarget);
              if (forceTarget && nextTarget !== forceTarget) {
                router.push(selectSizeHref);
              }
            }}
            options={targetOptions}
          />
        </div>
      )}

      {usesBackgrounds && (
        <div
          role="group"
          aria-label="Background type"
          className="flex items-center gap-2 px-1 py-1"
        >
          <span className="mr-auto text-xs font-medium text-[var(--designer-text-muted)]">
            Type
          </span>
          {[
            { label: 'Background', value: 'background' },
            { label: 'Color', value: 'color' },
          ].map((option) => (
            <DesignerOptionButton
              key={option.value}
              selected={bgTab === option.value}
              onClick={() => setBgTab(option.value as 'background' | 'color')}
              className="min-w-20 rounded-md px-3 py-1.5 text-xs font-semibold"
            >
              {option.label}
            </DesignerOptionButton>
          ))}
        </div>
      )}

      {showInsetContourColor && (
        <section className="day:border-[#d8d1c6] day:bg-[#fbfaf7] rounded-xl border border-white/10 bg-white/[0.04] px-3 py-3">
          <div className="mb-2 flex items-center justify-between gap-3">
            <div>
              <h3 className="day:text-[#33291f] text-sm font-semibold text-slate-100">
                Shape outline colour
              </h3>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span
                className="day:text-[#51493f] text-xs font-semibold text-white/75"
                title={
                  data.colors.find((color) => color.hex === insetContourColor)
                    ?.name ?? insetContourColor
                }
              >
                {data.colors.find((color) => color.hex === insetContourColor)
                  ?.name ?? 'Custom'}
              </span>
              <div className="hidden items-center gap-1 md:flex">
                <button
                  type="button"
                  aria-label="Show previous outline colours"
                  className="day:border-[#d8d1c6] day:text-[#51493f] day:hover:bg-[#eee6d9] flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-white/15 text-white/75 transition-colors hover:bg-white/10"
                  onClick={() =>
                    outlineColorsRef.current?.scrollBy({
                      left: -220,
                      behavior: 'smooth',
                    })
                  }
                >
                  <ChevronLeftIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Show more outline colours"
                  className="day:border-[#d8d1c6] day:text-[#51493f] day:hover:bg-[#eee6d9] flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-white/15 text-white/75 transition-colors hover:bg-white/10"
                  onClick={() =>
                    outlineColorsRef.current?.scrollBy({
                      left: 220,
                      behavior: 'smooth',
                    })
                  }
                >
                  <ChevronRightIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
          <div
            ref={outlineColorsRef}
            className="flex min-w-0 touch-pan-x snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            onWheel={(event) => {
              if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
              event.currentTarget.scrollLeft += event.deltaY;
            }}
          >
            {data.colors.map((color) => {
              const isSelected = insetContourColor === color.hex;
              return (
                <button
                  key={color.id}
                  type="button"
                  aria-label={`Select ${color.name} for the shape outline`}
                  aria-pressed={isSelected}
                  onClick={() => setInsetContourColor(color.hex)}
                  title={color.name}
                  className={`day:focus-visible:ring-offset-[#fbfaf7] relative h-9 w-9 shrink-0 snap-start rounded-full border-2 transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-[#D7B356] focus-visible:ring-offset-2 focus-visible:ring-offset-[#171717] focus-visible:outline-none ${
                    isSelected
                      ? 'day:ring-offset-[#fbfaf7] border-[#fff4bf] ring-2 ring-[#D7B356] ring-offset-2 ring-offset-[#171717]'
                      : 'day:border-[#cfc6b8] border-white/20'
                  }`}
                  style={{ backgroundColor: color.hex }}
                >
                  {isSelected && (
                    <svg
                      className={`absolute inset-0 m-auto h-4 w-4 ${
                        color.hex === '#eeeeee' || color.hex === '#ffce00'
                          ? 'text-slate-900'
                          : 'text-white'
                      }`}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={3}
                      aria-hidden="true"
                    >
                      <path
                        d="m5 12 4 4L19 7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileUpload}
      />

      <div className="flex items-center justify-between gap-3 pr-2">
        <div className="day:text-[#51493f] font-sans text-xs font-semibold text-white/80">
          Showing{' '}
          <span className="day:text-[#9a742f] text-[#c49a45]">
            {displayMaterials.length +
              (usesBackgrounds && bgTab === 'background' ? 2 : 0)}
          </span>{' '}
          options
        </div>
        <div className="day:text-[#6a6156] truncate text-right text-[11px] font-semibold tracking-wider text-white/60 uppercase">
          {selectedMaterialName ? (
            <>
              Selected:{' '}
              <span className="day:text-[#9a742f] font-serif text-[#f0d89f]">
                {selectedMaterialName}
              </span>
            </>
          ) : (
            'Select one'
          )}
        </div>
      </div>

      <div
        className={
          isGraniteSwatchCarousel
            ? 'md:custom-scrollbar max-md:w-full max-md:min-w-0 max-md:touch-pan-x max-md:overflow-x-auto max-md:overscroll-x-contain max-md:[scrollbar-width:none] md:overflow-y-auto'
            : undefined
        }
        role={isGraniteSwatchCarousel ? 'region' : undefined}
        aria-label={
          isGraniteSwatchCarousel ? 'Granite material options' : undefined
        }
        tabIndex={isGraniteSwatchCarousel ? 0 : undefined}
      >
        <div
          className={`pr-2 ${
            isGraniteSwatchCarousel
              ? 'flex w-max snap-x snap-mandatory gap-2 md:grid md:w-full md:snap-none md:grid-cols-3'
              : 'grid grid-cols-3 gap-2'
          } ${
            disableInternalScroll
              ? ''
              : isGraniteSwatchCarousel
                ? 'max-md:overflow-y-hidden'
                : 'custom-scrollbar overflow-y-auto'
          }`}
        >
          {/* No Background button — first position in Background tab */}
          {usesBackgrounds && bgTab === 'background' && (
            <button
              onClick={() => {
                setIsMaterialChange(true);
                setHeadstoneMaterialUrl(
                  '/textures/forever/l/brushed-ss-swatch.webp',
                );
                setTimeout(() => setIsMaterialChange(false), 100);
              }}
              className={`group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                currentHeadstoneMaterialUrl ===
                  '/textures/forever/l/brushed-ss-swatch.webp' ||
                !currentHeadstoneMaterialUrl
                  ? 'day:border-[#9a742f] day:bg-white day:shadow-[0_8px_24px_rgba(154,116,47,0.18)] day:ring-2 day:ring-[#9a742f] border-[#c49a45] bg-[#161412] shadow-[0_8px_20px_rgba(196,154,69,0.25)] ring-2 ring-[#c49a45]'
                  : 'day:border-[#dfd7ca] day:bg-white day:shadow-[0_4px_16px_rgba(40,30,20,0.06)] day:hover:border-[#9a742f] border-white/10 bg-[#161412] hover:border-[#c49a45]/70'
              }`}
              title="No Background"
            >
              <div className="day:border-[#ebe4d8] day:bg-gradient-to-b day:from-[#f8f5ee] day:to-[#ede6d8] relative flex aspect-square items-center justify-center overflow-hidden border-b border-white/8 bg-gradient-to-b from-[#1c1a17] to-[#141210]">
                <div className="flex flex-col items-center gap-1">
                  <NoSymbolIcon className="day:group-hover:text-[#9a742f] size-6 text-stone-400 transition-colors group-hover:text-[#c49a45]" />
                  <span className="text-[10px] text-stone-400">None</span>
                </div>
                {(currentHeadstoneMaterialUrl ===
                  '/textures/forever/l/brushed-ss-swatch.webp' ||
                  !currentHeadstoneMaterialUrl) && (
                  <span className="day:bg-[#9a742f] day:text-white absolute top-2 right-2 inline-flex size-6 items-center justify-center rounded-full bg-[#c49a45] text-[#121110] shadow-sm">
                    <CheckIcon className="size-3.5 stroke-[2.5]" />
                  </span>
                )}
              </div>
              <div className="flex min-h-11 items-center justify-center px-2 py-2">
                <div className="day:text-[#1a1714] day:group-hover:text-[#9a742f] line-clamp-2 text-center font-sans text-xs leading-snug font-medium text-white transition-colors group-hover:text-[#f0d89f]">
                  No Background
                </div>
              </div>
            </button>
          )}

          {/* Upload Image button — second position in Background tab */}
          {usesBackgrounds && bgTab === 'background' && (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="group day:border-[#d6cebf] day:bg-white day:shadow-sm day:hover:border-[#9a742f] relative flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-dashed border-white/20 bg-[#161412] text-left transition-all duration-300 hover:-translate-y-1 hover:border-[#c49a45]/70 hover:shadow-xl"
              title="Upload Image"
            >
              <div className="day:border-[#ebe4d8] day:bg-gradient-to-b day:from-[#f8f5ee] day:to-[#ede6d8] relative flex aspect-square items-center justify-center overflow-hidden border-b border-white/8 bg-gradient-to-b from-[#1c1a17] to-[#141210]">
                <div className="flex flex-col items-center gap-1">
                  <ArrowUpTrayIcon className="day:group-hover:text-[#9a742f] size-6 text-stone-400 transition-colors group-hover:text-[#c49a45]" />
                  <span className="text-[10px] text-stone-400">Upload</span>
                </div>
              </div>
              <div className="flex min-h-11 items-center justify-center px-2 py-2">
                <div className="day:text-[#1a1714] day:group-hover:text-[#9a742f] line-clamp-2 text-center font-sans text-xs leading-snug font-medium text-white transition-colors group-hover:text-[#f0d89f]">
                  Upload Image
                </div>
              </div>
            </button>
          )}

          {displayMaterials.map((material) => {
            const textureUrl = buildTextureUrl(material);
            const thumbnailUrl = buildThumbnailUrl(material, textureUrl);
            const isSelected = textureUrl
              ? currentMaterialUrl === textureUrl
              : false;
            const coverSrc =
              thumbnailUrl ?? '/textures/forever/l/Imperial-Red.webp';

            return (
              <button
                key={material.id}
                onClick={() => textureUrl && handleMaterialSelect(material)}
                className={`group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60 max-md:w-28 max-md:shrink-0 max-md:snap-start md:w-auto ${
                  isSelected
                    ? 'day:border-[#9a742f] day:bg-white day:shadow-[0_8px_24px_rgba(154,116,47,0.18)] day:ring-2 day:ring-[#9a742f] border-[#c49a45] bg-[#161412] shadow-[0_8px_20px_rgba(196,154,69,0.25)] ring-2 ring-[#c49a45]'
                    : 'day:border-[#dfd7ca] day:bg-white day:shadow-[0_4px_16px_rgba(40,30,20,0.06)] day:hover:border-[#9a742f] day:hover:shadow-[0_8px_24px_rgba(40,30,20,0.12)] border-white/10 bg-[#161412] hover:border-[#c49a45]/70'
                }`}
                title={material.name}
                disabled={!textureUrl}
              >
                {/* Material Image */}
                <div className="day:border-[#ebe4d8] day:bg-gradient-to-b day:from-[#f8f5ee] day:to-[#ede6d8] relative aspect-square overflow-hidden border-b border-white/8 bg-gradient-to-b from-[#1c1a17] to-[#141210]">
                  <Image
                    src={coverSrc}
                    alt={material.name}
                    fill
                    className="object-cover transition-transform duration-500 ease-out will-change-transform group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                    sizes="140px"
                  />
                  {isSelected && (
                    <span
                      className="day:bg-[#9a742f] day:text-white absolute top-2 right-2 inline-flex size-6 items-center justify-center rounded-full bg-[#c49a45] text-[#121110] shadow-sm"
                      aria-label="Selected material"
                    >
                      <CheckIcon className="size-3.5 stroke-[2.5]" />
                    </span>
                  )}
                </div>

                {/* Material Name */}
                <div className="flex min-h-11 items-center justify-center px-2 py-2">
                  <div
                    className={`line-clamp-2 text-center font-sans text-xs leading-snug font-medium transition-colors ${
                      isSelected
                        ? 'day:text-[#9a742f] text-[#f0d89f]'
                        : 'day:text-[#1a1714] day:group-hover:text-[#9a742f] text-white/90 group-hover:text-[#f0d89f]'
                    }`}
                  >
                    {material.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
