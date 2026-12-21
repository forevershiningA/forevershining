'use client';

import * as React from 'react';
import * as THREE from 'three';
import { useThree, useFrame } from '@react-three/fiber';
import { Line, Text } from '@react-three/drei';
import type { HeadstoneAPI } from './SvgHeadstone';
import { useHeadstoneStore } from '#/lib/headstone-store';
import type { ThreeContextValue } from '#/lib/three-types';
import SelectionBox from '../ObjectSelectionBox';
import { data } from '#/app/_internal/_data';

/* ------------------------------------------------------------------ */
/* Props                                                               */
/* ------------------------------------------------------------------ */

type Props = {
  id: string;
  headstone: HeadstoneAPI;
  text?: string;
  height: number; // SVG units
  color?: string;
  font?: string;
  lift?: number; // meters in world space
  editable?: boolean;
  selected?: boolean; // also controls per-item BoxHelper
  onSelect?: () => void; // drag start hook
  approxHeight?: number; // meters, used for an initial Y offset
  xPos?: number; // horizontal offset (local units of headstone)
  yPos?: number; // vertical offset   (local units of headstone)
  rotationDeg?: number; // rotation in degrees
  onSelectInscription?: () => void;
  /** tiny Z offset to disambiguate picking when items overlap in Z */
  zBump?: number;
  surface?: 'headstone' | 'base' | 'ledger';
  /** When 'mm-center', xPos/yPos are mm offsets from headstone center (Y-up). */
  coordinateSpace?: 'mm-center';
  textAlign?: 'left' | 'center' | 'right';
  layer?: number;
};

/* ------------------------------------------------------------------ */

type StainlessBridgeMask = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

type TroikaTextMesh = THREE.Mesh & {
  textRenderInfo?: {
    caretPositions?: Float32Array;
    glyphBounds?: Float32Array;
  } | null;
};

const MAX_STAINLESS_BRIDGE_MASKS = 160;

function normalizeThreeColor(color: string) {
  const trimmed = color.trim();
  if (/^0x[0-9a-f]{6}$/i.test(trimmed)) {
    return `#${trimmed.slice(2)}`;
  }
  return trimmed;
}

type BridgeMaskShader = THREE.WebGLProgramParametersWithUniforms & {
  uniforms: {
    uBridgeMaskCount?: { value: number };
    uBridgeMasks?: { value: THREE.Vector4[] };
  } & THREE.WebGLProgramParametersWithUniforms['uniforms'];
};

function createEmptyBridgeMaskUniforms() {
  return Array.from(
    { length: MAX_STAINLESS_BRIDGE_MASKS },
    () => new THREE.Vector4(),
  );
}

function updateBridgeMaskUniforms(
  uniforms: THREE.Vector4[],
  masks: StainlessBridgeMask[],
) {
  uniforms.forEach((uniform, index) => {
    const mask = masks[index];
    if (!mask) {
      uniform.set(0, 0, 0, 0);
      return;
    }

    uniform.set(
      mask.x - mask.width / 2,
      mask.y - mask.height / 2,
      mask.x + mask.width / 2,
      mask.y + mask.height / 2,
    );
  });
}

