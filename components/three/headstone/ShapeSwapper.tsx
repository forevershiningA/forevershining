'use client';
import { useSideFilter, type TwinSide } from '#/lib/headstone-store';

import * as React from 'react';
import * as THREE from 'three';
import { useThree, useLoader } from '@react-three/fiber';
import { useGraniteRenderUrl } from '../useStudioGranite';
import { useTexture } from '@react-three/drei';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';

import AutoFit from '../AutoFit';
import FullMonumentFit from '../FullMonumentFit';
import AdditionModel from '../AdditionModel';
import MotifModel from '../MotifModel';
import ImageModel from '../ImageModel';
import EmblemModel from '../EmblemModel';
import SvgHeadstone, { HeadstoneAPI } from './SvgHeadstone';
import HeadstoneInscription from './HeadstoneInscription';
import TemplatePhotoSlots from './TemplatePhotoSlots';
import { BronzeBorder } from '../BronzeBorder';
import InsetContourLine, { isContourSupported } from '../InsetContourLine';
import UrnEnamelInlay from './UrnEnamelInlay';
import { SsPlaqueHoles } from './SsPlaqueHoles';
import { PlaqueFixings } from './PlaqueFixings';
import { useHeadstoneStore, Line } from '#/lib/headstone-store';
import { DEFAULT_SHAPE_URL } from '#/lib/headstone-constants';
import { data } from '#/app/_internal/_data';
import { AdditionData } from '#/lib/xml-parser';
import { usePathname, useRouter } from 'next/navigation';
import type { Component, ReactNode } from 'react';
import { logger } from '#/lib/logger';
import { getThreeTextFontUrl } from '#/lib/font-utils';
import { getDesignerProductStepHref } from '#/lib/designer-product-routes';
import { getDesignerStepSlug } from '#/lib/designer-route-state';
import { graniteTileSize } from '#/lib/granite-slabs';

/* --------------------------------- constants -------------------------------- */
const TEX_BASE = '/textures/forever/l/';
const DEFAULT_TEX = 'Imperial-Red.webp';
const BASE_H = 2; // used by AutoFit only
const BBOX_EPSILON = 1e-6;

type BoxMetrics = {
  centerX: number;
  centerY: number;
  width: number;
  height: number;
};

const getBoxMetrics = (box: THREE.Box3): BoxMetrics => {
  const center = new THREE.Vector3();
  box.getCenter(center);
  const size = new THREE.Vector3();
  box.getSize(size);
  return {
    centerX: center.x,
    centerY: center.y,
    width: Math.max(size.x, BBOX_EPSILON),
    height: Math.max(size.y, BBOX_EPSILON),
  };
};

const remapPointBetweenBoxes = (
  x: number,
  y: number,
  oldMetrics: BoxMetrics,
  newMetrics: BoxMetrics,
) => {
  const nx = (x - oldMetrics.centerX) / oldMetrics.width;
  const ny = (y - oldMetrics.centerY) / oldMetrics.height;
  return {
    x: newMetrics.centerX + nx * newMetrics.width,
    y: newMetrics.centerY + ny * newMetrics.height,
  };
};

const absoluteFromCenterOffsets = (
  offsetX: number | undefined,
  offsetY: number | undefined,
  metrics: BoxMetrics,
) => ({
  x: metrics.centerX + (offsetX ?? 0),
  y: metrics.centerY - (offsetY ?? 0),
});

const centerOffsetsFromAbsolute = (
  x: number,
  y: number,
  metrics: BoxMetrics,
) => ({ xPos: x - metrics.centerX, yPos: metrics.centerY - y });

/* --------------------------------- font map --------------------------------- */
// Simply use the font files as specified in the data
const FONT_MAP: Record<string, string> = data.fonts.reduce(
  (map, font) => {
    map[font.name] = getThreeTextFontUrl(font);
    return map;
  },
  {} as Record<string, string>,
);

/* ------------------------------- error boundary ------------------------------ */
class ErrorBoundary extends (
  React as unknown as { Component: typeof Component }
).Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(_: Error) {
    return { hasError: true };
  }
  componentDidCatch(error: Error, errorInfo: any) {
    console.error('Font/model loading error:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

/* ------------------------------ preload helpers ----------------------------- */
function PreloadShape({ url, onReady }: { url: string; onReady?: () => void }) {
  useLoader(SVGLoader, url);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => onReady?.());
    return () => cancelAnimationFrame(id);
  }, [onReady]);
  return null;
}

function PreloadTexture({
  url,
  hasSideTexture,
  onReady,
}: {
  url: string;
  hasSideTexture: boolean;
  onReady?: () => void;
}) {
  useTexture.preload(url);
  // Match SvgHeadstone's loader request exactly. Preloading only the face
  // leaves its face-and-side request uncached, which can still suspend and
  // briefly remove the headstone when a material changes.
  useTexture({ face: url, ...(hasSideTexture ? { side: url } : {}) });
  React.useEffect(() => {
    const id = requestAnimationFrame(() => onReady?.());
    return () => cancelAnimationFrame(id);
  }, [onReady]);
  return null;
}

/* ----------------------------------- props ---------------------------------- */
export interface ShapeSwapperProps {
  tabletRef: React.RefObject<THREE.Object3D>;
  headstoneMeshRef?: React.RefObject<THREE.Mesh>;
  fitTargetRef?: React.RefObject<THREE.Object3D>;
}

