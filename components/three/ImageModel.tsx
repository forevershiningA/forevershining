'use client';

import LaserEtchingMaterial from './LaserEtchingMaterial';
import * as React from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { useHeadstoneStore } from '#/lib/headstone-store';
import type { HeadstoneAPI } from './headstone/SvgHeadstone';
import SelectionBox from './ObjectSelectionBox';
import { useRouter, usePathname } from 'next/navigation';
import {
  getFlexibleImageBounds,
  getImageSizeOptions,
} from '#/lib/image-size-config';

type Props = {
  id: string;
  imageUrl: string;
  widthMm: number;
  heightMm: number;
  xPos: number;
  yPos: number;
  rotationZ: number;
  typeId?: number;
  maskShape?: string;
  headstone?: HeadstoneAPI;
  index?: number;
  surface?: 'headstone' | 'base' | 'ledger';
  coordinateSpace?: 'mm-center';
  layer?: number;
};

type ImageTextureInfo = {
  texture: THREE.Texture;
  isPlaceholder: boolean;
  sourceUrl: string;
};

function createEditPlaceholderTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create placeholder canvas context');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 24;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Draw a compact edit glyph matching public/shapes/edit.svg without relying
  // on browser SVG image decoding inside the WebGL screenshot path.
  ctx.strokeRect(118, 136, 230, 250);
  ctx.beginPath();
  ctx.moveTo(246, 304);
  ctx.lineTo(338, 212);
  ctx.lineTo(386, 260);
  ctx.lineTo(294, 352);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(358, 190);
  ctx.lineTo(408, 140);
  ctx.lineTo(456, 188);
  ctx.lineTo(406, 238);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(232, 366);
  ctx.lineTo(262, 316);
  ctx.lineTo(282, 336);
  ctx.closePath();
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function isLegacySavedDesignUpload(imageUrl: string) {
  return /\/ml\/[^/]+\/saved-designs\/upload\//i.test(imageUrl);
}

