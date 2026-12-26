'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { useMobileNavStore } from '#/lib/mobile-nav-store';

type MaskShape =
  | 'oval'
  | 'horizontal-oval'
  | 'square'
  | 'rectangle'
  | 'heart'
  | 'teardrop'
  | 'triangle';
type CropCanvasData = NonNullable<
  ReturnType<typeof useHeadstoneStore.getState>['cropCanvasData']
>;

export default function CropCanvas() {
  const cropCanvasData = useHeadstoneStore((s) => s.cropCanvasData);

  if (!cropCanvasData) {
    return null;
  }

  return <CropCanvasContent cropCanvasData={cropCanvasData} />;
}

function CropCanvasContent({
  cropCanvasData,
}: {
  cropCanvasData: CropCanvasData;
}) {
  const isBottomSheetCollapsed = useMobileNavStore(
    (s) => s.isBottomSheetCollapsed,
  );
  const [dragState, setDragState] = useState({
    isDragging: false,
    handle: null as 'move' | 'nw' | 'ne' | 'sw' | 'se' | null,
    startX: 0,
    startY: 0,
    initialCropArea: { x: 0, y: 0, width: 0, height: 0 },
  });

  const previewRef = useRef<HTMLDivElement>(null);
  const cropAreaRef = useRef<HTMLDivElement>(null);
  const [previewSize, setPreviewSize] = useState({ width: 0, height: 0 });
  const [imageNaturalSize, setImageNaturalSize] = useState<{
    width: number;
    height: number;
  } | null>(null);

  const {
    uploadedImage,
    selectedMask,
    cropColorMode,
    cropScale,
    cropRotation,
    flipX,
    flipY,
    cropArea,
    hasFixedSizes,
    allowFreeformHandles = false,
    maskMetrics,
    updateCropArea,
  } = cropCanvasData;

  // Map mask names to SVG files
  const getMaskUrl = (mask: string) => {
    const maskMap: Record<string, string> = {
      oval: '/shapes/masks/oval_vertical.svg',
      'horizontal-oval': '/shapes/masks/oval_horizontal.svg',
      square: '/shapes/masks/rectangle_vertical.svg',
      rectangle: '/shapes/masks/rectangle_horizontal.svg',
      heart: '/shapes/masks/heart.svg',
      teardrop: '/shapes/masks/teardrop.svg',
      triangle: '/shapes/masks/triangle.svg',
    };
    return maskMap[mask];
  };

  useEffect(() => {
    const updateSize = () => {
      if (!previewRef.current) return;
      const rect = previewRef.current.getBoundingClientRect();
      setPreviewSize({ width: rect.width || 0, height: rect.height || 0 });
    };

    updateSize();

    if (!previewRef.current) return;
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => updateSize())
        : null;
    observer?.observe(previewRef.current);
    window.addEventListener('resize', updateSize);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const img = new window.Image();
    img.onload = () => {
      if (cancelled) return;
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      if (!width || !height) {
        setImageNaturalSize(null);
        return;
      }
      setImageNaturalSize({ width, height });
    };
    img.onerror = () => {
      if (!cancelled) {
        setImageNaturalSize(null);
      }
    };
    img.src = uploadedImage;

    return () => {
      cancelled = true;
    };
  }, [uploadedImage]);

  const FALLBACK_BOUNDS: Record<
    MaskShape,
    {
      left: number;
      top: number;
      width: number;
      height: number;
      viewWidth: number;
      viewHeight: number;
    }
  > = {
    oval: {
      left: 50,
      top: 0,
      width: 400,
      height: 500,
      viewWidth: 500,
      viewHeight: 500,
    },
    'horizontal-oval': {
      left: 0,
      top: 50,
      width: 500,
      height: 400,
      viewWidth: 500,
      viewHeight: 500,
    },
    square: {
      left: 50,
      top: 0,
      width: 400,
      height: 500,
      viewWidth: 500,
      viewHeight: 500,
    },
    rectangle: {
      left: 0,
      top: 50,
      width: 500,
      height: 400,
      viewWidth: 500,
      viewHeight: 500,
    },
    heart: {
      left: 0,
      top: 0,
      width: 500,
      height: 470,
      viewWidth: 640,
      viewHeight: 600,
    },
    teardrop: {
      left: 80,
      top: 0,
      width: 340,
      height: 480,
      viewWidth: 400,
      viewHeight: 400,
    },
    triangle: {
      left: 30,
      top: 60,
      width: 340,
      height: 280,
      viewWidth: 400,
      viewHeight: 400,
    },
  };

  const fallback = FALLBACK_BOUNDS[selectedMask as MaskShape];
  const maskBounds = maskMetrics?.bounds ?? fallback;
  const maskViewWidth = maskMetrics?.naturalWidth ?? fallback.viewWidth;
  const maskViewHeight = maskMetrics?.naturalHeight ?? fallback.viewHeight;

  const maskViewBox = `0 0 ${maskViewWidth} ${maskViewHeight}`;
  const maskRectWidth = maskViewWidth;
  const maskRectHeight = maskViewHeight;
  const maskImageWidth = maskViewWidth;
  const maskImageHeight = maskViewHeight;
  const preserveAspect = 'xMidYMid meet';

  const imageBoxPx = useMemo(() => {
    if (!previewSize.width || !previewSize.height) {
      return { left: 0, top: 0, width: 0, height: 0 };
    }

    if (!imageNaturalSize?.width || !imageNaturalSize?.height) {
      return {
        left: 0,
        top: 0,
        width: previewSize.width,
        height: previewSize.height,
      };
    }

    const previewAspect = previewSize.width / previewSize.height;
    const imageAspect = imageNaturalSize.width / imageNaturalSize.height;

    if (previewAspect > imageAspect) {
      const height = previewSize.height;
      const width = height * imageAspect;
      const left = (previewSize.width - width) / 2;
      return { left, top: 0, width, height };
    }

    const width = previewSize.width;
    const height = width / imageAspect;
    const top = (previewSize.height - height) / 2;
    return { left: 0, top, width, height };
  }, [
    imageNaturalSize?.height,
    imageNaturalSize?.width,
    previewSize.height,
    previewSize.width,
  ]);

  const cropPx = useMemo(() => {
    if (!imageBoxPx.width || !imageBoxPx.height) {
      return { x: 0, y: 0, width: 0, height: 0 };
    }

    return {
      x: imageBoxPx.left + (cropArea.x / 100) * imageBoxPx.width,
      y: imageBoxPx.top + (cropArea.y / 100) * imageBoxPx.height,
      width: (cropArea.width / 100) * imageBoxPx.width,
      height: (cropArea.height / 100) * imageBoxPx.height,
    };
  }, [
    cropArea,
    imageBoxPx.height,
    imageBoxPx.left,
    imageBoxPx.top,
    imageBoxPx.width,
  ]);

  const maskFit = useMemo(() => {
    const sw = maskBounds.width;
    const sh = maskBounds.height;
    const sl = maskBounds.left;
    const st = maskBounds.top;
    const vw = maskViewWidth || 1;
    const vh = maskViewHeight || 1;

    const boxW = cropPx.width || 1;
    const boxH = cropPx.height || 1;

    const shapeAspect = sw / sh;
    const boxAspect = boxW / boxH;

    let scale: number;
    if (boxAspect > shapeAspect) {
      scale = boxH / sh;
    } else {
      scale = boxW / sw;
    }

    const drawnW = vw * scale;
    const drawnH = vh * scale;

    const offsetX = (boxW - sw * scale) / 2;
    const offsetY = (boxH - sh * scale) / 2;

    const drawX = cropPx.x + offsetX - sl * scale;
    const drawY = cropPx.y + offsetY - st * scale;

    return {
      drawX,
      drawY,
      drawnW,
      drawnH,
      scale,
      mw: vw,
      mh: vh,
      maskBoundsLeftPx: cropPx.x + offsetX,
      maskBoundsTopPx: cropPx.y + offsetY,
      maskBoundsWidthPx: sw * scale,
      maskBoundsHeightPx: sh * scale,
    };
  }, [
    cropPx.height,
    cropPx.width,
    cropPx.x,
    cropPx.y,
    maskBounds,
    maskViewHeight,
    maskViewWidth,
  ]);

  const maskHandlesBox = useMemo(() => {
    if (cropPx.width === 0 || cropPx.height === 0) {
      return { left: 0, top: 0, width: 100, height: 100 };
    }

    const left = ((maskFit.maskBoundsLeftPx - cropPx.x) / cropPx.width) * 100;
    const top = ((maskFit.maskBoundsTopPx - cropPx.y) / cropPx.height) * 100;
    const width = (maskFit.maskBoundsWidthPx / cropPx.width) * 100;
    const height = (maskFit.maskBoundsHeightPx / cropPx.height) * 100;

    return { left, top, width, height };
  }, [cropPx.height, cropPx.width, cropPx.x, cropPx.y, maskFit]);

  const handlePointerDown = (
    e: React.PointerEvent,
    handle: 'move' | 'nw' | 'ne' | 'sw' | 'se',
  ) => {
    e.preventDefault();
    e.stopPropagation();

    setDragState({
      isDragging: true,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      initialCropArea: { ...cropArea },
    });
  };

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!dragState.isDragging || !previewRef.current) return;

      const rect = previewRef.current.getBoundingClientRect();
      const boxWidth = Math.max(imageBoxPx.width, 1);
      const boxHeight = Math.max(imageBoxPx.height, 1);
      const deltaX =
        ((e.clientX - dragState.startX) / rect.width) *
        (rect.width / boxWidth) *
        100;
      const deltaY =
        ((e.clientY - dragState.startY) / rect.height) *
        (rect.height / boxHeight) *
        100;

      const { initialCropArea, handle } = dragState;

      let newCropArea = { ...initialCropArea };

      if (handle === 'move') {
        // Move the entire crop area
        newCropArea.x = Math.max(
          0,
          Math.min(100 - initialCropArea.width, initialCropArea.x + deltaX),
        );
        newCropArea.y = Math.max(
          0,
          Math.min(100 - initialCropArea.height, initialCropArea.y + deltaY),
        );
      } else {
        if (!handle) return;

        const minSize = 10;

        if (allowFreeformHandles) {
          let nextX = initialCropArea.x;
          let nextY = initialCropArea.y;
          let nextWidth = initialCropArea.width;
          let nextHeight = initialCropArea.height;

          if (handle.includes('w')) {
            const proposedX = initialCropArea.x + deltaX;
            const maxX = initialCropArea.x + initialCropArea.width - minSize;
            const clampedX = Math.max(0, Math.min(proposedX, maxX));
            const widthDelta = initialCropArea.x - clampedX;
            nextX = clampedX;
            nextWidth = initialCropArea.width + widthDelta;
          }

          if (handle.includes('e')) {
            const proposedWidth = initialCropArea.width + deltaX;
            nextWidth = Math.max(minSize, Math.min(100 - nextX, proposedWidth));
          }

          if (handle.includes('n')) {
            const proposedY = initialCropArea.y + deltaY;
            const maxY = initialCropArea.y + initialCropArea.height - minSize;
            const clampedY = Math.max(0, Math.min(proposedY, maxY));
            const heightDelta = initialCropArea.y - clampedY;
            nextY = clampedY;
            nextHeight = initialCropArea.height + heightDelta;
          }

          if (handle.includes('s')) {
            const proposedHeight = initialCropArea.height + deltaY;
            nextHeight = Math.max(
              minSize,
              Math.min(100 - nextY, proposedHeight),
            );
          }

          newCropArea = {
            x: nextX,
            y: nextY,
            width: Math.max(minSize, nextWidth),
            height: Math.max(minSize, nextHeight),
          };
        } else {
          // Resize from corners while enforcing mask aspect ratio and keeping the center fixed
          const maskAspect = maskBounds.width / maskBounds.height;
          const aspectRatio = maskAspect;

          const centerX = initialCropArea.x + initialCropArea.width / 2;
          const centerY = initialCropArea.y + initialCropArea.height / 2;

          let projection = 0;
          if (handle === 'nw') projection = -deltaX - deltaY;
          else if (handle === 'ne') projection = deltaX - deltaY;
          else if (handle === 'sw') projection = -deltaX + deltaY;
          else if (handle === 'se') projection = deltaX + deltaY;

          const dragDelta = projection / Math.SQRT2;
          const baseDimension = Math.max(
            0.0001,
            Math.sqrt(
              initialCropArea.width * initialCropArea.width +
                initialCropArea.height * initialCropArea.height,
            ),
          );
          const scale = Math.max(
            minSize / baseDimension,
            1 + dragDelta / baseDimension,
          );

          let nextWidth = initialCropArea.width * scale;
          let nextHeight = nextWidth / aspectRatio;

          if (nextWidth < minSize || nextHeight < minSize) {
            if (aspectRatio > 1) {
              nextHeight = minSize;
              nextWidth = nextHeight * aspectRatio;
            } else {
              nextWidth = minSize;
              nextHeight = nextWidth / aspectRatio;
            }
          }

          const maxW = Math.min(centerX, 100 - centerX) * 2;
          const maxH = Math.min(centerY, 100 - centerY) * 2;

          let finalMaxW = maxW;
          let finalMaxH = finalMaxW / aspectRatio;

          if (finalMaxH > maxH) {
            finalMaxH = maxH;
            finalMaxW = finalMaxH * aspectRatio;
          }

          if (nextWidth > finalMaxW) {
            nextWidth = finalMaxW;
            nextHeight = finalMaxH;
          }

          newCropArea = {
            x: centerX - nextWidth / 2,
            y: centerY - nextHeight / 2,
            width: nextWidth,
            height: nextHeight,
          };
        }
      }

      // Ensure crop area stays within bounds (without mutating width/height)
      newCropArea.x = Math.max(
        0,
        Math.min(100 - newCropArea.width, newCropArea.x),
      );
      newCropArea.y = Math.max(
        0,
        Math.min(100 - newCropArea.height, newCropArea.y),
      );

      updateCropArea(newCropArea);
    };

    const handlePointerUp = () => {
      setDragState({
        isDragging: false,
        handle: null,
        startX: 0,
        startY: 0,
        initialCropArea: { x: 0, y: 0, width: 0, height: 0 },
      });
    };

    if (dragState.isDragging) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
    }

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [
    allowFreeformHandles,
    dragState,
    hasFixedSizes,
    imageBoxPx.height,
    imageBoxPx.width,
    maskBounds,
    updateCropArea,
  ]);

  return (
    <div
      className={`absolute inset-x-0 top-[66px] ${isBottomSheetCollapsed ? 'bottom-[52px]' : 'bottom-[56dvh] md:bottom-[44dvh]'} day:bg-[#ece7de] flex items-center justify-center bg-[#0c0b0a] md:top-0 lg:bottom-0`}
    >
      <div className="flex h-full w-full max-w-6xl flex-col p-3 md:max-h-[90vh] md:p-8">
        <p className="day:text-[#5a5248] mb-2 shrink-0 text-center text-xs text-stone-300 md:text-sm">
          Drag to reposition · Resize using the corner handles
        </p>
        {/* Interactive Crop Preview */}
        <div
          className="day:bg-[#1e1b18] day:border-[#dfd7ca] relative min-h-0 w-full flex-1 overflow-hidden rounded-2xl border border-white/10 bg-[#161412] shadow-2xl"
          ref={previewRef}
        >
          {/* Uploaded Image */}
          <Image
            src={uploadedImage}
            alt="Preview"
            fill
            className={`object-contain ${
              cropColorMode === 'bw'
                ? 'grayscale'
                : cropColorMode === 'sepia'
                  ? 'sepia'
                  : ''
            }`}
            style={{
              transform: `scale(${cropScale / 100}) rotate(${cropRotation}deg) scaleX(${flipX ? -1 : 1}) scaleY(${flipY ? -1 : 1})`,
            }}
            unoptimized
          />

          {/* Darkened outside scrim with clear true-color cutout inside mask */}
          {previewSize.width > 0 &&
            previewSize.height > 0 &&
            cropPx.width > 0 &&
            cropPx.height > 0 && (
              <svg
                className="pointer-events-none absolute inset-0"
                width="100%"
                height="100%"
                viewBox={`0 0 ${Math.max(previewSize.width, 1)} ${Math.max(previewSize.height, 1)}`}
                preserveAspectRatio="none"
              >
                <defs>
                  <mask
                    id={`crop-scrim-${selectedMask || 'default'}`}
                    maskUnits="userSpaceOnUse"
                  >
                    <rect
                      width={Math.max(previewSize.width, 1)}
                      height={Math.max(previewSize.height, 1)}
                      fill="white"
                    />
                    <g
                      transform={`translate(${maskFit.drawX}, ${maskFit.drawY}) scale(${maskFit.scale})`}
                    >
                      <image
                        href={getMaskUrl(selectedMask || '') || ''}
                        x="0"
                        y="0"
                        width={maskImageWidth}
                        height={maskImageHeight}
                        preserveAspectRatio="xMidYMid meet"
                      />
                    </g>
                  </mask>
                </defs>

                <rect
                  width={Math.max(previewSize.width, 1)}
                  height={Math.max(previewSize.height, 1)}
                  fill="rgba(14, 12, 10, 0.56)"
                  mask={`url(#crop-scrim-${selectedMask || 'default'})`}
                />
              </svg>
            )}

          {/* Crop Area Rectangle with Handles */}
          <div
            ref={cropAreaRef}
            className="absolute touch-none"
            style={{
              left: `${cropPx.x}px`,
              top: `${cropPx.y}px`,
              width: `${cropPx.width}px`,
              height: `${cropPx.height}px`,
            }}
          >
            {/* Bounding box rectangle with connecting lines - aligned to mask bounds */}
            {(() => {
              const boundingStyle = {
                left: `${maskHandlesBox.left}%`,
                top: `${maskHandlesBox.top}%`,
                width: `${maskHandlesBox.width}%`,
                height: `${maskHandlesBox.height}%`,
              };

              const handleConfigs: Array<{
                corner: 'nw' | 'ne' | 'se' | 'sw';
                cursor: string;
                left: number;
                top: number;
              }> = [
                {
                  corner: 'nw',
                  cursor: 'nwse-resize',
                  left: maskHandlesBox.left,
                  top: maskHandlesBox.top,
                },
                {
                  corner: 'ne',
                  cursor: 'nesw-resize',
                  left: maskHandlesBox.left + maskHandlesBox.width,
                  top: maskHandlesBox.top,
                },
                {
                  corner: 'se',
                  cursor: 'nwse-resize',
                  left: maskHandlesBox.left + maskHandlesBox.width,
                  top: maskHandlesBox.top + maskHandlesBox.height,
                },
                {
                  corner: 'sw',
                  cursor: 'nesw-resize',
                  left: maskHandlesBox.left,
                  top: maskHandlesBox.top + maskHandlesBox.height,
                },
              ];

              return (
                <>
                  <div className="pointer-events-none absolute inset-0">
                    <div
                      className="day:border-[#9a742f] absolute rounded-lg border-2 border-[#c49a45] shadow-sm"
                      style={boundingStyle}
                    />
                  </div>

                  <div
                    className="absolute cursor-move touch-none"
                    style={{
                      left: '0',
                      top: '0',
                      width: '100%',
                      height: '100%',
                      pointerEvents: 'auto',
                    }}
                    onPointerDown={(e) => handlePointerDown(e, 'move')}
                  />

                  {handleConfigs.map(({ corner, cursor, left, top }) => (
                    <button
                      key={corner}
                      type="button"
                      className="day:bg-[#9a742f] absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 touch-none rounded-full border-2 border-white bg-[#c49a45] shadow-md transition-transform hover:scale-110 active:scale-95 md:h-4 md:w-4"
                      style={{
                        left: `${left}%`,
                        top: `${top}%`,
                        cursor,
                        pointerEvents: 'auto',
                      }}
                      onPointerDown={(e) => handlePointerDown(e, corner)}
                    />
                  ))}
                </>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