function applyBridgeMaskShader(
  material: THREE.Material,
  uniforms: THREE.Vector4[],
  maskCount: number,
) {
  material.onBeforeCompile = (shader: BridgeMaskShader) => {
    shader.uniforms.uBridgeMaskCount = { value: maskCount };
    shader.uniforms.uBridgeMasks = { value: uniforms };

    shader.vertexShader = shader.vertexShader.replace(
      'void main() {',
      'varying vec2 vInscriptionLocalPosition;\nvoid main() {',
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      'vInscriptionLocalPosition = position.xy;\n#include <begin_vertex>',
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      'void main() {',
      `uniform int uBridgeMaskCount;
uniform vec4 uBridgeMasks[${MAX_STAINLESS_BRIDGE_MASKS}];
varying vec2 vInscriptionLocalPosition;
void main() {`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
  for (int i = 0; i < ${MAX_STAINLESS_BRIDGE_MASKS}; i++) {
    if (i >= uBridgeMaskCount) {
      break;
    }
    vec4 bridgeMask = uBridgeMasks[i];
    if (
      vInscriptionLocalPosition.x >= bridgeMask.x &&
      vInscriptionLocalPosition.x <= bridgeMask.z &&
      vInscriptionLocalPosition.y >= bridgeMask.y &&
      vInscriptionLocalPosition.y <= bridgeMask.w
    ) {
      discard;
    }
  }`,
    );
  };
  material.customProgramCacheKey = () =>
    `stainless-inscription-bridges-${maskCount}`;
  material.needsUpdate = true;
}

const STENCIL_BRIDGE_CHARS = new Set([
  '0',
  '4',
  '6',
  '8',
  '9',
  'A',
  'B',
  'D',
  'O',
  'P',
  'Q',
  'R',
  'a',
  'b',
  'd',
  'e',
  'g',
  'o',
  'p',
  'q',
]);

function getStainlessBridgeRect(
  char: string,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
): Pick<StainlessBridgeMask, 'x' | 'y' | 'width' | 'height'> {
  const glyphWidth = Math.abs(maxX - minX);
  const glyphHeight = Math.abs(maxY - minY);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  if ('pPbdqDR'.includes(char)) {
    return {
      x: centerX + glyphWidth * 0.16,
      y: minY + glyphHeight * 0.68,
      width: glyphWidth * 0.52,
      height: Math.max(glyphHeight * 0.12, glyphWidth * 0.055),
    };
  }

  if (char === 'e') {
    return {
      x: centerX + glyphWidth * 0.18,
      y: centerY + glyphHeight * 0.12,
      width: glyphWidth * 0.38,
      height: Math.max(glyphHeight * 0.105, glyphWidth * 0.05),
    };
  }

  if ('ag'.includes(char)) {
    return {
      x: centerX + glyphWidth * 0.08,
      y: centerY + glyphHeight * 0.02,
      width: glyphWidth * 0.46,
      height: Math.max(glyphHeight * 0.12, glyphWidth * 0.055),
    };
  }

  if ('AB'.includes(char)) {
    return {
      x: centerX,
      y: centerY + glyphHeight * 0.08,
      width: glyphWidth * 0.48,
      height: Math.max(glyphHeight * 0.11, glyphWidth * 0.05),
    };
  }

  return {
    x: centerX,
    y: centerY,
    width: Math.max(glyphWidth * 0.11, glyphHeight * 0.04),
    height: glyphHeight * 0.48,
  };
}

function buildStainlessBridgeMasks(
  text: string,
  sprite: TroikaTextMesh,
): StainlessBridgeMask[] {
  const caretPositions = sprite.textRenderInfo?.caretPositions;
  if (!caretPositions) return [];

  const masks: StainlessBridgeMask[] = [];
  let glyphIndex = 0;
  Array.from(text).forEach((char, index) => {
    const hasGlyph = !/\s/.test(char);
    const currentGlyphIndex = glyphIndex;
    if (hasGlyph) {
      glyphIndex += 1;
    }
    if (!STENCIL_BRIDGE_CHARS.has(char)) return;

    const offset = index * 4;
    const startX = caretPositions[offset];
    const endX = caretPositions[offset + 1];
    const bottomY = caretPositions[offset + 2];
    const topY = caretPositions[offset + 3];
    if (![startX, endX, bottomY, topY].every(Number.isFinite)) return;

    const charWidth = Math.abs(endX - startX);
    const charHeight = Math.abs(topY - bottomY);
    if (charWidth <= 0 || charHeight <= 0) return;

    const glyphBounds = sprite.textRenderInfo?.glyphBounds;
    const glyphOffset = currentGlyphIndex * 4;
    const glyphMinX = glyphBounds?.[glyphOffset];
    const glyphMinY = glyphBounds?.[glyphOffset + 1];
    const glyphMaxX = glyphBounds?.[glyphOffset + 2];
    const glyphMaxY = glyphBounds?.[glyphOffset + 3];
    const hasGlyphBounds =
      [glyphMinX, glyphMinY, glyphMaxX, glyphMaxY].every(Number.isFinite) &&
      Math.abs((glyphMaxX ?? 0) - (glyphMinX ?? 0)) > 0 &&
      Math.abs((glyphMaxY ?? 0) - (glyphMinY ?? 0)) > 0;

    const minX = hasGlyphBounds ? glyphMinX! : Math.min(startX, endX);
    const maxX = hasGlyphBounds ? glyphMaxX! : Math.max(startX, endX);
    const minY = hasGlyphBounds ? glyphMinY! : bottomY;
    const maxY = hasGlyphBounds ? glyphMaxY! : topY;
    const bridge = getStainlessBridgeRect(char, minX, minY, maxX, maxY);
    masks.push({ id: `${index}-${char}`, ...bridge });
  });

  return masks;
}

const HeadstoneInscription = React.forwardRef<THREE.Object3D, Props>(
  (
    {
      id,
      headstone,
      text = '',
      height,
      color = '#fff8dc',
      font,
      lift = 0.002,
      xPos = 0,
      yPos = 0,
      rotationDeg = 0,
      editable = false,
      selected: selectedProp = false,
      onSelect,
      approxHeight,
      onSelectInscription,
      zBump = 0,
      surface = 'headstone',
      coordinateSpace,
      textAlign = 'center',
      layer = 0,
    },
    ref,
  ) => {
    const threeContext = useThree() as ThreeContextValue;
    const screenshotMode = useHeadstoneStore((s) => s.screenshotMode);
    const selected = selectedProp && !screenshotMode;
    const { camera, gl, controls, scene } = threeContext;
    // Keep the rendered typeface stable while Troika generates the glyph atlas
    // for the newly selected font. Otherwise Text suspends and vanishes for a
    // frame before the replacement font is ready.
    const [visibleFont, setVisibleFont] = React.useState(font);
    const requestedFontRef = React.useRef(font);

    React.useEffect(() => {
      requestedFontRef.current = font;
    }, [font]);

    const commitPreloadedFont = React.useCallback(
      (loadedFont: string | undefined) => {
        if (requestedFontRef.current === loadedFont) {
          setVisibleFont(loadedFont);
        }
      },
      [],
    );

    // Check if this is a Traditional Engraved product (sandblasted effect)
    const productId = useHeadstoneStore((s) => s.productId);
    const catalog = useHeadstoneStore((s) => s.catalog);
    const ledgerWidthMm = useHeadstoneStore((s) => s.ledgerWidthMm);
    const ledgerDepthMm = useHeadstoneStore((s) => s.ledgerDepthMm);
    const product = React.useMemo(() => {
      if (!productId) return null;
      return data.products.find((p) => p.id === productId);
    }, [productId]);
    const productName = product?.name ?? catalog?.product.name ?? '';
    const productNameLower = productName.toLowerCase();
    const isTraditionalEngraved = productName.includes('Traditional Engraved');
    const isPlaque =
      catalog?.product.type === 'plaque' || productNameLower.includes('plaque');
    const isBronzePlaque = isPlaque && productNameLower.includes('bronze');
    const isStainlessSteelHeadstone =
      catalog?.product.type === 'headstone' &&
      (productId === '1' ||
        productId === '23' ||
        catalog.product.formula === 'Steel');
    const isStainlessSteelUrn =
      catalog?.product.type === 'urn' &&
      (productId === '2350' || productNameLower.includes('stainless steel'));
    const isStencilFont = Boolean(
      font?.includes('/stencil/') || font?.includes('_stencil'),
    );
    const isLedgerSurface = surface === 'ledger';
    const isBaseSurface = surface === 'base';

    // root object users can reference
    const groupRef = React.useRef<THREE.Group | null>(null);
    React.useImperativeHandle(ref, () => groupRef.current!, []);

    const helperRef = React.useRef<THREE.BoxHelper | null>(null);
    const updateLineStore = useHeadstoneStore((s) => s.updateInscription);
    type SurfaceBounds = {
      centerX: number;
      centerY: number;
      centerZ: number;
      minX: number;
      maxX: number;
      minY: number;
      maxY: number;
      minZ: number;
      maxZ: number;
      topY: number;
    };
    const [surfaceBounds, setSurfaceBounds] =
      React.useState<SurfaceBounds | null>(null);

    // tools reused during pointer placement - memoized to prevent recreating
    const raycaster = React.useMemo(() => new THREE.Raycaster(), []);
    const mouse = React.useMemo(() => new THREE.Vector2(), []);
    const fallbackIntersection = React.useMemo(() => new THREE.Vector3(), []);

    const units = headstone.unitsPerMeter;
    const mmToLocalUnits = React.useMemo(() => {
      const safeUnitsPerMeter = Math.abs(units) > 1e-6 ? Math.abs(units) : 1000;
      return safeUnitsPerMeter / 1000;
    }, [units]);
    const fontSizeUnits = React.useMemo(() => {
      const converted = height * mmToLocalUnits;
      if (!Number.isFinite(converted) || converted <= 0) {
        return height;
      }
      return converted;
    }, [height, mmToLocalUnits]);
    // Keep text just above the surface to prevent z-fighting at oblique camera
    // angles. Urn lettering still needs to read as sitting on the enamel inlay,
    // so use only a tiny physical separation and rely on render ordering below.
    const liftLocal = (isStainlessSteelUrn ? 0.18 : 0.05) * mmToLocalUnits;

    // initial Y based on approx height
    const initialYLocal = React.useMemo(() => {
      if (!approxHeight) return 0;
      const hLocal = approxHeight * units;
      return -hLocal / 2;
    }, [approxHeight, units]);

    const [pos, setPos] = React.useState(
      () => new THREE.Vector3(0, 0, headstone.frontZ + liftLocal),
    );
    const [dragging, setDragging] = React.useState(false);
    const [showCenterGuide, setShowCenterGuide] = React.useState(false);
    const guideProgressRef = React.useRef(0);
    const [guideProgress, setGuideProgress] = React.useState(0);
    const [showHorizontalCenterGuide, setShowHorizontalCenterGuide] =
      React.useState(false);
    const horizontalGuideProgressRef = React.useRef(0);
    const [horizontalGuideProgress, setHorizontalGuideProgress] =
      React.useState(0);
    const [dragOffset, setDragOffset] = React.useState(new THREE.Vector3());
    const [textBounds, setTextBounds] = React.useState({ width: 0, height: 0 });
    const [stainlessBridgeMasks, setStainlessBridgeMasks] = React.useState<
      StainlessBridgeMask[]
    >([]);
    const bridgeMaskUniforms = React.useMemo(
      () => createEmptyBridgeMaskUniforms(),
      [],
    );
    const stainlessTextMaterial = React.useMemo(
      () => new THREE.MeshStandardMaterial({ transparent: true }),
      [],
    );
    const textMeshRef = React.useRef<THREE.Mesh | null>(null);
    // Prevents double-fire when transferring surface mid-drag (component unmounts asynchronously)
    const transferringRef = React.useRef(false);

    useFrame((state, delta) => {
      const target = dragging && showCenterGuide ? 1 : 0;
      const next = THREE.MathUtils.damp(
        guideProgressRef.current,
        target,
        16,
        delta,
      );
      if (Math.abs(next - guideProgressRef.current) > 0.001) {
        guideProgressRef.current = next;
        setGuideProgress(next);
        state.invalidate();
      }
    });

    useFrame((state, delta) => {
      const target = dragging && showHorizontalCenterGuide ? 1 : 0;
      const next = THREE.MathUtils.damp(
        horizontalGuideProgressRef.current,
        target,
        16,
        delta,
      );
      if (Math.abs(next - horizontalGuideProgressRef.current) > 0.001) {
        horizontalGuideProgressRef.current = next;
        setHorizontalGuideProgress(next);
        state.invalidate();
      }
    });

    /* ---------------- position on current mesh bbox once available ---------------- */
    React.useEffect(() => {
      let cancelled = false;
      let rafId: number;

      const trySetup = () => {
        if (cancelled) return;
        const stone = headstone.mesh.current as THREE.Mesh | null;
        if (!stone || !stone.geometry) {
          // Mesh not ready yet (e.g. base texture still loading via Suspense).
          rafId = requestAnimationFrame(trySetup);
          return;
        }

        // Base mesh starts as a unit cube (scale 1,1,1) before useFrame sets
        // the real dimensions. Wait until useFrame has initialised the mesh so
        // we read the correct position/scale for coordinate conversion.
        if (isBaseSurface && Math.abs(stone.scale.y - 1) < 0.01) {
          rafId = requestAnimationFrame(trySetup);
          return;
        }

        const g = stone.geometry as THREE.BufferGeometry;
        g.computeBoundingBox();
        const bb = g.boundingBox;
        if (!bb) return;
        const bounds: SurfaceBounds = {
          centerX: (bb.min.x + bb.max.x) / 2,
          centerY: (bb.min.y + bb.max.y) / 2,
          centerZ: (bb.min.z + bb.max.z) / 2,
          minX: bb.min.x,
          maxX: bb.max.x,
          minY: bb.min.y,
          maxY: bb.max.y,
          minZ: bb.min.z,
          maxZ: bb.max.z,
          topY: bb.max.y,
        };
        setSurfaceBounds(bounds);
        if (isLedgerSurface) {
          // For ledger: use stone.position/scale for real monument-local anchor.
          // The geometry bbox gives ±0.5 (unit cube) but the mesh has position+scale applied.
          setPos(
            new THREE.Vector3(
              stone.position.x,
              stone.position.y + stone.scale.y / 2 + liftLocal,
              stone.position.z,
            ),
          );
        } else if (isBaseSurface && coordinateSpace === 'mm-center') {
          // Base inscription: position computed at render time from mesh ref
          // (same pattern as MotifModel). No coordinate conversion needed —
          // just setting surfaceBounds above triggers visibility.
        } else if (coordinateSpace === 'mm-center') {
          // Headstone: geometry is in mm, convert mm center-offsets to absolute local coordinates.
          // Positive yPos = above center → higher Y in geometry space.
          const absX = bounds.centerX + (xPos ?? 0) * mmToLocalUnits;
          const absY = bounds.centerY + (yPos ?? 0) * mmToLocalUnits;
          updateLineStore(id, {
            xPos: absX,
            yPos: absY,
            coordinateSpace: undefined,
          });
          setPos(new THREE.Vector3(0, 0, headstone.frontZ + liftLocal));
        } else if (xPos === 0 && yPos === 0) {
          setPos(
            new THREE.Vector3(
              bounds.centerX,
              bounds.centerY,
              headstone.frontZ + liftLocal,
            ),
          );
        }
      };

      rafId = requestAnimationFrame(trySetup);
      return () => {
        cancelled = true;
        cancelAnimationFrame(rafId);
      };
    }, [
      headstone.mesh,
      headstone.frontZ,
      isLedgerSurface,
      isBaseSurface,
      liftLocal,
      xPos,
      yPos,
      coordinateSpace,
      mmToLocalUnits,
      id,
      updateLineStore,
    ]);

    React.useEffect(() => {
      return () => {
        stainlessTextMaterial.dispose();
      };
    }, [stainlessTextMaterial]);

    /* ------------------------------ helper: place by pointer ----------------------------- */
    const placeOnLedgerSurface = React.useCallback(
      (clientX: number, clientY: number) => {
        if (!isLedgerSurface) return;
        const stone = headstone.mesh.current as THREE.Mesh | null;
        const canvas: HTMLCanvasElement | undefined = gl?.domElement;
        if (!stone || !canvas || !surfaceBounds) return;

        const rect = canvas.getBoundingClientRect();
        mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObject(stone, true);
        let hit =
          hits.find((h) => h.face?.normal?.y && h.face.normal.y > 0.4) ??
          hits[0];

        if (!hit) {
          // Use the real monument-local top Y (stone.position.y + stone.scale.y/2)
          // instead of surfaceBounds.topY which is in geometry space (0.5 for unit cube).
          const actualTopY = stone.position.y + stone.scale.y / 2;
          const plane = new THREE.Plane(
            new THREE.Vector3(0, 1, 0),
            -actualTopY,
          );
          if (raycaster.ray.intersectPlane(plane, fallbackIntersection)) {
            hit = { point: fallbackIntersection.clone() } as THREE.Intersection;
          }
        }
        if (!hit) return;

        const local = stone.worldToLocal(hit.point.clone());

        const inset = 0.01;
        const depthInset = Math.min(
          (surfaceBounds.maxZ - surfaceBounds.minZ) * 0.05,
          0.01,
        );
        const minX = surfaceBounds.minX + inset;
        const maxX = surfaceBounds.maxX - inset;
        const minZ = surfaceBounds.minZ + depthInset;
        const maxZ = surfaceBounds.maxZ - depthInset;

        let nextX = local.x;
        let nextZ = local.z;

        if (dragOffset) {
          nextX -= dragOffset.x;
          nextZ -= dragOffset.z ?? 0;
        }

        // — Surface transfer — drag past back edge of ledger → move inscription to headstone
        if (!transferringRef.current && nextZ < minZ) {
          transferringRef.current = true;
          const state = useHeadstoneStore.getState();
          updateLineStore(id, {
            target: 'headstone',
            xPos: 0,
            yPos: -(state.heightMm * 0.3),
            coordinateSpace: 'mm-center',
          });
          return;
        }

        nextX = Math.max(minX, Math.min(maxX, nextX));
        nextZ = Math.max(minZ, Math.min(maxZ, nextZ));

        const ledgerX = nextX - surfaceBounds.centerX;
        const ledgerZ = nextZ - surfaceBounds.centerZ;

        const state = useHeadstoneStore.getState();
        updateLineStore(id, {
          xPos: ledgerX,
          yPos: ledgerZ,
          target: 'ledger',
          baseWidthMm: ledgerWidthMm ?? state.ledgerWidthMm ?? state.widthMm,
          baseHeightMm: ledgerDepthMm ?? state.ledgerDepthMm ?? state.heightMm,
        });
        // Do NOT call setPos here — surfaceBounds.topY is from the unit-cube geometry (0.5),
        // not the actual world top-Y. The useEffect at the top of the component already
        // maintains pos correctly using stone.position + stone.scale for the ledger.
      },
      [
        camera,
        gl,
        headstone.mesh,
        id,
        isLedgerSurface,
        ledgerDepthMm,
        ledgerWidthMm,
        mouse,
        raycaster,
        surfaceBounds,
        dragOffset,
        updateLineStore,
      ],
    );

    const placeOnVerticalSurface = React.useCallback(
      (clientX: number, clientY: number) => {
        if (isLedgerSurface) return;
        const stone = headstone.mesh.current as THREE.Mesh | null;
        const canvas: HTMLCanvasElement | undefined = gl?.domElement;
        if (!stone || !canvas || !surfaceBounds) return;

        const rect = canvas.getBoundingClientRect();
        mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObject(stone, true);

        // Get the hit point in mesh-local space.
        // When the pointer is off the mesh (e.g. hovering over the base while dragging
        // a headstone inscription downward), fall back to projecting onto the front-face
        // plane so we still get a y-coordinate for transfer detection.
        let local: THREE.Vector3 | null = null;
        if (hits.length) {
          const hit =
            hits.find((h) => h.face?.normal?.z && h.face.normal.z > 0.2) ??
            hits[0];
          if (hit) local = stone.worldToLocal(hit.point.clone());
        }
        if (!local) {
          // Build a plane at the mesh's front face in world space and project onto it.
          const frontNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(
            stone.quaternion,
          );
          const frontPoint = stone.localToWorld(
            new THREE.Vector3(0, 0, headstone.frontZ),
          );
          const frontPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(
            frontNormal,
            frontPoint,
          );
          if (!raycaster.ray.intersectPlane(frontPlane, fallbackIntersection))
            return;
          local = stone.worldToLocal(fallbackIntersection.clone());
        }

        local.z = headstone.frontZ + liftLocal;

        const next = local.add(dragOffset);

        const inset = 0.01;
        const spanY = surfaceBounds.maxY - surfaceBounds.minY;
        const minX = surfaceBounds.minX + inset;
        const maxX = surfaceBounds.maxX - inset;
        const minY = surfaceBounds.minY + inset + 0.04 * spanY;
        const maxY = surfaceBounds.maxY - inset;

        const state = useHeadstoneStore.getState();

        // — Surface transfer — drag below headstone bottom → move inscription to base or ledger
        if (
          !isBaseSurface &&
          !isLedgerSurface &&
          !transferringRef.current &&
          next.y < surfaceBounds.minY
        ) {
          const isFullMonument =
            state.catalog?.product.type === 'full-monument';
          if (isFullMonument && state.showLedger) {
            transferringRef.current = true;
            updateLineStore(id, {
              target: 'ledger',
              xPos: 0,
              yPos: 0,
              coordinateSpace: undefined,
            });
            return;
          }
          if (!isFullMonument && state.showBase) {
            transferringRef.current = true;
            updateLineStore(id, {
              target: 'base',
              xPos: 0,
              yPos: 0,
              coordinateSpace: 'mm-center',
            });
            return;
          }
        }

        // — Surface transfer — drag above base top → move inscription to headstone
        if (
          isBaseSurface &&
          !transferringRef.current &&
          next.y > surfaceBounds.maxY
        ) {
          transferringRef.current = true;
          updateLineStore(id, {
            target: 'headstone',
            xPos: 0,
            yPos: -(state.heightMm * 0.3), // lower portion of headstone
            coordinateSpace: 'mm-center',
          });
          return;
        }

        // After a surface transfer has been initiated, stop updating position.
        // Subsequent pointermove events would pass headstone-local coords that
        // are misinterpreted as mm-center offsets on the new surface, placing
        // the inscription underground or off-screen.
        if (transferringRef.current) return;

        const clampedX = Math.max(minX, Math.min(maxX, next.x));
        const clampedY = Math.max(minY, Math.min(maxY, next.y));
        // Snap a nearby inscription to the vertical centre axis.
        const centerSnapThreshold = isBaseSurface
          ? 0.018
          : Math.max(8 * mmToLocalUnits, (maxX - minX) * 0.018);
        const isNearCenter =
          Math.abs(clampedX - surfaceBounds.centerX) <= centerSnapThreshold;
        const alignedX = isNearCenter ? surfaceBounds.centerX : clampedX;
        const horizontalSnapThreshold = isBaseSurface
          ? 0.018
          : Math.max(8 * mmToLocalUnits, (maxY - minY) * 0.018);
        const isNearHorizontalCenter =
          Math.abs(clampedY - surfaceBounds.centerY) <= horizontalSnapThreshold;
        const alignedY = isNearHorizontalCenter
          ? surfaceBounds.centerY
          : clampedY;
        setShowCenterGuide(isNearCenter);
        setShowHorizontalCenterGuide(isNearHorizontalCenter);

        const targetSurface = isBaseSurface ? 'base' : 'headstone';
        const baseWidth =
          targetSurface === 'base'
            ? (state.baseWidthMm ?? state.widthMm)
            : state.widthMm;
        const baseHeight =
          targetSurface === 'base'
            ? (state.baseHeightMm ?? state.heightMm)
            : state.heightMm;

        if (isBaseSurface) {
          // Base mesh is a unit cube: clamped coords are ±0.5.
          // Convert to assembly-meters for correct rendering.
          const absX = stone.position.x + alignedX * stone.scale.x;
          const absY = stone.position.y + alignedY * stone.scale.y;
          const posZ = stone.position.z + stone.scale.z / 2 + liftLocal;
          updateLineStore(id, {
            xPos: absX,
            yPos: absY,
            coordinateSpace: undefined,
            baseWidthMm: baseWidth,
            baseHeightMm: baseHeight,
          });
          setPos(new THREE.Vector3(0, 0, posZ));
        } else {
          updateLineStore(id, {
            xPos: alignedX,
            yPos: alignedY,
            baseWidthMm: baseWidth,
            baseHeightMm: baseHeight,
          });
          setPos(new THREE.Vector3(0, 0, headstone.frontZ + liftLocal));
        }
      },
      [
        camera,
        dragOffset,
        fallbackIntersection,
        gl,
        headstone.frontZ,
        headstone.mesh,
        id,
        isBaseSurface,
        isLedgerSurface,
        mmToLocalUnits,
        liftLocal,
        mouse,
        raycaster,
        surfaceBounds,
        updateLineStore,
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

    /* ---------------------------- drag wiring (pointermove/up) --------------------------- */
    React.useEffect(() => {
      if (!dragging) return;
      const canvas: HTMLElement | undefined = gl?.domElement;
      if (!canvas) return;

      let rafId: number | null = null;
      let pendingUpdate: { x: number; y: number } | null = null;

      const onMove = (e: PointerEvent) => {
        e.preventDefault();
        // Store the latest pointer position
        pendingUpdate = { x: e.clientX, y: e.clientY };

        // Only schedule one RAF at a time for smooth updates
        if (rafId === null) {
          rafId = requestAnimationFrame(() => {
            if (pendingUpdate) {
              placeFromClientXY(pendingUpdate.x, pendingUpdate.y);
              pendingUpdate = null;
            }
            rafId = null;
          });
        }
      };

      const onUp = (e: PointerEvent) => {
        e.preventDefault();

        // Cancel any pending RAF
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }

        setDragging(false);
        setShowCenterGuide(false);
        setShowHorizontalCenterGuide(false);
        if (controls) controls.enabled = true;
        gl.domElement.style.cursor = 'auto';
        const target = e.target as Element;
        if (target && 'releasePointerCapture' in target) {
          (target as HTMLElement).releasePointerCapture?.(e.pointerId);
        }
      };

      if (controls) controls.enabled = false;
      canvas.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp);
      gl.domElement.style.cursor = 'grabbing';

      return () => {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
        }
        canvas.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        if (controls) controls.enabled = true;
        gl.domElement.style.cursor = 'auto';
      };
    }, [dragging, gl, controls, placeFromClientXY]);

    /* ---------------------- PER-ITEM HIGHLIGHT (BoxHelper) - DISABLED ---------------------- */
    // Removed white outline box helper - using custom selection box instead
    /*
    React.useEffect(() => {
      const obj = groupRef.current;
      if (!obj || !selected) return;

      const helper = new THREE.BoxHelper(obj, 0xffff00);
      // keep helper out of picking by disabling raycast
      helper.raycast = () => null;
      helper.layers.set(obj.layers.mask);
      scene.add(helper);
      helperRef.current = helper;

      return () => {
        scene.remove(helper);
        helper.geometry.dispose();
        (helper.material as THREE.Material).dispose?.();
        helperRef.current = null;
      };
    }, [selected, scene]);

    // Only update helper when selection state changes or text updates
    const textRef = React.useRef<string>(text);
    const needsHelperUpdate = textRef.current !== text || selected;
    textRef.current = text;

    useFrame(() => {
      if (selected && helperRef.current && groupRef.current && needsHelperUpdate) {
        helperRef.current.update();
        helperRef.current.scale.setScalar(1.01);
      }
    });
    */

    /* --------------------------------------- UI ---------------------------------------- */

    // Calculate text bounds for the selection box
    const handleTextSync = React.useCallback(
      (sprite: TroikaTextMesh) => {
        // The sprite/mesh is available after text is rendered
        if (sprite && sprite.geometry) {
          sprite.geometry.computeBoundingBox();
          const bbox = sprite.geometry.boundingBox;
          if (bbox) {
            const width = bbox.max.x - bbox.min.x;
            const height = bbox.max.y - bbox.min.y;
            setTextBounds({ width, height });
            textMeshRef.current = sprite;
          }
        }
        setStainlessBridgeMasks(
          isStainlessSteelHeadstone && !isStencilFont
            ? buildStainlessBridgeMasks(text, sprite)
            : [],
        );
        // Also refresh helper bounds if present
        helperRef.current?.update();
      },
      [isStainlessSteelHeadstone, isStencilFont, text],
    );

    const rotationRad = (rotationDeg * Math.PI) / 180;
    // For ledger: xPos/yPos are fractional (from worldToLocal on unit-cube mesh).
    // Multiply by stone.scale to convert to monument-local meters.
    const ledgerMesh = isLedgerSurface
      ? (headstone.mesh.current as THREE.Mesh | null)
      : null;
    const ledgerScaleX = ledgerMesh ? ledgerMesh.scale.x : 1;
    const ledgerScaleZ = ledgerMesh ? ledgerMesh.scale.z : 1;
    const baseMesh = isBaseSurface
      ? (headstone.mesh.current as THREE.Mesh | null)
      : null;

    const layerLift = layer * 0.0002;
    const elementRenderOrder = 100 + layer;

    const groupPosition: [number, number, number] = isLedgerSurface
      ? [
          pos.x + (xPos ?? 0) * ledgerScaleX,
          pos.y + zBump + layerLift,
          pos.z + (yPos ?? 0) * ledgerScaleZ,
        ]
      : coordinateSpace === 'mm-center' && surfaceBounds
        ? [
            surfaceBounds.centerX + (xPos ?? 0) * mmToLocalUnits,
            surfaceBounds.centerY + (yPos ?? 0) * mmToLocalUnits,
            headstone.frontZ + liftLocal + zBump + layerLift,
          ]
        : [pos.x + (xPos ?? 0), pos.y + (yPos ?? 0), pos.z + zBump + layerLift];
    const groupRotation: [number, number, number] = isLedgerSurface
      ? [-Math.PI / 2, 0, rotationRad]
      : [0, 0, rotationRad];
    const renderedTextColor = isBronzePlaque
      ? '#c7a06a'
      : normalizeThreeColor(color);
    const textMaterialProps = isBronzePlaque
      ? {
          metalness: 0.9,
          roughness: 0.22,
          envMapIntensity: 2.4,
          depthTest: false,
          depthWrite: false,
        }
      : renderedTextColor.toLowerCase().includes('gold') ||
          renderedTextColor.toLowerCase() === '#d4af37' ||
          renderedTextColor.toLowerCase() === '#ffd700'
        ? {
            metalness: 1.0,
            roughness: 0.3,
            envMapIntensity: 2.0,
            depthTest: false,
            depthWrite: false,
          }
        : isStainlessSteelUrn
          ? {
              metalness: 0.2,
              roughness: 0.4,
              envMapIntensity: 1.5,
              depthTest: false,
              depthWrite: false,
              polygonOffset: true,
              polygonOffsetFactor: -4,
              polygonOffsetUnits: -4,
              side: THREE.DoubleSide,
            }
          : {
              metalness: 0.2,
              roughness: 0.4,
              envMapIntensity: 1.5,
              depthTest: false,
              depthWrite: false,
            };

    React.useEffect(() => {
      stainlessTextMaterial.color.set(renderedTextColor);
      stainlessTextMaterial.metalness = textMaterialProps.metalness;
      stainlessTextMaterial.roughness = textMaterialProps.roughness;
      stainlessTextMaterial.envMapIntensity = textMaterialProps.envMapIntensity;
      stainlessTextMaterial.depthTest = false;
      stainlessTextMaterial.depthWrite = false;
      stainlessTextMaterial.needsUpdate = true;
    }, [
      renderedTextColor,
      stainlessTextMaterial,
      textMaterialProps.envMapIntensity,
      textMaterialProps.metalness,
      textMaterialProps.roughness,
    ]);

    React.useEffect(() => {
      const activeMasks =
        isStainlessSteelHeadstone && !isStencilFont
          ? stainlessBridgeMasks.slice(0, MAX_STAINLESS_BRIDGE_MASKS)
          : [];
      updateBridgeMaskUniforms(bridgeMaskUniforms, activeMasks);
      applyBridgeMaskShader(
        stainlessTextMaterial,
        bridgeMaskUniforms,
        activeMasks.length,
      );
    }, [
      bridgeMaskUniforms,
      isStainlessSteelHeadstone,
      isStencilFont,
      stainlessBridgeMasks,
      stainlessTextMaterial,
    ]);

    // Base inscriptions with mm-center: imperatively position each frame so we
    // always use the *current* mesh position/scale (set by HeadstoneBaseAuto's
    // useFrame). We read headstone.mesh.current directly instead of the closure-
    // captured `baseMesh`, because on first render refs are not yet committed and
    // the stale null would prevent the inscription from ever appearing.
    useFrame(() => {
      if (
        !isBaseSurface ||
        coordinateSpace !== 'mm-center' ||
        !groupRef.current
      )
        return;
      const bm = headstone.mesh.current as THREE.Mesh | null;
      if (!bm) return;
      groupRef.current.position.set(
        bm.position.x + (xPos ?? 0) * mmToLocalUnits,
        bm.position.y + (yPos ?? 0) * mmToLocalUnits,
        bm.position.z + bm.scale.z / 2 + liftLocal + zBump + layerLift,
      );
      groupRef.current.visible = true;
    });

    return (
      <group
        ref={groupRef}
        position={groupPosition}
        rotation={groupRotation}
        userData={{ studioAttachmentSurface: surface }}
        visible={
          coordinateSpace !== 'mm-center' ||
          !!surfaceBounds ||
          (isBaseSurface && !!baseMesh)
        }
      >
        {!isLedgerSurface && surfaceBounds && guideProgress > 0.01 ? (
          <Line
            points={[
              new THREE.Vector3(
                surfaceBounds.centerX - groupPosition[0],
                surfaceBounds.centerY -
                  groupPosition[1] -
                  (surfaceBounds.maxY - surfaceBounds.minY) *
                    0.48 *
                    guideProgress,
                0.02,
              ),
              new THREE.Vector3(
                surfaceBounds.centerX - groupPosition[0],
                surfaceBounds.centerY -
                  groupPosition[1] +
                  (surfaceBounds.maxY - surfaceBounds.minY) *
                    0.48 *
                    guideProgress,
                0.02,
              ),
            ]}
            color="#ff5fe1"
            lineWidth={1}
            transparent
            opacity={guideProgress * 0.6}
            depthTest={false}
            depthWrite={false}
          />
        ) : null}
        {!isLedgerSurface && surfaceBounds && horizontalGuideProgress > 0.01 ? (
          <Line
            points={[
              new THREE.Vector3(
                surfaceBounds.centerX -
                  groupPosition[0] -
                  (surfaceBounds.maxX - surfaceBounds.minX) *
                    0.48 *
                    horizontalGuideProgress,
                surfaceBounds.centerY - groupPosition[1],
                0.02,
              ),
              new THREE.Vector3(
                surfaceBounds.centerX -
                  groupPosition[0] +
                  (surfaceBounds.maxX - surfaceBounds.minX) *
                    0.48 *
                    horizontalGuideProgress,
                surfaceBounds.centerY - groupPosition[1],
                0.02,
              ),
            ]}
            color="#ff5fe1"
            lineWidth={1}
            transparent
            opacity={horizontalGuideProgress * 0.6}
            depthTest={false}
            depthWrite={false}
          />
        ) : null}
        <Text
          userData={{ inscriptionId: id, requestedFont: font }}
          font={visibleFont}
          color={renderedTextColor}
          anchorX="center"
          anchorY="middle"
          textAlign={textAlign}
          fontSize={fontSizeUnits}
          outlineWidth={
            isBronzePlaque
              ? 0
              : isTraditionalEngraved ||
                  isPlaque ||
                  isStainlessSteelHeadstone ||
                  isStainlessSteelUrn
                ? 0
                : 0.002 * units
          }
          outlineColor={
            isBronzePlaque
              ? '#26180d'
              : isTraditionalEngraved ||
                  isPlaque ||
                  isStainlessSteelHeadstone ||
                  isStainlessSteelUrn
                ? renderedTextColor
                : 'black'
          }
          fillOpacity={isTraditionalEngraved ? 1 : 1}
          {...textMaterialProps}
          material={
            isStainlessSteelHeadstone ? stainlessTextMaterial : undefined
          }
          onSync={handleTextSync}
          renderOrder={
            isStainlessSteelHeadstone || isStainlessSteelUrn
              ? Math.max(80, elementRenderOrder)
              : elementRenderOrder
          }
          // Use onClick for selection; onPointerDown stays for drag init only
          onClick={(e) => {
            e.stopPropagation();
            onSelectInscription?.();
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (!editable) return;

            const stone = headstone.mesh.current as THREE.Mesh | null;
            if (stone) {
              // world → headstone local at click
              const localPoint = stone.worldToLocal(e.point.clone());

              if (isLedgerSurface) {
                const anchorY = surfaceBounds?.topY ?? 0;
                const centerX = surfaceBounds?.centerX ?? 0;
                const centerZ = surfaceBounds?.centerZ ?? 0;
                const currentLocal = new THREE.Vector3(
                  centerX + (xPos ?? 0),
                  anchorY,
                  centerZ + (yPos ?? 0),
                );
                const diff = currentLocal.sub(localPoint);
                setDragOffset(new THREE.Vector3(diff.x, 0, diff.z));
              } else {
                // ✅ FIX: compute grab offset from the *rendered* local position = pos + xPos/yPos
                const currentLocal = new THREE.Vector3(
                  pos.x + xPos,
                  pos.y + yPos,
                  headstone.frontZ + liftLocal,
                );
                setDragOffset(currentLocal.sub(localPoint));
              }
            }

            // capture & start drag
            const target = e.target as Element;
            if (target && 'setPointerCapture' in target) {
              (target as HTMLElement).setPointerCapture?.(e.pointerId);
            }
            onSelect?.();
            setDragging(true);
          }}
          onPointerOver={() => {
            if (editable && gl?.domElement) {
              gl.domElement.style.cursor = 'grab';
            }
          }}
          onPointerOut={() => {
            if (editable && !dragging && gl?.domElement) {
              gl.domElement.style.cursor = 'auto';
            }
          }}
        >
          {text}
        </Text>

        {font !== visibleFont && (
          <React.Suspense fallback={null}>
            <Text
              font={font}
              visible={false}
              onSync={() => commitPreloadedFont(font)}
            >
              {text}
            </Text>
          </React.Suspense>
        )}

        {/* Selection box with resize and rotation handles */}
        {selected && textBounds.width > 0 && (
          <SelectionBox
            objectId={id}
            position={new THREE.Vector3(0, 0, 0.01 * mmToLocalUnits)}
            initialPosition={{ x: xPos ?? 0, y: yPos ?? 0 }}
            bounds={{ width: textBounds.width, height: textBounds.height }}
            rotation={0} // Rotation is already applied to parent group
            unitsPerMeter={units}
            currentSizeMm={height} // height is already in mm!
            objectType="inscription"
            animateOnShow
            animationDuration={520}
            onUpdate={(data) => {
              if (data.sizeMm !== undefined) {
                updateLineStore(id, { sizeMm: data.sizeMm });
              }
              if (data.xPos !== undefined || data.yPos !== undefined) {
                updateLineStore(id, { xPos: data.xPos, yPos: data.yPos });
              }
              if (data.rotationDeg !== undefined) {
                // Add the rotation delta to current rotation
                const newRotation = rotationDeg + data.rotationDeg;
                updateLineStore(id, { rotationDeg: newRotation });
              }
            }}
          />
        )}
      </group>
    );
  },
);

HeadstoneInscription.displayName = 'HeadstoneInscription';
export default HeadstoneInscription;