export default function ImageModel({
  id,
  imageUrl,
  widthMm,
  heightMm,
  xPos,
  yPos,
  rotationZ,
  typeId,
  maskShape = 'oval_horizontal',
  headstone,
  index = 0,
  surface = 'headstone',
  coordinateSpace,
  layer = 0,
}: Props) {
  const { gl, camera, controls } = useThree();
  const router = useRouter();
  const pathname = usePathname();

  const selectedImages = useHeadstoneStore((s) => s.selectedImages);
  const setSelectedImageId = useHeadstoneStore((s) => s.setSelectedImageId);
  const selectedImageId = useHeadstoneStore((s) => s.selectedImageId);
  const setSelected = useHeadstoneStore((s) => s.setSelected);
  const setActivePanel = useHeadstoneStore((s) => s.setActivePanel);
  const updateImagePosition = useHeadstoneStore((s) => s.updateImagePosition);
  const updateImageTarget = useHeadstoneStore((s) => s.updateImageTarget);
  const updateImageSize = useHeadstoneStore((s) => s.updateImageSize);
  const updateImageSizeVariant = useHeadstoneStore(
    (s) => s.updateImageSizeVariant,
  );
  const updateImageRotation = useHeadstoneStore((s) => s.updateImageRotation);
  const removeImage = useHeadstoneStore((s) => s.removeImage);
  const ledgerWidthMm = useHeadstoneStore((s) => s.ledgerWidthMm);
  const ledgerDepthMm = useHeadstoneStore((s) => s.ledgerDepthMm);

  const ref = React.useRef<THREE.Group>(null!);
  const [dragging, setDragging] = React.useState(false);
  const [showCenterGuide, setShowCenterGuide] = React.useState(false);
  const [showHorizontalCenterGuide, setShowHorizontalCenterGuide] =
    React.useState(false);
  const centerGuideProgressRef = React.useRef(0);
  const horizontalGuideProgressRef = React.useRef(0);
  const [centerGuideProgress, setCenterGuideProgress] = React.useState(0);
  const [horizontalGuideProgress, setHorizontalGuideProgress] =
    React.useState(0);
  const selected = selectedImageId === id;
  const dragPositionRef = React.useRef<{ xPos: number; yPos: number } | null>(
    null,
  );
  const animationFrameRef = React.useRef<number | null>(null);
  const transferringRef = React.useRef(false);
  const pointerCaptureTargetRef = React.useRef<HTMLElement | null>(null);

  const dragPlane = React.useMemo(
    () => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
    [],
  );
  const ledgerPlane = React.useMemo(
    () => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
    [],
  );
  const fallbackIntersection = React.useMemo(() => new THREE.Vector3(), []);
  const [textureInfo, setTextureInfo] = React.useState<ImageTextureInfo | null>(
    null,
  );
  const [ceramicBaseData, setCeramicBaseData] = React.useState<{
    geometry: THREE.ExtrudeGeometry;
    flatGeometry: THREE.ShapeGeometry | null;
    svgWidth: number;
    svgHeight: number;
  } | null>(null);
  const planeGeometry = React.useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  React.useEffect(() => () => planeGeometry.dispose(), [planeGeometry]);

  const raycaster = React.useMemo(() => new THREE.Raycaster(), []);
  const mouse = React.useMemo(() => new THREE.Vector2(), []);
  const isLedgerSurface = surface === 'ledger';
  const isBaseSurface = surface === 'base';

  useFrame((state, delta) => {
    const nextCenter = THREE.MathUtils.damp(
      centerGuideProgressRef.current,
      dragging && showCenterGuide ? 1 : 0,
      16,
      delta,
    );
    const nextHorizontal = THREE.MathUtils.damp(
      horizontalGuideProgressRef.current,
      dragging && showHorizontalCenterGuide ? 1 : 0,
      16,
      delta,
    );

    if (Math.abs(nextCenter - centerGuideProgressRef.current) > 0.001) {
      centerGuideProgressRef.current = nextCenter;
      setCenterGuideProgress(nextCenter);
      state.invalidate();
    }
    if (Math.abs(nextHorizontal - horizontalGuideProgressRef.current) > 0.001) {
      horizontalGuideProgressRef.current = nextHorizontal;
      setHorizontalGuideProgress(nextHorizontal);
      state.invalidate();
    }
  });
  const fixedSizeOptions = React.useMemo(
    () => (typeId == null ? [] : getImageSizeOptions(typeId)),
    [typeId],
  );
  const flexibleSizeBounds = React.useMemo(
    () =>
      typeId == null || fixedSizeOptions.length > 0
        ? null
        : getFlexibleImageBounds(typeId),
    [fixedSizeOptions.length, typeId],
  );
  const selectedImage = selectedImages.find((image) => image.id === id);
  const imageAspectRatio =
    selectedImage?.croppedAspectRatio ||
    (widthMm > 0 && heightMm > 0 ? widthMm / heightMm : 1);

  const etched = typeId === 21 && !!selectedImage?.laserEffect;
  // Load image texture
  React.useEffect(() => {
    let disposed = false;
    let activeTexture: THREE.Texture | null = null;

    async function loadTexture() {
      try {
        const loader = new THREE.TextureLoader();
        loader.crossOrigin = 'anonymous';
        const shouldUsePlaceholderImmediately =
          isLegacySavedDesignUpload(imageUrl);
        const candidates = shouldUsePlaceholderImmediately
          ? []
          : Array.from(
              new Set([
                imageUrl,
                imageUrl.replace(/\/([^/]+)$/, '/$1'),
                imageUrl
                  .replace(
                    /\/saved-designs\/upload\/(\d{4})\/(\d{2})\/([^/]+)$/i,
                    '/saved-designs/upload/$3',
                  )
                  .replace(
                    /\/saved-designs\/upload\/([^/]+)$/i,
                    '/saved-designs/upload/$1',
                  ),
              ]),
            ).filter(Boolean);
        let loaded: THREE.Texture | null = null;
        for (const candidate of candidates) {
          try {
            const texture = await loader.loadAsync(candidate);
            if (etched) texture.colorSpace = THREE.SRGBColorSpace;
            loaded = texture;
            break;
          } catch {
            // try next candidate
          }
        }
        const isPlaceholder = !loaded;
        const texture = loaded ?? createEditPlaceholderTexture();
        if (disposed) {
          texture.dispose();
          return;
        }

        activeTexture = texture;
        setTextureInfo({ texture, isPlaceholder, sourceUrl: imageUrl });
      } catch (error) {
        console.error(
          '[ImageModel] Failed to load image texture',
          imageUrl,
          error,
        );
      }
    }

    loadTexture();

    return () => {
      disposed = true;
      if (activeTexture) {
        activeTexture.dispose();
      }
    };
  }, [imageUrl, etched]);

  // Load SVG mask shape for ceramic base with high-quality extrusion
  React.useEffect(() => {
    const needsCeramicBase = typeId !== 21 && typeId !== 135;
    if (!needsCeramicBase || !maskShape) {
      setCeramicBaseData(null);
      return;
    }

    let disposed = false;
    let geometry: THREE.ExtrudeGeometry | null = null;

    async function loadMaskShape() {
      try {
        const svgPath = `/shapes/masks/${maskShape}.svg`;
        const response = await fetch(svgPath);
        const svgText = await response.text();

        if (disposed) return;

        const loader = new SVGLoader();
        const svgData = loader.parse(svgText);
        const paths = svgData.paths;

        if (paths.length === 0) return;

        // Get the first path (mask outline)
        const path = paths[0];
        const shapes = SVGLoader.createShapes(path);

        if (shapes.length === 0) return;

        // HIGH-QUALITY extrusion settings for smooth edges
        const extrudeSettings = {
          depth: 2,
          bevelEnabled: true,
          bevelThickness: 0.3, // Increased for smoother bevels
          bevelSize: 0.3, // Increased for smoother bevels
          bevelSegments: 8, // Much higher for smooth curves (was 1)
          curveSegments: 64, // Much higher for smooth SVG curves (default is 12)
        };

        geometry = new THREE.ExtrudeGeometry(shapes, extrudeSettings);

        // Get SVG dimensions BEFORE centering
        geometry.computeBoundingBox();
        const bbox = geometry.boundingBox!;
        const svgWidth = bbox.max.x - bbox.min.x;
        const svgHeight = bbox.max.y - bbox.min.y;

        // Center the geometry
        const centerX = (bbox.min.x + bbox.max.x) / 2;
        const centerY = (bbox.min.y + bbox.max.y) / 2;
        geometry.translate(-centerX, -centerY, 0);

        // Create a flat 2D shape for the photo plane (masked to SVG outline)
        let flatGeometry: THREE.ShapeGeometry | null = null;
        try {
          flatGeometry = new THREE.ShapeGeometry(shapes[0], 64);
          flatGeometry.computeBoundingBox();
          const fb = flatGeometry.boundingBox!;
          const fw = fb.max.x - fb.min.x || 1;
          const fh = fb.max.y - fb.min.y || 1;
          // Remap UVs to [0,1] so the photo texture fills the shape
          // Use (1 - normalizedY) because the geometry is rendered with negative Y scale (SVG flip)
          const uvs = flatGeometry.getAttribute('uv') as THREE.BufferAttribute;
          const pos = flatGeometry.getAttribute(
            'position',
          ) as THREE.BufferAttribute;
          for (let i = 0; i < pos.count; i++) {
            uvs.setXY(
              i,
              (pos.getX(i) - fb.min.x) / fw,
              1 - (pos.getY(i) - fb.min.y) / fh,
            );
          }
          uvs.needsUpdate = true;
          // Center it (same center as the extruded geometry)
          flatGeometry.translate(-centerX, -centerY, 0);
        } catch {
          flatGeometry = null;
        }

        if (!disposed) {
          setCeramicBaseData({ geometry, flatGeometry, svgWidth, svgHeight });
        }
      } catch (error) {
        console.error('[ImageModel] Failed to load mask shape:', error);
      }
    }

    loadMaskShape();

    return () => {
      disposed = true;
      if (geometry) {
        geometry.dispose();
      }
    };
  }, [typeId, maskShape]);

  const placeOnVerticalSurface = React.useCallback(
    (clientX: number, clientY: number) => {
      if (!headstone?.mesh?.current || !gl?.domElement) return;

      const canvas = gl.domElement;
      const rect = canvas.getBoundingClientRect();
      mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);

      const targetMesh = headstone.mesh.current as THREE.Mesh;
      const intersects = raycaster.intersectObject(targetMesh, false);

      let worldPoint: THREE.Vector3 | null = null;

      if (intersects.length > 0) {
        worldPoint = intersects[0].point.clone();
      } else {
        dragPlane.normal.set(0, 0, 1);
        dragPlane.constant = -(headstone.frontZ ?? 0);
        if (raycaster.ray.intersectPlane(dragPlane, fallbackIntersection)) {
          worldPoint = fallbackIntersection.clone();
        }
      }

      if (!worldPoint) return;

      const localPt = targetMesh.worldToLocal(worldPoint);

      if (!targetMesh.geometry.boundingBox)
        targetMesh.geometry.computeBoundingBox();
      const bbox = targetMesh.geometry.boundingBox!;

      const inset = 0.01;
      const spanY = bbox.max.y - bbox.min.y;
      const minX = bbox.min.x + inset;
      const maxX = bbox.max.x - inset;
      const minY = bbox.min.y + inset + 0.04 * spanY;
      const maxY = bbox.max.y - inset;

      // Transfer headstone → base / ledger when image dragged below stone bottom
      if (
        !isBaseSurface &&
        !isLedgerSurface &&
        !transferringRef.current &&
        localPt.y < minY
      ) {
        transferringRef.current = true;
        if (animationFrameRef.current !== null) {
          cancelAnimationFrame(animationFrameRef.current);
          animationFrameRef.current = null;
        }
        const state = useHeadstoneStore.getState();
        const isFullMonument = state.catalog?.product.type === 'full-monument';
        if (isFullMonument && state.showLedger) {
          updateImageTarget(id, 'ledger', 0, 0);
        } else if (!isFullMonument && state.showBase) {
          updateImageTarget(id, 'base', 0, 0);
        }
        return;
      }

      // Transfer base → headstone when image dragged above base top
      if (isBaseSurface && !transferringRef.current && localPt.y > maxY) {
        transferringRef.current = true;
        if (animationFrameRef.current !== null) {
          cancelAnimationFrame(animationFrameRef.current);
          animationFrameRef.current = null;
        }
        updateImageTarget(id, 'headstone', 0, 0, 'mm-center');
        return;
      }

      // After a surface transfer has been initiated, stop all position updates.
      // Subsequent pointermove events on the old surface would overwrite the store
      // with stale coords, clearing coordinateSpace and placing the image off-screen.
      if (transferringRef.current) return;

      localPt.x = Math.max(minX, Math.min(maxX, localPt.x));
      localPt.y = Math.max(minY, Math.min(maxY, localPt.y));

      const centerX = (bbox.min.x + bbox.max.x) / 2;
      const centerY = (bbox.min.y + bbox.max.y) / 2;
      const unitsPerMeter = Math.abs(headstone.unitsPerMeter) || 1000;
      const centerSnapThreshold = isBaseSurface
        ? 0.018
        : Math.max((8 * unitsPerMeter) / 1000, (maxX - minX) * 0.018);
      const horizontalSnapThreshold = isBaseSurface
        ? 0.018
        : Math.max((8 * unitsPerMeter) / 1000, (maxY - minY) * 0.018);
      const isNearCenter = Math.abs(localPt.x - centerX) <= centerSnapThreshold;
      const isNearHorizontalCenter =
        Math.abs(localPt.y - centerY) <= horizontalSnapThreshold;

      localPt.x = isNearCenter ? centerX : localPt.x;
      localPt.y = isNearHorizontalCenter ? centerY : localPt.y;
      setShowCenterGuide(isNearCenter);
      setShowHorizontalCenterGuide(isNearHorizontalCenter);

      dragPositionRef.current = { xPos: localPt.x, yPos: localPt.y };

      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }

      animationFrameRef.current = requestAnimationFrame(() => {
        updateImagePosition(id, localPt.x, localPt.y);
        animationFrameRef.current = null;
      });
    },
    [
      camera,
      dragPlane,
      fallbackIntersection,
      gl,
      headstone,
      id,
      isBaseSurface,
      isLedgerSurface,
      mouse,
      raycaster,
      updateImagePosition,
      updateImageTarget,
    ],
  );

  const placeOnLedgerSurface = React.useCallback(
    (clientX: number, clientY: number) => {
      if (!isLedgerSurface) return;
      if (!headstone?.mesh?.current || !gl?.domElement) return;

      const canvas = gl.domElement;
      const rect = canvas.getBoundingClientRect();
      mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);

      const targetMesh = headstone.mesh.current as THREE.Mesh;
      const hits = raycaster.intersectObject(targetMesh, true);
      let hit =
        hits.find((h) => h.face?.normal?.y && h.face.normal.y > 0.4) ?? hits[0];

      if (!hit) {
        // Use actual monument-local top Y, not geometry bbox (which gives 0.5 for unit-cube mesh)
        const topY = targetMesh.position.y + targetMesh.scale.y / 2;
        ledgerPlane.set(new THREE.Vector3(0, 1, 0), -topY);
        if (raycaster.ray.intersectPlane(ledgerPlane, fallbackIntersection)) {
          hit = { point: fallbackIntersection.clone() } as THREE.Intersection;
        }
      }

      if (!hit) return;

      const localPt = targetMesh.worldToLocal(hit.point.clone());
      if (!targetMesh.geometry.boundingBox)
        targetMesh.geometry.computeBoundingBox();
      const bbox = targetMesh.geometry.boundingBox!;
      const centerX = (bbox.min.x + bbox.max.x) / 2;
      const centerZ = (bbox.min.z + bbox.max.z) / 2;

      const widthUnits =
        (ledgerWidthMm ?? (bbox.max.x - bbox.min.x) * 1000) / 1000;
      const depthUnits =
        (ledgerDepthMm ?? (bbox.max.z - bbox.min.z) * 1000) / 1000;

      const halfWidth = Math.max(widthUnits / 2 - 0.005, 0.001);
      const halfDepth = Math.max(depthUnits / 2 - 0.005, 0.001);

      const minX = centerX - halfWidth;
      const maxX = centerX + halfWidth;
      const minZ = centerZ - halfDepth;
      const maxZ = centerZ + halfDepth;

      // Transfer ledger → headstone when image dragged past the back edge (toward headstone)
      if (!transferringRef.current && localPt.z < minZ) {
        transferringRef.current = true;
        if (animationFrameRef.current !== null) {
          cancelAnimationFrame(animationFrameRef.current);
          animationFrameRef.current = null;
        }
        updateImageTarget(id, 'headstone', 0, 0, 'mm-center');
        return;
      }

      // Guard: stop position updates after a transfer is in flight
      if (transferringRef.current) return;

      const clampedX = Math.max(minX, Math.min(maxX, localPt.x));
      const clampedZ = Math.max(minZ, Math.min(maxZ, localPt.z));

      const relativeX = clampedX - centerX;
      const relativeZ = clampedZ - centerZ;

      dragPositionRef.current = { xPos: relativeX, yPos: relativeZ };

      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }

      animationFrameRef.current = requestAnimationFrame(() => {
        updateImagePosition(id, relativeX, relativeZ);
        animationFrameRef.current = null;
      });
    },
    [
      camera,
      fallbackIntersection,
      gl,
      headstone,
      id,
      isLedgerSurface,
      ledgerDepthMm,
      ledgerPlane,
      ledgerWidthMm,
      mouse,
      raycaster,
      updateImagePosition,
      updateImageTarget,
    ],
  );

  const placeFromClientXY = React.useCallback(
    (clientX: number, clientY: number) => {
      if (isLedgerSurface) {
        placeOnLedgerSurface(clientX, clientY);
      } else {
        placeOnVerticalSurface(clientX, clientY);
      }
    },
    [isLedgerSurface, placeOnLedgerSurface, placeOnVerticalSurface],
  );

  // Click handler
  const handlePointerDown = React.useCallback(
    (e: any) => {
      e.stopPropagation();
      e.nativeEvent?.stopImmediatePropagation?.();

      if (!headstone?.mesh?.current || !gl?.domElement) return;

      setSelectedImageId(id);
      setSelected(null);
      setActivePanel('image');

      // Dispatch canvas-open event so DesignerNav sets panelSource='canvas',
      // which prevents the panel-closure guard from immediately closing the panel.
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('openFullscreenPanel', {
            detail: { panel: 'select-images' },
          }),
        );
      }

      setDragging(true);
      const targetElement = e.target as HTMLElement | null;
      if (targetElement?.setPointerCapture && e.pointerId !== undefined) {
        targetElement.setPointerCapture(e.pointerId);
        pointerCaptureTargetRef.current = targetElement;
      }

      const clientX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
      const clientY = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
      placeFromClientXY(clientX, clientY);
      gl.domElement.style.cursor = 'grabbing';
    },
    [
      gl,
      headstone,
      id,
      placeFromClientXY,
      setActivePanel,
      setSelected,
      setSelectedImageId,
    ],
  );

  React.useEffect(() => {
    if (!dragging) return;

    const onMove = (event: PointerEvent) => {
      event.preventDefault();
      placeFromClientXY(event.clientX, event.clientY);
    };

    const onUp = (event: PointerEvent) => {
      event.preventDefault();

      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }

      // If a surface transfer was initiated, reset flag and discard stale position
      if (transferringRef.current) {
        transferringRef.current = false;
        dragPositionRef.current = null;
      }

      dragPositionRef.current = null;
      setDragging(false);
      setShowCenterGuide(false);
      setShowHorizontalCenterGuide(false);
      gl.domElement.style.cursor = 'auto';
      if (controls) {
        (controls as any).enabled = true;
      }

      if (pointerCaptureTargetRef.current && event.pointerId !== undefined) {
        pointerCaptureTargetRef.current.releasePointerCapture?.(
          event.pointerId,
        );
        pointerCaptureTargetRef.current = null;
      }
    };

    if (controls) {
      (controls as any).enabled = false;
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp, { once: true });

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (controls) {
        (controls as any).enabled = true;
      }
      gl.domElement.style.cursor = 'auto';
      pointerCaptureTargetRef.current = null;
    };
  }, [controls, dragging, placeFromClientXY]);

  if (!textureInfo) {
    return null;
  }

  const { texture, isPlaceholder } = textureInfo;
  const unitsPerMeter = headstone?.unitsPerMeter ?? 1000;
  const safeUnitsPerMeter =
    Math.abs(unitsPerMeter) > 1e-6 ? Math.abs(unitsPerMeter) : 1000;
  const mmToLocalUnits = safeUnitsPerMeter / 1000;
  const depthUnitsPerMeter = headstone?.depthUnitsPerMeter ?? safeUnitsPerMeter;
  const mmToLocalDepth = Math.abs(depthUnitsPerMeter) / 1000;
  const width = widthMm * mmToLocalUnits;
  const height = heightMm * mmToLocalUnits;
  const placeholderSize = 55 * mmToLocalUnits;
  const displayWidth = isPlaceholder
    ? Math.min(width, height, placeholderSize)
    : width;
  const displayHeight = isPlaceholder ? displayWidth : height;

  // Get headstone frontZ position (same as motifs/inscriptions)
  const frontZ = headstone?.frontZ ?? 0;
  const layerLift = layer * 0.2 * mmToLocalDepth;
  const elementRenderOrder = 100 + layer;
  const frontSurfaceLift = 0.05 * mmToLocalDepth;
  const stackOffset = (index ?? 0) * 0.02 * mmToLocalDepth;
  const groupZ = frontZ + frontSurfaceLift + layerLift + stackOffset;

  // Determine if this image needs a ceramic/enamel base
  // Granite Image (21), YAG Laser (135), and Free Image (137) are flat — no ceramic base
  const needsCeramicBase =
    !isPlaceholder && typeId !== 21 && typeId !== 135 && typeId !== 137;

  // Ceramic base parameters
  const ceramicDepthMm = 1; // Very thin ceramic layer - just 1mm depth
  const borderPercentage = 0.05; // 5% border around photo
  const ceramicDepthUnits = ceramicDepthMm * mmToLocalDepth;

  // Calculate correct scale for ceramic base to match image dimensions
  let ceramicScaleX = 1;
  let ceramicScaleY = 1;
  let ceramicScaleZ = 1;

  if (ceramicBaseData) {
    // Scale ceramic to be LARGER than the photo to create visible border
    // Ceramic = photo size + border
    ceramicScaleX =
      (displayWidth * (1 + borderPercentage)) / ceramicBaseData.svgWidth;
    ceramicScaleY =
      (displayHeight * (1 + borderPercentage)) / ceramicBaseData.svgHeight;

    // XY photo size must not change the physical thickness. SVG wrappers can
    // have different XY/Z scales, so use the API's depth conversion explicitly.
    const bounds = ceramicBaseData.geometry.boundingBox;
    const sourceDepth = bounds ? bounds.max.z - bounds.min.z : 0;
    ceramicScaleZ = sourceDepth > 0 ? ceramicDepthUnits / sourceDepth : 1;
  }

  const stone = headstone?.mesh?.current as THREE.Mesh | null;
  if (!headstone || !stone) {
    return null;
  }

  if (!stone.geometry.boundingBox) stone.geometry.computeBoundingBox();
  const bbox = stone.geometry.boundingBox!.clone();
  const centerX = (bbox.min.x + bbox.max.x) / 2;
  const centerY = (bbox.min.y + bbox.max.y) / 2;
  // For ledger: the mesh is a unit cube (geometry ±0.5) with position+scale applied.
  // Use stone.position/scale for real monument-local bounds.
  const ledgerCenterX = stone.position.x;
  const ledgerCenterZ = stone.position.z;
  const ledgerTopY = stone.position.y + stone.scale.y / 2;
  const safeX = xPos ?? 0;
  const safeY = yPos ?? 0;

  let groupPosition: [number, number, number];
  let groupRotation: [number, number, number];

  if (isLedgerSurface) {
    // xPos/yPos are fractional (from worldToLocal on unit-cube mesh); multiply by scale to get meters
    const displayX = ledgerCenterX + (xPos ?? 0) * stone.scale.x;
    const displayZ = ledgerCenterZ + (yPos ?? 0) * stone.scale.z;
    const ledgerLift = 0.001 + layerLift + (index ?? 0) * 0.00002;
    groupPosition = [displayX, ledgerTopY + ledgerLift, displayZ];
    groupRotation = [-Math.PI / 2, rotationZ || 0, 0];
  } else if (isBaseSurface) {
    // Base mesh is a unit cube at stone.position scaled in meters.
    // xPos/yPos are raw local unit-cube coords from worldToLocal (±0.5 range).
    const absX = stone.position.x + safeX * stone.scale.x;
    const absY = stone.position.y + safeY * stone.scale.y;
    const baseFrontZ = stone.position.z + stone.scale.z / 2;
    groupPosition = [
      absX,
      absY,
      baseFrontZ + frontSurfaceLift + layerLift + (index ?? 0) * 0.00002,
    ];
    groupRotation = [0, 0, rotationZ];
  } else if (coordinateSpace === 'mm-center') {
    // Loaded design: mm offsets from center, positive Y = above center
    const displayX = centerX + safeX * mmToLocalUnits;
    const displayY = centerY + safeY * mmToLocalUnits;
    groupPosition = [displayX, displayY, groupZ];
    groupRotation = [0, 0, rotationZ];
  } else {
    groupPosition = [safeX, safeY, groupZ];
    groupRotation = [0, 0, rotationZ];
  }

  const ceramicBackOffset = ceramicBaseData?.geometry.boundingBox
    ? -ceramicBaseData.geometry.boundingBox.min.z * ceramicScaleZ
    : 0;
  const photoZ =
    (needsCeramicBase ? ceramicDepthUnits : 0) + 0.05 * mmToLocalDepth;
  const selectionZ = photoZ + 0.05 * mmToLocalDepth;
  const guideBounds = isBaseSurface
    ? {
        minX: stone.position.x - stone.scale.x / 2,
        maxX: stone.position.x + stone.scale.x / 2,
        minY: stone.position.y - stone.scale.y / 2,
        maxY: stone.position.y + stone.scale.y / 2,
        centerX: stone.position.x,
        centerY: stone.position.y,
      }
    : {
        minX: bbox.min.x,
        maxX: bbox.max.x,
        minY: bbox.min.y,
        maxY: bbox.max.y,
        centerX,
        centerY,
      };

  return (
    <group
      ref={ref}
      name={`image-${id}`}
      position={groupPosition}
      rotation={groupRotation}
      userData={{
        previewImageId: id,
        previewImageUrl: textureInfo.sourceUrl,
        previewImagePlaceholder: isPlaceholder,
        studioAttachmentSurface: surface,
      }}
    >
      {!isLedgerSurface && centerGuideProgress > 0.01 && (
        <Line
          points={[
            new THREE.Vector3(
              guideBounds.centerX - groupPosition[0],
              guideBounds.centerY -
                groupPosition[1] -
                (guideBounds.maxY - guideBounds.minY) *
                  0.48 *
                  centerGuideProgress,
              selectionZ,
            ),
            new THREE.Vector3(
              guideBounds.centerX - groupPosition[0],
              guideBounds.centerY -
                groupPosition[1] +
                (guideBounds.maxY - guideBounds.minY) *
                  0.48 *
                  centerGuideProgress,
              selectionZ,
            ),
          ]}
          color="#ff5fe1"
          lineWidth={1}
          transparent
          opacity={centerGuideProgress * 0.6}
          depthTest={false}
          depthWrite={false}
        />
      )}
      {!isLedgerSurface && horizontalGuideProgress > 0.01 && (
        <Line
          points={[
            new THREE.Vector3(
              guideBounds.centerX -
                groupPosition[0] -
                (guideBounds.maxX - guideBounds.minX) *
                  0.48 *
                  horizontalGuideProgress,
              guideBounds.centerY - groupPosition[1],
              selectionZ,
            ),
            new THREE.Vector3(
              guideBounds.centerX -
                groupPosition[0] +
                (guideBounds.maxX - guideBounds.minX) *
                  0.48 *
                  horizontalGuideProgress,
              guideBounds.centerY - groupPosition[1],
              selectionZ,
            ),
          ]}
          color="#ff5fe1"
          lineWidth={1}
          transparent
          opacity={horizontalGuideProgress * 0.6}
          depthTest={false}
          depthWrite={false}
        />
      )}

      {/* White ceramic/enamel base - 3D extruded SVG shape with smooth edges */}
      {needsCeramicBase && ceramicBaseData && (
        <mesh
          geometry={ceramicBaseData.geometry}
          position={[0, 0, ceramicBackOffset]}
          scale={[ceramicScaleX, -ceramicScaleY, ceramicScaleZ]} // Negative Y to flip SVG coordinate system
          rotation={[0, 0, 0]}
          renderOrder={elementRenderOrder - 1}
        >
          <meshStandardMaterial
            color="#ffffff"
            roughness={0.2}
            metalness={0.05}
            flatShading={false}
            depthTest
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Photo texture — masked to SVG shape when available, else rectangular plane */}
      <mesh
        onPointerDown={handlePointerDown}
        onPointerOver={(e) => {
          e.stopPropagation();
          gl.domElement.style.cursor = 'grab';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          if (!dragging) gl.domElement.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
        }}
        position={[0, 0, photoZ]}
        geometry={
          !isPlaceholder && ceramicBaseData?.flatGeometry
            ? ceramicBaseData.flatGeometry
            : planeGeometry
        }
        scale={
          !isPlaceholder && ceramicBaseData?.flatGeometry
            ? [
                displayWidth / ceramicBaseData.svgWidth,
                -displayHeight / ceramicBaseData.svgHeight,
                1,
              ]
            : [displayWidth, displayHeight, 1]
        }
        renderOrder={elementRenderOrder}
        visible={true}
      >
        {!isPlaceholder && typeId === 21 && selectedImage?.laserEffect ? (
          <LaserEtchingMaterial
            map={texture}
            effect={selectedImage.laserEffect}
            intensity={selectedImage.laserIntensity ?? 1}
            aspect={widthMm / heightMm}
          />
        ) : (
          <meshBasicMaterial
            map={texture}
            transparent={true}
            side={THREE.FrontSide}
            opacity={1.0}
            depthTest
            depthWrite={false}
          />
        )}
      </mesh>

      {selected && (
        <SelectionBox
          objectId={id}
          position={new THREE.Vector3(0, 0, selectionZ)}
          bounds={{ width: displayWidth, height: displayHeight }}
          // The SelectionBox is a child of the already-rotated image group.
          // Applying rotationZ again here made its corners rotate twice as far
          // as the image itself.
          rotation={0}
          unitsPerMeter={headstone?.unitsPerMeter ?? 1}
          currentSizeMm={heightMm}
          minSizeMm={
            fixedSizeOptions[0]?.height ?? flexibleSizeBounds?.minHeight
          }
          maxSizeMm={
            fixedSizeOptions[fixedSizeOptions.length - 1]?.height ??
            flexibleSizeBounds?.maxHeight
          }
          objectType="motif"
          enableResizeHandles
          animateOnShow={true}
          animationDuration={520}
          onUpdate={(data) => {
            if (data.sizeMm !== undefined) {
              if (fixedSizeOptions.length > 0) {
                const nextIndex = fixedSizeOptions.reduce(
                  (closestIndex, option, optionIndex) =>
                    Math.abs(option.height - data.sizeMm!) <
                    Math.abs(
                      fixedSizeOptions[closestIndex].height - data.sizeMm!,
                    )
                      ? optionIndex
                      : closestIndex,
                  0,
                );
                const nextSize = fixedSizeOptions[nextIndex];
                const nextVariant = nextIndex + 1;
                const nextWidth = nextSize.height * imageAspectRatio;
                if (selectedImage?.sizeVariant !== nextVariant) {
                  updateImageSizeVariant(id, nextVariant);
                }
                if (
                  Math.abs(widthMm - nextWidth) > 0.001 ||
                  Math.abs(heightMm - nextSize.height) > 0.001
                ) {
                  updateImageSize(id, nextWidth, nextSize.height);
                }
              } else {
                const nextHeight = Math.max(
                  flexibleSizeBounds?.minHeight ?? 10,
                  Math.min(
                    data.sizeMm,
                    flexibleSizeBounds?.maxHeight ?? data.sizeMm,
                  ),
                );
                updateImageSize(id, nextHeight * imageAspectRatio, nextHeight);
              }
            }
            if (data.xPos !== undefined && data.yPos !== undefined) {
              if (isLedgerSurface) {
                const relativeX = data.xPos - centerX;
                const relativeZ = data.yPos - ledgerCenterZ;
                updateImagePosition(id, relativeX, relativeZ);
              } else {
                updateImagePosition(id, data.xPos, data.yPos);
              }
            }
            if (data.rotationDeg !== undefined) {
              updateImageRotation(id, (data.rotationDeg * Math.PI) / 180);
            }
          }}
        />
      )}
    </group>
  );
}