/* ----------------------------------- main ----------------------------------- */
export default function ShapeSwapper({
  tabletRef,
  headstoneMeshRef,
  fitTargetRef,
}: ShapeSwapperProps) {
  const { invalidate, controls, camera, size } = useThree();
  const router = useRouter();

  const internalHeadstoneMeshRef = React.useRef<THREE.Mesh | null>(null);
  const resolvedHeadstoneMeshRef = headstoneMeshRef ?? internalHeadstoneMeshRef;
  const currentBoundingBoxRef = React.useRef<THREE.Box3 | null>(null);
  const [bboxVersion, setBboxVersion] = React.useState(0);
  const pendingRemapRef = React.useRef<{
    oldBox: THREE.Box3;
    targetShapeUrl: string;
    layoutRevision: number;
  } | null>(null);
  const prevShapeUrlRef = React.useRef<string | null>(null);

  const heightMm = useHeadstoneStore((s) => s.heightMm);
  const widthMm = useHeadstoneStore((s) => s.widthMm);
  const shapeUrl = useHeadstoneStore((s) => s.shapeUrl);
  const layoutRevision = useHeadstoneStore((s) => s.layoutRevision);
  const observedLayoutRevision = React.useRef(layoutRevision);
  const headstoneMaterialUrl = useHeadstoneStore((s) => s.headstoneMaterialUrl);
  const borderName = useHeadstoneStore((s) => s.borderName);
  const setBorderName = useHeadstoneStore((s) => s.setBorderName);
  const showInsetContour = useHeadstoneStore((s) => s.showInsetContour);
  const insetContourColor = useHeadstoneStore((s) => s.insetContourColor);
  const inscriptions = useHeadstoneStore((s) => s.inscriptions);
  const selected = useHeadstoneStore((s) => s.selected);
  const setSelected = useHeadstoneStore((s) => s.setSelected);
  const setEditingObject = useHeadstoneStore((s) => s.setEditingObject);
  const editingObject = useHeadstoneStore((s) => s.editingObject);
  const headstoneStyle = useHeadstoneStore((s) => s.headstoneStyle);
  const uprightThickness = useHeadstoneStore((s) => s.uprightThickness);
  const slantThickness = useHeadstoneStore((s) => s.slantThickness);
  const selectedInscriptionId = useHeadstoneStore(
    (s) => s.selectedInscriptionId,
  );
  const setSelectedInscriptionId = useHeadstoneStore(
    (s) => s.setSelectedInscriptionId,
  );
  const setSelectedAdditionId = useHeadstoneStore(
    (s) => s.setSelectedAdditionId,
  );
  const setSelectedMotifId = useHeadstoneStore((s) => s.setSelectedMotifId);
  const setSelectedImageId = useHeadstoneStore((s) => s.setSelectedImageId);
  const setSelectedEmblemId = useHeadstoneStore((s) => s.setSelectedEmblemId);
  const setActivePanel = useHeadstoneStore((s) => s.setActivePanel);
  const motifOffsets = useHeadstoneStore((s) => s.motifOffsets);
  const openInscriptions = useHeadstoneStore((s) => s.openInscriptions);
  const openSizePanel = useHeadstoneStore((s) => s.openSizePanel);
  const fontLoading = useHeadstoneStore((s) => s.fontLoading);
  const baseSwapping = useHeadstoneStore((s) => s.baseSwapping);
  const selectedAdditions = useHeadstoneStore((s) => s.selectedAdditions);
  const selectedMotifs = useHeadstoneStore((s) => s.selectedMotifs);
  const selectedImages = useHeadstoneStore((s) => s.selectedImages || []);
  const additionOffsets = useHeadstoneStore((s) => s.additionOffsets);
  const selectedEmblems = useHeadstoneStore((s) => s.selectedEmblems || []);
  const emblemOffsets = useHeadstoneStore((s) => s.emblemOffsets);

  const headstoneInscriptions = React.useMemo(
    () =>
      inscriptions.filter(
        (line) => (line.target ?? 'headstone') === 'headstone',
      ),
    [inscriptions],
  );

  const headstoneAdditionIds = React.useMemo(
    () =>
      selectedAdditions.filter(
        (additionId) =>
          (additionOffsets[additionId]?.targetSurface ?? 'headstone') ===
          'headstone',
      ),
    [selectedAdditions, additionOffsets],
  );

  const headstoneMotifs = React.useMemo(
    () =>
      selectedMotifs.filter(
        (motif) =>
          (motifOffsets[motif.id]?.target ?? 'headstone') === 'headstone',
      ),
    [selectedMotifs, motifOffsets],
  );

  const headstoneImages = React.useMemo(
    () =>
      selectedImages.filter(
        (image) => (image.target ?? 'headstone') === 'headstone',
      ),
    [selectedImages],
  );

  const headstoneEmblems = React.useMemo(
    () =>
      selectedEmblems.filter(
        (emblem) =>
          (emblemOffsets[emblem.id]?.target ?? 'headstone') === 'headstone',
      ),
    [selectedEmblems, emblemOffsets],
  );
  const isMaterialChange = useHeadstoneStore((s) => s.isMaterialChange);
  const loading = useHeadstoneStore((s) => s.loading);
  const pathname = usePathname();
  const isMobileDesignerStep =
    getDesignerStepSlug(pathname) !== null && size.width < 768;
  const setLoading = useHeadstoneStore((s) => s.setLoading);
  const productId = useHeadstoneStore((s) => s.productId);
  const catalog = useHeadstoneStore((s) => s.catalog);
  const isTraditionalEngravedHeadstone =
    productId === '124' || catalog?.product.id === '124';
  const isPlaque =
    catalog?.product.type === 'plaque' ||
    catalog?.product.type === 'bronze_plaque';
  const isBronzePlaque = productId === '5' || catalog?.product.id === '5';
  const isGranitePlaque = productId === '30' || productId === '34';
  const isFullColourPlaque = catalog?.product.id === '32';
  const isUrn = catalog?.product.type === 'urn';
  const suppressInscriptionSelectionOutline =
    isUrn &&
    (catalog?.product.id === '2350' ||
      catalog.product.name.toLowerCase().includes('stainless steel'));
  const isStainlessSteel =
    catalog?.product.id === '1' ||
    catalog?.product.id === '23' ||
    catalog?.product.id === '52';
  const showStainlessRim =
    catalog?.product.id === '1' || catalog?.product.id === '23';
  const ssCorners = useHeadstoneStore((s) => s.ssCorners);
  const ssHoles = useHeadstoneStore((s) => s.ssHoles);
  const fixingType = useHeadstoneStore((s) => s.fixingType);
  const ssFinish: 'brushed' | 'polished' = headstoneMaterialUrl?.includes(
    'high-polished-ss-swatch',
  )
    ? 'polished'
    : 'brushed';
  const bronzeBorderColor = '#FFDFA3';
  const useShapeOutlineBorder =
    isBronzePlaque &&
    Boolean(shapeUrl?.includes('oval_') || shapeUrl?.includes('circle'));
  const isNonRectangularPlaque =
    isPlaque &&
    Boolean(shapeUrl?.includes('oval_') || shapeUrl?.includes('circle'));
  const isPetRockPlaque = productId === '135' || catalog?.product.id === '135';

  const remapLayoutsBetweenBoxes = React.useCallback(
    (oldBox: THREE.Box3, newBox: THREE.Box3) => {
      const oldMetrics = getBoxMetrics(oldBox);
      const newMetrics = getBoxMetrics(newBox);

      useHeadstoneStore.setState((state) => {
        const updates: Partial<typeof state> = {};

        if (state.inscriptions.length > 0) {
          let linesChanged = false;
          const remappedLines = state.inscriptions.map((line) => {
            if (line.target === 'base' || line.target === 'ledger') {
              return line;
            }
            const originalX = line.xPos ?? 0;
            const originalY = line.yPos ?? 0;
            const mapped = remapPointBetweenBoxes(
              originalX,
              originalY,
              oldMetrics,
              newMetrics,
            );
            if (
              Math.abs(mapped.x - originalX) > BBOX_EPSILON ||
              Math.abs(mapped.y - originalY) > BBOX_EPSILON
            ) {
              linesChanged = true;
              return { ...line, xPos: mapped.x, yPos: mapped.y };
            }
            return line;
          });
          if (linesChanged) {
            updates.inscriptions = remappedLines;
          }
        }

        if (Object.keys(state.additionOffsets).length > 0) {
          let additionClone: typeof state.additionOffsets | null = null;
          for (const [id, offset] of Object.entries(state.additionOffsets)) {
            const surface = offset.targetSurface ?? 'headstone';
            if (surface === 'base' || surface === 'ledger') continue;
            const absolutePoint = absoluteFromCenterOffsets(
              offset.xPos,
              offset.yPos,
              oldMetrics,
            );
            const mapped = remapPointBetweenBoxes(
              absolutePoint.x,
              absolutePoint.y,
              oldMetrics,
              newMetrics,
            );
            const nextOffsets = centerOffsetsFromAbsolute(
              mapped.x,
              mapped.y,
              newMetrics,
            );
            if (
              Math.abs((offset.xPos ?? 0) - nextOffsets.xPos) > BBOX_EPSILON ||
              Math.abs((offset.yPos ?? 0) - nextOffsets.yPos) > BBOX_EPSILON
            ) {
              if (!additionClone) {
                additionClone = { ...state.additionOffsets };
              }
              additionClone[id] = {
                ...offset,
                xPos: nextOffsets.xPos,
                yPos: nextOffsets.yPos,
              };
            }
          }
          if (additionClone) {
            updates.additionOffsets = additionClone;
          }
        }

        if (Object.keys(state.motifOffsets).length > 0) {
          let motifClone: typeof state.motifOffsets | null = null;
          for (const [id, offset] of Object.entries(state.motifOffsets)) {
            const surface = offset.target ?? 'headstone';
            if (surface === 'base' || surface === 'ledger') continue;
            const isAbsolute =
              (offset.coordinateSpace ?? 'offset') === 'absolute';

            if (isAbsolute) {
              const originalX = offset.xPos ?? 0;
              const originalY = offset.yPos ?? 0;
              const mapped = remapPointBetweenBoxes(
                originalX,
                originalY,
                oldMetrics,
                newMetrics,
              );
              if (
                Math.abs(mapped.x - originalX) > BBOX_EPSILON ||
                Math.abs(mapped.y - originalY) > BBOX_EPSILON
              ) {
                if (!motifClone) {
                  motifClone = { ...state.motifOffsets };
                }
                motifClone[id] = { ...offset, xPos: mapped.x, yPos: mapped.y };
              }
            } else {
              const absolutePoint = absoluteFromCenterOffsets(
                offset.xPos,
                offset.yPos,
                oldMetrics,
              );
              const mapped = remapPointBetweenBoxes(
                absolutePoint.x,
                absolutePoint.y,
                oldMetrics,
                newMetrics,
              );
              const nextOffsets = centerOffsetsFromAbsolute(
                mapped.x,
                mapped.y,
                newMetrics,
              );
              if (
                Math.abs((offset.xPos ?? 0) - nextOffsets.xPos) >
                  BBOX_EPSILON ||
                Math.abs((offset.yPos ?? 0) - nextOffsets.yPos) > BBOX_EPSILON
              ) {
                if (!motifClone) {
                  motifClone = { ...state.motifOffsets };
                }
                motifClone[id] = {
                  ...offset,
                  xPos: nextOffsets.xPos,
                  yPos: nextOffsets.yPos,
                };
              }
            }
          }
          if (motifClone) {
            updates.motifOffsets = motifClone;
          }
        }

        if (state.selectedImages.length > 0) {
          let imagesChanged = false;
          const remappedImages = state.selectedImages.map((image) => {
            const surface = image.target ?? 'headstone';
            if (surface === 'base' || surface === 'ledger') {
              return image;
            }
            const originalX = image.xPos ?? 0;
            const originalY = image.yPos ?? 0;
            const mapped = remapPointBetweenBoxes(
              originalX,
              originalY,
              oldMetrics,
              newMetrics,
            );
            if (
              Math.abs(mapped.x - originalX) > BBOX_EPSILON ||
              Math.abs(mapped.y - originalY) > BBOX_EPSILON
            ) {
              imagesChanged = true;
              return { ...image, xPos: mapped.x, yPos: mapped.y };
            }
            return image;
          });
          if (imagesChanged) {
            updates.selectedImages = remappedImages;
          }
        }

        if (Object.keys(state.emblemOffsets).length > 0) {
          let emblemClone: typeof state.emblemOffsets | null = null;
          for (const [id, offset] of Object.entries(state.emblemOffsets)) {
            const surface = offset.target ?? 'headstone';
            if (surface === 'base' || surface === 'ledger') continue;
            const isAbsolute =
              (offset.coordinateSpace ?? 'offset') === 'absolute';
            const absolutePoint = isAbsolute
              ? { x: offset.xPos ?? 0, y: offset.yPos ?? 0 }
              : absoluteFromCenterOffsets(offset.xPos, offset.yPos, oldMetrics);
            const mapped = remapPointBetweenBoxes(
              absolutePoint.x,
              absolutePoint.y,
              oldMetrics,
              newMetrics,
            );
            const nextPoint = isAbsolute
              ? { xPos: mapped.x, yPos: mapped.y }
              : centerOffsetsFromAbsolute(mapped.x, mapped.y, newMetrics);
            if (
              Math.abs((offset.xPos ?? 0) - nextPoint.xPos) > BBOX_EPSILON ||
              Math.abs((offset.yPos ?? 0) - nextPoint.yPos) > BBOX_EPSILON
            ) {
              if (!emblemClone) emblemClone = { ...state.emblemOffsets };
              emblemClone[id] = {
                ...offset,
                xPos: nextPoint.xPos,
                yPos: nextPoint.yPos,
              };
            }
          }
          if (emblemClone) updates.emblemOffsets = emblemClone;
        }

        return updates;
      });
    },
    [],
  );

  const heightM = React.useMemo(() => heightMm / 1000, [heightMm]);
  const widthM = React.useMemo(() => widthMm / 1000, [widthMm]);

  const isLegacyCatBowlShape =
    isPetRockPlaque &&
    Boolean(
      shapeUrl?.includes('cat_bowl.svg') ||
        shapeUrl?.includes('cat_bowl_a.svg') ||
        shapeUrl?.includes('cat_bowl2.svg') ||
        shapeUrl?.includes('cat_bowl.json'),
    );
  const isLegacyPetBowlShape =
    isPetRockPlaque &&
    Boolean(
      shapeUrl?.includes('pet_bowl.svg') ||
        shapeUrl?.includes('pet_bowl_a.svg'),
    );
  const requestedUrl = isLegacyCatBowlShape
    ? '/shapes/headstones/pet_bowl_outline.svg?petRock=cat'
    : isLegacyPetBowlShape
      ? shapeUrl?.includes('petRock=cat')
        ? '/shapes/headstones/pet_bowl_outline.svg?petRock=cat'
        : '/shapes/headstones/pet_bowl_outline.svg?petRock=dog'
      : shapeUrl || DEFAULT_SHAPE_URL;
  const isPetBowlOutlineShape = requestedUrl.includes('pet_bowl_outline.svg');
  const isCatBowlShape =
    requestedUrl.includes('petRock=cat') ||
    isLegacyCatBowlShape ||
    (isPetRockPlaque &&
      isPetBowlOutlineShape &&
      !requestedUrl.includes('petRock=dog'));
  const isDogBowlShape = requestedUrl.includes('petRock=dog');
  const bowlArtworkOverlayUrl = isCatBowlShape
    ? '/shapes/headstones/cat_bowl_a.svg'
    : isDogBowlShape
      ? '/shapes/headstones/pet_bowl_a.svg'
      : null;
  const swatchTex = React.useMemo(() => {
    if (!headstoneMaterialUrl) {
      return `${TEX_BASE}${DEFAULT_TEX}`;
    }
    if (
      headstoneMaterialUrl.startsWith('http') ||
      headstoneMaterialUrl.startsWith('data:') ||
      headstoneMaterialUrl.startsWith('blob:')
    ) {
      return headstoneMaterialUrl;
    }
    if (headstoneMaterialUrl.startsWith('/')) {
      return headstoneMaterialUrl;
    }
    return `/${headstoneMaterialUrl.replace(/^\/+/, '')}`;
  }, [headstoneMaterialUrl]);
  const requestedTex = useGraniteRenderUrl(swatchTex);

  const isBlobOrDataTex =
    requestedTex.startsWith('blob:') || requestedTex.startsWith('data:');

  const [visibleUrl, setVisibleUrl] = React.useState<string | null>(null);
  // Re-introduce visibleTex state to decouple loading from display
  const [visibleTex, setVisibleTex] = React.useState<string | null>(
    () => requestedTex,
  );
  const pendingTextureSwap = React.useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const [fitTick, setFitTick] = React.useState(0);

  const resolvedUrl = visibleUrl ?? requestedUrl;
  const resolvedTex = visibleTex ?? requestedTex;
  const shapeSwapping = requestedUrl !== visibleUrl;
  const isPending = false;

  // For urns, only show enamel inlay for actual background/color/upload URLs.
  // Filter out the default granite fallback and the "No Background" sentinel.
  const urnInlayTexUrl = React.useMemo(() => {
    if (!isUrn) return null;
    if (!headstoneMaterialUrl) return null;
    if (headstoneMaterialUrl.includes('ss-swatch')) return null;
    if (headstoneMaterialUrl.startsWith('/textures/')) return null;
    return resolvedTex;
  }, [isUrn, headstoneMaterialUrl, resolvedTex]);

  const fixedShapeSlugs = React.useMemo(
    () =>
      new Set([
        'headstone_3.svg',
        'headstone_5.svg',
        'ferry.svg',
        'war-tank.svg',
        'military-boot.svg',
        'palace-guards-with-machine-gun-variant.svg',
        'communications-soldier.svg',
        'paratrooper.svg',
        'pledge-soldier.svg',
        'soldier.svg',
        'soldier (1).svg',
        'firefighters.svg',
        'firemen.svg',
        'fire.svg',
        'first-aid-kit.svg',
        'helmet.svg',
        'medical-doctor-profession-specialist-medic.svg',
      ]),
    [],
  );
  const currentShapeSlug = React.useMemo(() => {
    if (!resolvedUrl) return null;
    const parts = resolvedUrl.split('/');
    return parts[parts.length - 1]?.toLowerCase() ?? null;
  }, [resolvedUrl]);
  const isCustomUploadedShape =
    resolvedUrl.startsWith('data:image/svg+xml') ||
    resolvedUrl.startsWith('blob:');
  const isFixedHeadstoneAsset = React.useMemo(() => {
    if (!currentShapeSlug) return false;
    if (fixedShapeSlugs.has(currentShapeSlug)) return true;
    return currentShapeSlug.includes('headstone_');
  }, [currentShapeSlug, fixedShapeSlugs]);
  const selectedCatalogShape = React.useMemo(() => {
    const pathname = resolvedUrl.split(/[?#]/)[0];
    return data.shapes.find(
      (shape) => pathname === `/shapes/headstones/${shape.image}`,
    );
  }, [resolvedUrl]);
  const showSvgEngraving = selectedCatalogShape?.sandblastedBorders === true;
  const isTraditionalEngraved = Boolean(
    catalog?.product.name.toLowerCase().includes('traditional engraved'),
  );
  const engravingStrokeWidthMm = isTraditionalEngraved
    ? catalog?.product.additions.find(
        (addition) => addition.type === 'inscription',
      )?.minHeight
    : undefined;
  const preserveTopForShape =
    !isCustomUploadedShape &&
    !isFixedHeadstoneAsset &&
    !isUrn &&
    !isNonRectangularPlaque &&
    !isPetRockPlaque;
  const targetHeightForShape = heightM;
  const targetWidthForShape = widthM;
  const headstoneDepth = isPlaque ? 0.5 : uprightThickness / 10;

  // Removed auto-initialization - let users choose "No Border" if they want
  // React.useEffect(() => {
  //   if (isPlaque && !borderName) {
  //     setBorderName('Border 1');
  //   }
  // }, [isPlaque, borderName, setBorderName]);

  React.useEffect(() => {
    return () => {
      if (pendingTextureSwap.current) {
        clearTimeout(pendingTextureSwap.current);
        pendingTextureSwap.current = null;
      }
    };
  }, []);

  const textureTransitioning = requestedTex !== visibleTex;

  React.useEffect(() => {
    const shouldLoad = shapeSwapping || textureTransitioning || fontLoading;
    setLoading(shouldLoad);
  }, [shapeSwapping, textureTransitioning, fontLoading, setLoading]);

  // Handle Texture Updates via Transition. Keep the current material on screen
  // until the next texture has resolved; changing a granite must never suspend
  // the whole headstone subtree for a frame.
  // Blob/data URLs are local and can be applied immediately.
  React.useEffect(() => {
    if ((shapeSwapping || isBlobOrDataTex) && requestedTex !== visibleTex) {
      setVisibleTex(requestedTex);
      invalidate();
    }
  }, [requestedTex, visibleTex, shapeSwapping, isBlobOrDataTex, invalidate]);

  // Trigger fit when switching view modes and assets are ready
  React.useEffect(() => {
    if (
      !isMaterialChange &&
      visibleUrl === requestedUrl &&
      visibleTex === requestedTex
    ) {
      // Trigger fit
      setFitTick((n) => n + 1);
    }
  }, [isMaterialChange, visibleUrl, requestedUrl, visibleTex, requestedTex]);

  React.useEffect(() => {
    const id = requestAnimationFrame(() => setFitTick((n) => n + 1));
    return () => cancelAnimationFrame(id);
  }, []);

  React.useEffect(() => {
    const id = requestAnimationFrame(() => {
      const mesh = resolvedHeadstoneMeshRef.current;
      if (!mesh?.geometry) return;
      const geometry = mesh.geometry as THREE.BufferGeometry;
      geometry.computeBoundingBox();
      const bbox = geometry.boundingBox?.clone();
      if (!bbox) return;
      const prev = currentBoundingBoxRef.current;
      if (!prev || !prev.equals(bbox)) {
        currentBoundingBoxRef.current = bbox;
        setBboxVersion((v) => v + 1);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [resolvedHeadstoneMeshRef, visibleUrl, widthMm, heightMm, fitTick]);

  React.useEffect(() => {
    if (!shapeUrl) return;
    if (loading) return;
    if (observedLayoutRevision.current !== layoutRevision) {
      observedLayoutRevision.current = layoutRevision;
      pendingRemapRef.current = null;
      prevShapeUrlRef.current = shapeUrl;
      return;
    }
    const state = useHeadstoneStore.getState();
    const hasExistingHeadstoneLayout =
      state.inscriptions.some(
        (line) => (line.target ?? 'headstone') === 'headstone',
      ) ||
      Object.values(state.motifOffsets).some(
        (offset) => (offset.target ?? 'headstone') === 'headstone',
      ) ||
      Object.values(state.additionOffsets).some(
        (offset) => (offset.targetSurface ?? 'headstone') === 'headstone',
      ) ||
      state.selectedImages.some(
        (image) => (image.target ?? 'headstone') === 'headstone',
      );
    if (
      prevShapeUrlRef.current &&
      prevShapeUrlRef.current !== shapeUrl &&
      currentBoundingBoxRef.current &&
      hasExistingHeadstoneLayout
    ) {
      pendingRemapRef.current = {
        oldBox: currentBoundingBoxRef.current.clone(),
        targetShapeUrl: shapeUrl,
        layoutRevision,
      };
    }
    prevShapeUrlRef.current = shapeUrl;
  }, [shapeUrl, loading, layoutRevision]);

  React.useEffect(() => {
    if (loading) return;
    const pending = pendingRemapRef.current;
    if (!pending) return;
    if (pending.layoutRevision !== layoutRevision) {
      pendingRemapRef.current = null;
      return;
    }
    if (visibleUrl !== pending.targetShapeUrl) return;
    const newBox = currentBoundingBoxRef.current;
    if (!newBox) return;
    remapLayoutsBetweenBoxes(pending.oldBox, newBox);
    pendingRemapRef.current = null;
  }, [
    visibleUrl,
    remapLayoutsBetweenBoxes,
    bboxVersion,
    loading,
    layoutRevision,
  ]);

  const renderUnscaledDesign = (api: HeadstoneAPI) => (
    <TabletDesign
      api={api}
      suppressInscriptionSelectionOutline={suppressInscriptionSelectionOutline}
    />
  );

  return (
    <>
      <group ref={tabletRef}>
        <React.Suspense fallback={null}>
          <group
            userData={{
              previewHeadstone: true,
              previewShapeUrl: shapeUrl,
              previewShapeReady: !shapeSwapping,
              previewHeadstoneMaterialUrl: headstoneMaterialUrl,
              previewHeadstoneMaterialReady: !textureTransitioning,
            }}
          >
            <SvgHeadstone
              key={resolvedUrl}
              url={resolvedUrl}
              depth={headstoneDepth}
              scale={0.01}
              faceTexture={resolvedTex}
              sideTexture={
                isFullColourPlaque || isUrn || isStainlessSteel
                  ? null
                  : resolvedTex
              }
              stretchFace={isFullColourPlaque}
              isFullColourPlaque={isFullColourPlaque}
              isBronzePlaque={isBronzePlaque}
              isUrn={isUrn}
              isStainlessSteel={isStainlessSteel}
              showStainlessRim={showStainlessRim}
              ssFinish={ssFinish}
              cornerRadius={
                isStainlessSteel && ssCorners === 'rounded' ? 25 : 0
              }
              tileSize={graniteTileSize(resolvedTex)}
              sideTileSize={graniteTileSize(resolvedTex)}
              topTileSize={graniteTileSize(resolvedTex)}
              targetHeight={targetHeightForShape}
              targetWidth={targetWidthForShape}
              // Uploaded SVGs are converted into the physical stone geometry by
              // SvgHeadstone. Repainting the source on top duplicated it as a
              // black, flat image.
              sourceSvgOverlayUrl={bowlArtworkOverlayUrl}
              showSvgEngraving={showSvgEngraving}
              engravingColor={
                isTraditionalEngravedHeadstone ? insetContourColor : undefined
              }
              engravingStrokeWidthMm={engravingStrokeWidthMm}
              preserveTop={preserveTopForShape}
              bevel={
                isFixedHeadstoneAsset &&
                // The sandblasted shape outline follows the SVG's outer contour.
                // A bevel shrinks only the front cap, leaving a visible granite
                // rim beyond the coloured line on curved and detailed shapes.
                !showSvgEngraving &&
                // The tank has a detailed, concave outline. A broad bevel pulls
                // its front cap inward from the perimeter and makes the right
                // wall look offset from the face.
                currentShapeSlug !== 'war-tank.svg' &&
                currentShapeSlug !== 'military-boot.svg' &&
                currentShapeSlug !==
                  'palace-guards-with-machine-gun-variant.svg' &&
                currentShapeSlug !== 'communications-soldier.svg' &&
                currentShapeSlug !== 'paratrooper.svg' &&
                currentShapeSlug !== 'pledge-soldier.svg' &&
                currentShapeSlug !== 'soldier.svg' &&
                currentShapeSlug !== 'soldier (1).svg' &&
                currentShapeSlug !== 'firefighters.svg' &&
                currentShapeSlug !== 'firemen.svg' &&
                currentShapeSlug !== 'fire.svg' &&
                currentShapeSlug !== 'first-aid-kit.svg' &&
                currentShapeSlug !== 'helmet.svg' &&
                currentShapeSlug !==
                  'medical-doctor-profession-specialist-medic.svg' &&
                !isPlaque &&
                !isUrn &&
                !isStainlessSteel &&
                headstoneStyle !== 'slant'
              }
              showEdges={false}
              headstoneStyle={headstoneStyle}
              slantThickness={slantThickness}
              selectedAdditions={selectedAdditions}
              unscaledChildren={renderUnscaledDesign}
              meshProps={{
                name: 'headstone',
                onClick: (e) => {
                  logger.log(
                    '[ShapeSwapper] Headstone onClick, event object:',
                    e.object.name,
                  );
                  e.stopPropagation();

                  // Don't select headstone if clicking on an image
                  // Images have renderOrder 999, headstone has lower/default
                  if (e.object.renderOrder === 999) {
                    logger.log(
                      '[ShapeSwapper] Ignoring click - it was on an image',
                    );
                    return;
                  }

                  setSelectedInscriptionId(null);
                  setSelectedAdditionId(null);
                  setSelectedMotifId(null);
                  setSelectedImageId(null);
                  setSelectedEmblemId(null);
                  setActivePanel(null);
                  setEditingObject('headstone');
                  setSelected('headstone');
                },
              }}
            >
              {(api: HeadstoneAPI, _selectedAdditionIds: string[]) => {
                if (resolvedHeadstoneMeshRef && api.mesh.current) {
                  (resolvedHeadstoneMeshRef as any).current = api.mesh.current;
                }

                return (
                  <>
                    {/* Design content is rendered through unscaledChildren above.
                      Keep surfaceScaleRef reserved for physical decorations. */}
                    {false && (
                      <>
                        {headstoneInscriptions.map((line: Line, i: number) => {
                          const zBump =
                            (headstoneInscriptions.length - 1 - i) * 0.00005;
                          const scaledX = line.xPos ?? 0;
                          const scaledY = line.yPos ?? 0;
                          return (
                            <ErrorBoundary key={line.id}>
                              <React.Suspense fallback={null}>
                                <HeadstoneInscription
                                  ref={line.ref}
                                  id={line.id}
                                  headstone={api}
                                  surface="headstone"
                                  font={
                                    FONT_MAP[line.font] ||
                                    '/fonts/ebgaramond.woff2'
                                  }
                                  editable
                                  selected={
                                    !suppressInscriptionSelectionOutline &&
                                    selectedInscriptionId === line.id
                                  }
                                  onSelectInscription={() => {
                                    setSelected(null);
                                    setSelectedMotifId(null); // Clear motif selection
                                    setSelectedAdditionId(null); // Clear addition selection
                                    setSelectedInscriptionId(line.id);

                                    // Navigate to inscriptions if not already there
                                    if (
                                      getDesignerStepSlug(pathname) !==
                                      'inscriptions'
                                    ) {
                                      router.push(
                                        getDesignerProductStepHref(
                                          'inscriptions',
                                          productId,
                                        ),
                                      );
                                    }

                                    if (typeof window !== 'undefined') {
                                      window.dispatchEvent(
                                        new CustomEvent('openFullscreenPanel', {
                                          detail: { panel: 'inscriptions' },
                                        }),
                                      );
                                    }
                                  }}
                                  color={line.color}
                                  lift={0.002}
                                  xPos={scaledX}
                                  yPos={scaledY}
                                  coordinateSpace={line.coordinateSpace}
                                  rotationDeg={line.rotationDeg}
                                  height={line.sizeMm}
                                  text={line.text}
                                  textAlign={line.textAlign}
                                  zBump={zBump}
                                  layer={line.layer}
                                />
                              </React.Suspense>
                            </ErrorBoundary>
                          );
                        })}

                        {headstoneAdditionIds.map((additionId, i) => (
                          <ErrorBoundary key={`${additionId}-${i}`}>
                            <React.Suspense fallback={null}>
                              <AdditionModel
                                id={additionId}
                                headstone={api}
                                surface="headstone"
                                index={i}
                              />
                            </React.Suspense>
                          </ErrorBoundary>
                        ))}

                        {headstoneMotifs.map((motif, i) => (
                          <ErrorBoundary key={`${motif.id}-${i}`}>
                            <React.Suspense fallback={null}>
                              <MotifModel
                                id={motif.id}
                                svgPath={motif.svgPath}
                                color={motif.color}
                                headstone={api}
                                surface="headstone"
                                index={i}
                                layer={motifOffsets[motif.id]?.layer}
                              />
                            </React.Suspense>
                          </ErrorBoundary>
                        ))}

                        {headstoneImages.map((image, i) => (
                          <ErrorBoundary key={`${image.id}-${i}`}>
                            <React.Suspense fallback={null}>
                              <ImageModel
                                id={image.id}
                                imageUrl={image.imageUrl}
                                widthMm={image.widthMm}
                                heightMm={image.heightMm}
                                xPos={image.xPos}
                                yPos={image.yPos}
                                rotationZ={image.rotationZ}
                                typeId={image.typeId}
                                maskShape={image.maskShape}
                                headstone={api}
                                surface="headstone"
                                index={i}
                                coordinateSpace={image.coordinateSpace}
                                layer={image.layer}
                              />
                            </React.Suspense>
                          </ErrorBoundary>
                        ))}

                        {headstoneEmblems.map((emblem, i) => (
                          <ErrorBoundary key={`emblem-${emblem.id}-${i}`}>
                            <React.Suspense fallback={null}>
                              <EmblemModel
                                id={emblem.id}
                                emblemId={emblem.emblemId}
                                imageUrl={emblem.imageUrl}
                                headstone={api}
                                surface="headstone"
                                index={i}
                              />
                            </React.Suspense>
                          </ErrorBoundary>
                        ))}
                      </>
                    )}

                    {/* Render border if set */}
                    {borderName && isPlaque && (
                      <ErrorBoundary>
                        <React.Suspense fallback={null}>
                          <BronzeBorder
                            borderName={borderName}
                            plaqueWidth={api.worldWidth}
                            plaqueHeight={api.worldHeight}
                            unitsPerMeter={api.unitsPerMeter}
                            frontZ={api.frontZ}
                            color={bronzeBorderColor}
                            depth={headstoneDepth}
                            isStainlessSteel={isFullColourPlaque}
                            outlinePoints={api.outlinePoints}
                            useShapeOutlineBorder={useShapeOutlineBorder}
                            shapeUrl={shapeUrl}
                            surfaceScaleX={
                              widthM / Math.max(1e-6, api.worldWidth)
                            }
                            surfaceScaleY={
                              heightM / Math.max(1e-6, api.worldHeight)
                            }
                          />
                        </React.Suspense>
                      </ErrorBoundary>
                    )}

                    {isBronzePlaque && (
                      <PlaqueFixings
                        fixingType={fixingType}
                        worldWidth={api.worldWidth}
                        worldHeight={api.worldHeight}
                        depth={headstoneDepth}
                        unitsPerMeter={api.unitsPerMeter}
                        depthUnitsPerMeter={api.depthUnitsPerMeter}
                        surfaceScaleX={widthM / Math.max(1e-6, api.worldWidth)}
                        surfaceScaleY={
                          heightM / Math.max(1e-6, api.worldHeight)
                        }
                      />
                    )}

                    {/* Mounting holes for SS plaque (product 52) */}
                    {isStainlessSteel && (
                      <SsPlaqueHoles
                        ssHoles={ssHoles}
                        worldWidth={api.worldWidth}
                        worldHeight={api.worldHeight}
                        meshRef={api.mesh}
                      />
                    )}

                    {/* Urn stainless steel border effect: vitreous enamel inlay in front of urn body */}
                    {isUrn && (
                      <UrnEnamelInlay
                        api={api}
                        textureUrl={urnInlayTexUrl}
                        shapeUrl={shapeUrl}
                      />
                    )}

                    {/* Render inset contour line for headstones */}
                    {showInsetContour &&
                      !isPlaque &&
                      isContourSupported(shapeUrl) && (
                        <InsetContourLine
                          headstone={api}
                          color={
                            isTraditionalEngravedHeadstone
                              ? insetContourColor
                              : '#ffffff'
                          }
                        />
                      )}
                  </>
                );
              }}
            </SvgHeadstone>
          </group>
        </React.Suspense>

        {catalog?.product.type === 'full-monument' ? (
          <FullMonumentFit trigger={fitTick} />
        ) : (
          <AutoFit
            target={
              isMobileDesignerStep && editingObject === 'headstone'
                ? (resolvedHeadstoneMeshRef as React.RefObject<THREE.Object3D>)
                : (fitTargetRef ?? tabletRef)
            }
            anchor={resolvedHeadstoneMeshRef as React.RefObject<THREE.Object3D>}
            margin={1.2}
            plaqueZoom={isBronzePlaque || isGranitePlaque ? 1.3 : 1}
            pad={0}
            duration={0.25}
            readyTimeoutMs={100}
            trigger={fitTick}
          />
        )}
      </group>

      {!shapeSwapping && !isBlobOrDataTex && textureTransitioning && (
        <React.Suspense fallback={null}>
          <PreloadTexture
            url={requestedTex}
            hasSideTexture={!isFullColourPlaque && !isUrn && !isStainlessSteel}
            onReady={() => {
              if (pendingTextureSwap.current) {
                clearTimeout(pendingTextureSwap.current);
              }
              pendingTextureSwap.current = setTimeout(() => {
                setVisibleTex(requestedTex);
                invalidate();
                pendingTextureSwap.current = null;
              }, 300);
            }}
          />
        </React.Suspense>
      )}

      {shapeSwapping && (
        <React.Suspense fallback={null}>
          <PreloadShape
            url={requestedUrl}
            onReady={() => {
              setVisibleUrl(requestedUrl);
              requestAnimationFrame(() => setFitTick((n) => n + 1));
              invalidate();
            }}
          />
        </React.Suspense>
      )}
    </>
  );
}

export function TabletDesign({
  api,
  side,
  suppressInscriptionSelectionOutline = false,
}: {
  api: HeadstoneAPI;
  side?: TwinSide;
  suppressInscriptionSelectionOutline?: boolean;
}) {
  const activeSide = useHeadstoneStore((s) => s.construction?.activeSide);
  const pathname = usePathname();
  const router = useRouter();
  const productId = useHeadstoneStore((s) => s.productId);
  const selectedInscriptionId = useHeadstoneStore(
    (s) => s.selectedInscriptionId,
  );
  const setSelected = useHeadstoneStore((s) => s.setSelected);
  const setSelectedMotifId = useHeadstoneStore((s) => s.setSelectedMotifId);
  const setSelectedAdditionId = useHeadstoneStore(
    (s) => s.setSelectedAdditionId,
  );
  const setSelectedInscriptionId = useHeadstoneStore(
    (s) => s.setSelectedInscriptionId,
  );
  const motifOffsets = useHeadstoneStore((s) => s.motifOffsets);
  const belongs = useSideFilter(side);
  const inscriptions = useHeadstoneStore((s) => s.inscriptions);
  const selectedAdditions = useHeadstoneStore((s) => s.selectedAdditions);
  const additionOffsets = useHeadstoneStore((s) => s.additionOffsets);
  const selectedMotifs = useHeadstoneStore((s) => s.selectedMotifs);
  const selectedImages = useHeadstoneStore((s) => s.selectedImages);
  const selectedEmblems = useHeadstoneStore((s) => s.selectedEmblems);
  const emblemOffsets = useHeadstoneStore((s) => s.emblemOffsets);
  const headstoneInscriptions = React.useMemo(
    () =>
      inscriptions.filter(
        (line) =>
          belongs('text:' + line.id) &&
          (line.target ?? 'headstone') === 'headstone',
      ),
    [belongs, inscriptions],
  );

  const headstoneAdditionIds = React.useMemo(
    () =>
      selectedAdditions.filter(
        (additionId) =>
          belongs('addition:' + additionId) &&
          (additionOffsets[additionId]?.targetSurface ?? 'headstone') ===
            'headstone',
      ),
    [belongs, selectedAdditions, additionOffsets],
  );

  const headstoneMotifs = React.useMemo(
    () =>
      selectedMotifs.filter(
        (motif) =>
          belongs('motif:' + motif.id) &&
          (motifOffsets[motif.id]?.target ?? 'headstone') === 'headstone',
      ),
    [belongs, selectedMotifs, motifOffsets],
  );

  const headstoneImages = React.useMemo(
    () =>
      selectedImages.filter(
        (image) =>
          belongs('image:' + image.id) &&
          (image.target ?? 'headstone') === 'headstone',
      ),
    [belongs, selectedImages],
  );

  const headstoneEmblems = React.useMemo(
    () =>
      selectedEmblems.filter(
        (emblem) =>
          belongs('emblem:' + emblem.id) &&
          (emblemOffsets[emblem.id]?.target ?? 'headstone') === 'headstone',
      ),
    [belongs, selectedEmblems, emblemOffsets],
  );

  return (
    <>
      {(!side || activeSide === side) &&
        (getDesignerStepSlug(pathname) === 'design-menu' ||
          (getDesignerStepSlug(pathname) === 'select-size' &&
            headstoneInscriptions.some((line) =>
              line.id.startsWith('template:still-waters:'),
            ))) && (
          <TemplatePhotoSlots
            headstone={api}
            onSelect={(index) => {
              const state = useHeadstoneStore.getState();
              state.setTemplatePhotoSlot(index);
              state.setSelectedImageId(null);
              state.setActivePanel(null);
              router.push(
                getDesignerProductStepHref('select-images', productId),
              );
            }}
          />
        )}
      {headstoneInscriptions.map((line: Line, i: number) => {
        const zBump = (headstoneInscriptions.length - 1 - i) * 0.00005;
        return (
          <ErrorBoundary key={line.id}>
            <React.Suspense fallback={null}>
              <HeadstoneInscription
                ref={line.ref}
                id={line.id}
                headstone={api}
                surface="headstone"
                font={FONT_MAP[line.font] || '/fonts/ebgaramond.woff2'}
                editable
                selected={
                  !suppressInscriptionSelectionOutline &&
                  selectedInscriptionId === line.id
                }
                onSelectInscription={() => {
                  setSelected(null);
                  setSelectedMotifId(null);
                  setSelectedAdditionId(null);
                  setSelectedInscriptionId(line.id);
                  if (getDesignerStepSlug(pathname) !== 'inscriptions') {
                    router.push(
                      getDesignerProductStepHref('inscriptions', productId),
                    );
                  }
                  window.dispatchEvent(
                    new CustomEvent('openFullscreenPanel', {
                      detail: { panel: 'inscriptions' },
                    }),
                  );
                }}
                color={line.color}
                lift={0.002}
                xPos={line.xPos ?? 0}
                yPos={line.yPos ?? 0}
                coordinateSpace={line.coordinateSpace}
                rotationDeg={line.rotationDeg}
                height={line.sizeMm}
                text={line.text}
                textAlign={line.textAlign}
                zBump={zBump}
                layer={line.layer}
              />
            </React.Suspense>
          </ErrorBoundary>
        );
      })}
      {headstoneAdditionIds.map((additionId, i) => (
        <ErrorBoundary key={`${additionId}-${i}`}>
          <React.Suspense fallback={null}>
            <AdditionModel
              id={additionId}
              headstone={api}
              surface="headstone"
              index={i}
            />
          </React.Suspense>
        </ErrorBoundary>
      ))}
      {headstoneMotifs.map((motif, i) => (
        <ErrorBoundary key={`${motif.id}-${i}`}>
          <React.Suspense fallback={null}>
            <MotifModel
              id={motif.id}
              svgPath={motif.svgPath}
              color={motif.color}
              headstone={api}
              surface="headstone"
              index={i}
              layer={motifOffsets[motif.id]?.layer}
            />
          </React.Suspense>
        </ErrorBoundary>
      ))}
      {headstoneImages.map((image, i) => (
        <ErrorBoundary key={`${image.id}-${i}`}>
          <React.Suspense fallback={null}>
            <ImageModel
              id={image.id}
              imageUrl={image.imageUrl}
              widthMm={image.widthMm}
              heightMm={image.heightMm}
              xPos={image.xPos}
              yPos={image.yPos}
              rotationZ={image.rotationZ}
              typeId={image.typeId}
              maskShape={image.maskShape}
              headstone={api}
              surface="headstone"
              index={i}
              coordinateSpace={image.coordinateSpace}
              layer={image.layer}
            />
          </React.Suspense>
        </ErrorBoundary>
      ))}
      {headstoneEmblems.map((emblem, i) => (
        <ErrorBoundary key={`emblem-${emblem.id}-${i}`}>
          <React.Suspense fallback={null}>
            <EmblemModel
              id={emblem.id}
              emblemId={emblem.emblemId}
              imageUrl={emblem.imageUrl}
              headstone={api}
              surface="headstone"
              index={i}
            />
          </React.Suspense>
        </ErrorBoundary>
      ))}
    </>
  );
}
