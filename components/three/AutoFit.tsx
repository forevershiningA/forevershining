// components/three/AutoFit.tsx
'use client';

import * as React from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { usePathname } from 'next/navigation';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { useMobileNavStore } from '#/lib/mobile-nav-store';
import { getDesignerStepSlug } from '#/lib/designer-route-state';
import { HEADSTONE_DEFAULT_ZOOM } from '#/lib/headstone-constants';
import { fitMobilePreview } from './mobile-preview-framing';

// Shared only within one canvas. Scene keeps the first frame hidden until
// the size camera has measured the complete model.
export const InitialFitPending =
  React.createContext<React.RefObject<boolean> | null>(null);

type Props = {
  target: React.RefObject<THREE.Object3D>; // tablet/upright ONLY (no base/ground)
  anchor?: React.RefObject<THREE.Object3D>; // optional reference used to clamp camera target (pure headstone mesh)
  margin?: number; // >=1, extra room from exact fit
  plaqueZoom?: number;
  duration?: number; // seconds for the move animation
  pad?: number; // extra distance in front (scene units)
  readyTimeoutMs?: number; // minimum settling wait for asynchronous scene commits
  resizeDebounceMs?: number; // debounce for resize refit
  trigger?: unknown; // bump to force a refit (e.g. after texture/shape is ready)
};

export default function AutoFit({
  target,
  anchor,
  margin = 0.5,
  plaqueZoom = 1,
  duration = 0.25,
  pad = 0,
  readyTimeoutMs = 50,
  resizeDebounceMs = 1,
  trigger,
}: Props) {
  const { camera, size, controls, invalidate } = useThree() as {
    camera: THREE.PerspectiveCamera;
    size: { width: number; height: number };
    controls?: any; // OrbitControls if makeDefault
    invalidate: () => void;
  };

  // if you drive size from a store, keep these so refits happen on changes
  const heightMm = useHeadstoneStore((s: any) => s.heightMm);
  const widthMm = useHeadstoneStore((s: any) => s.widthMm);
  const baseWidthMm = useHeadstoneStore((s: any) => s.baseWidthMm);
  const baseHeightMm = useHeadstoneStore((s: any) => s.baseHeightMm);
  const baseThickness = useHeadstoneStore((s: any) => s.baseThickness);
  const uprightThickness = useHeadstoneStore((s: any) => s.uprightThickness);
  const slantThickness = useHeadstoneStore((s: any) => s.slantThickness);
  const headstoneStyle = useHeadstoneStore((s: any) => s.headstoneStyle);
  const showBase = useHeadstoneStore((s: any) => s.showBase);
  const editingObject = useHeadstoneStore((s: any) => s.editingObject);
  const overviewRequest = useHeadstoneStore((s) => s.overviewRequest);
  const productType = useHeadstoneStore((s: any) => s.catalog?.product.type);
  const pathname = usePathname();
  const designerStepSlug = getDesignerStepSlug(pathname);
  const isPlaque = productType === 'plaque' || productType === 'bronze_plaque';
  const isMobileDesignerStep = designerStepSlug !== null && size.width < 768;
  const isMobileUprightOrBaseSizeSelection =
    isMobileDesignerStep &&
    !isPlaque &&
    (editingObject === 'headstone' || editingObject === 'base');
  const isMobilePlaqueSizeSelection =
    isMobileDesignerStep && isPlaque && editingObject === 'headstone';
  const isSizeAdjustmentCompact = useMobileNavStore(
    (s) => s.isSizeAdjustmentCompact,
  );
  const isSizeAdjustmentActive = useMobileNavStore(
    (s) => s.isSizeAdjustmentActive,
  );
  const isBottomSheetCollapsed = useMobileNavStore(
    (s) => s.isBottomSheetCollapsed,
  );
  const isMobileNavOpen = useMobileNavStore((s) => s.isOpen);
  const isMobileSheetCompact =
    isSizeAdjustmentCompact || isBottomSheetCollapsed;

  const animId = React.useRef<number | null>(null);
  const didFirst = React.useRef(false);

  const easeInOutCubic = (x: number) =>
    x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

  const fitOnMount =
    designerStepSlug === 'select-size' && productType === 'headstone';
  const fitCamera = React.useCallback(() => {
    // A base can appear before the SVG. Keep the instant first fit for the tablet.
    if (fitOnMount && !didFirst.current && !anchor?.current) return false;
    const obj = target.current;
    if (!obj) return false;

    obj.updateWorldMatrix(true, true);

    const box = new THREE.Box3().setFromObject(obj);
    if (box.isEmpty()) return false;

    const sphere = new THREE.Sphere();
    box.getBoundingSphere(sphere);

    const boxSize = new THREE.Vector3();
    box.getSize(boxSize);

    let anchorCenterY: number | null = null;
    let anchorHeight: number | null = null;
    if (anchor?.current) {
      anchor.current.updateWorldMatrix(true, true);
      const anchorBox = new THREE.Box3().setFromObject(anchor.current);
      if (!anchorBox.isEmpty()) {
        const anchorCenter = anchorBox.getCenter(new THREE.Vector3());
        const anchorSize = anchorBox.getSize(new THREE.Vector3());
        anchorCenterY = anchorCenter.y;
        anchorHeight = anchorSize.y;
      }
    }

    const verticalOffset = 0;

    const toTgt = sphere.center.clone();
    toTgt.y -= verticalOffset;

    if (anchorCenterY !== null && anchorHeight !== null) {
      const maxTargetY = anchorCenterY + anchorHeight * 0.12;
      const downwardRatio = showBase ? 0.45 : 0.3;
      const minTargetY = anchorCenterY - anchorHeight * downwardRatio;
      toTgt.y = THREE.MathUtils.clamp(toTgt.y, minTargetY, maxTargetY);
    }

    // The size sheet uses the lower 44% of a phone screen. Pull the focal
    // point slightly down so the memorial is composed in the remaining area,
    // and leave extra room around it so the base stays above the sheet.
    if (isMobileDesignerStep) {
      toTgt.y -=
        sphere.radius *
        (isMobileUprightOrBaseSizeSelection
          ? isMobileSheetCompact
            ? 0.42
            : 0.74
          : isMobilePlaqueSizeSelection
            ? isMobileSheetCompact
              ? 0.2
              : 0.44
            : isMobileSheetCompact
              ? 0.26
              : 0.52);
    }

    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const aspect = Math.max(1e-6, size.width / Math.max(1, size.height));
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
    const dY = sphere.radius / Math.tan(vFov / 2);
    const dX = sphere.radius / Math.tan(hFov / 2);
    // A headstone is a tall, narrow object. In the size step it is already
    // framed independently of the base, so a tighter mobile margin uses the
    // otherwise empty side space without changing ledger or base framing.
    const sheetMargin = isMobileDesignerStep
      ? isMobileUprightOrBaseSizeSelection
        ? isMobileSheetCompact
          ? 0.88
          : 0.82
        : isMobilePlaqueSizeSelection
          ? // A plaque is wide and shallow. Its size must not be framed using
            // the tight upright-headstone margin, otherwise a width change can
            // consume the whole viewport and hide the grass behind it.
            isMobileSheetCompact
            ? 1.04
            : 1.08
          : isMobileSheetCompact
            ? 1.2
            : 1.85
      : 1;
    const productZoom =
      productType === 'headstone' ? HEADSTONE_DEFAULT_ZOOM : 1;
    const fittedDistance =
      (Math.max(dX, dY) * Math.max(1, margin) * sheetMargin) / productZoom +
      pad;
    // A narrow matching base reduces the bounding sphere substantially. Keep
    // vertical room for the complete assembly and the desktop header/footer
    // rather than zooming a tall tablet up behind those controls.
    const desktopHeadstoneDistance =
      productType === 'headstone' && !isMobileDesignerStep
        ? boxSize.y / 2 / Math.tan(vFov / 2) / 0.78 + boxSize.z / 2
        : 0;
    let dist = Math.max(fittedDistance, desktopHeadstoneDistance);
    if (plaqueZoom > 1) {
      // Leave space for the header, navigation and price controls.
      const verticalFit = boxSize.y / (2 * Math.tan(vFov / 2) * 0.74);
      const horizontalFit = boxSize.x / (2 * Math.tan(hFov / 2) * 0.88);
      const safeDistance = Math.max(verticalFit, horizontalFit) + boxSize.z / 2;
      dist = Math.min(dist, Math.max(dist / plaqueZoom, safeDistance));
    }

    // The first fit deliberately starts en face. Later fits — after changing
    // either Headstone or Base dimensions — must not discard the angle the
    // customer chose with OrbitControls. Reuse the current camera direction
    // around the previous orbit target, while recalculating its distance
    // against the new bounding box.
    const dir = new THREE.Vector3(0, 0, 1);
    if (didFirst.current && controls?.target) {
      const currentDirection = camera.position.clone().sub(controls.target);
      if (currentDirection.lengthSq() > 1e-8) {
        dir.copy(currentDirection).normalize();
      }
    }

    if (isMobileDesignerStep && isMobileNavOpen && window.innerWidth < 768) {
      const mobile = fitMobilePreview(
        sphere,
        dir,
        camera.fov,
        size.width,
        size.height,
        isBottomSheetCollapsed,
        isSizeAdjustmentCompact,
        designerStepSlug === 'select-size'
          ? 0.44
          : designerStepSlug === 'select-material'
            ? 0.48
            : designerStepSlug === 'inscriptions'
              ? 0.6
              : 0.75,
      );
      dist = mobile.distance;
      toTgt.copy(mobile.target);
    }
    const toPos = toTgt.clone().addScaledVector(dir, dist);
    const near = Math.max(0.01, dist * 0.01);
    const far = Math.max(dist * 10, camera.far);
    const applyPose = (
      position: THREE.Vector3,
      target: THREE.Vector3,
      nextNear: number,
      nextFar: number,
    ) => {
      camera.position.copy(position);
      camera.lookAt(target);
      camera.rotation.z = 0;
      camera.up.set(0, 1, 0);
      camera.near = nextNear;
      camera.far = nextFar;
      camera.updateProjectionMatrix();
      if (controls?.target) {
        controls.target.copy(target);
        controls.update?.();
      }
      invalidate();
    };

    const setControlDistanceLimits = () => {
      if (!controls?.target) return;
      controls.minDistance = dist * 0.6;
      controls.maxDistance = dist * 1.5;
    };

    // The expanded phone sheet needs a much wider camera distance. Update
    // limits before applying it, otherwise OrbitControls clamps the new pose
    // to the previous preview's zoom range during the transition.
    if (isMobileDesignerStep && isMobileNavOpen && window.innerWidth < 768) {
      setControlDistanceLimits();
    }

    if (animId.current !== null) {
      cancelAnimationFrame(animId.current);
      animId.current = null;
    }

    // The initial pose should be ready immediately. Subsequent size changes
    // retarget the in-flight animation, preventing a Width slider from making
    // the camera jump between independently fitted distances.
    if (!didFirst.current || duration <= 0) {
      setControlDistanceLimits();
      applyPose(toPos, toTgt, near, far);
    } else {
      const fromPos = camera.position.clone();
      const fromTarget = controls?.target.clone() ?? toTgt.clone();
      const fromNear = camera.near;
      const fromFar = camera.far;
      const animationTarget = new THREE.Vector3();
      const animationPosition = new THREE.Vector3();
      const startTime = performance.now();
      const durationMs = duration * 1000;

      const step = (now: number) => {
        const progress = Math.min(1, (now - startTime) / durationMs);
        const eased = easeInOutCubic(progress);
        animationPosition.lerpVectors(fromPos, toPos, eased);
        animationTarget.lerpVectors(fromTarget, toTgt, eased);
        // OrbitControls clamps the final pose to the old desktop distance
        // when the viewport switches to portrait unless limits change first.
        if (progress === 1) setControlDistanceLimits();
        applyPose(
          animationPosition,
          animationTarget,
          THREE.MathUtils.lerp(fromNear, near, eased),
          THREE.MathUtils.lerp(fromFar, far, eased),
        );

        if (progress < 1) {
          animId.current = requestAnimationFrame(step);
          return;
        }

        animId.current = null;
      };

      animId.current = requestAnimationFrame(step);
    }

    didFirst.current = true;
    return true;
  }, [
    target,
    fitOnMount,
    anchor,
    camera,
    size.width,
    size.height,
    margin,
    pad,
    duration,
    controls,
    showBase,
    invalidate,
    isMobileDesignerStep,
    isMobileNavOpen,
    isBottomSheetCollapsed,
    isSizeAdjustmentCompact,
    isMobileUprightOrBaseSizeSelection,
    isMobilePlaqueSizeSelection,
    isMobileSheetCompact,
    designerStepSlug,
    productType,
    plaqueZoom,
  ]);

  const pending = React.useContext(InitialFitPending);
  const startInitialFit = React.useRef<(() => void) | null>(null);
  useFrame(({ scene }) => {
    if (!startInitialFit.current || !anchor?.current) return;
    if (showBase && !scene.getObjectByName('base')) return;
    startInitialFit.current();
    startInitialFit.current = null;
  });

  /** Compute a deterministic pose given current camera view direction. */
  React.useLayoutEffect(() => {
    // Keep the camera stable while a dimension slider is being dragged. The
    // model supplies the live visual feedback; one final fit runs on release.
    const initial = fitOnMount && !didFirst.current;
    if (isSizeAdjustmentActive && !initial) return;

    // SVG and base meshes ease to their new dimensions in useFrame. Measuring
    // in this layout effect captures the previous/intermediate geometry and
    // leaves the camera fitted to the wrong size once the mesh settles.
    // Wait for stable world bounds, including newly mounted bases, then fit
    // once. Invalidate only during this bounded settling period.
    let fitFrame: number | null = null;
    const previousBox = new THREE.Box3();
    const currentBox = new THREE.Box3();
    let stableFrames = 0;
    let startedAt = 0;
    const maxWaitMs = Math.max(1500, readyTimeoutMs);

    const fitWhenSettled = (now: number) => {
      fitFrame = null;
      const object = target.current;
      if (object) {
        object.updateWorldMatrix(true, true);
        currentBox.setFromObject(object);
        if (!currentBox.isEmpty()) {
          const unchanged =
            !previousBox.isEmpty() &&
            previousBox.min.distanceToSquared(currentBox.min) < 1e-10 &&
            previousBox.max.distanceToSquared(currentBox.max) < 1e-10;
          stableFrames = unchanged ? stableFrames + 1 : 0;
          previousBox.copy(currentBox);
          if (
            (stableFrames >= 3 && now - startedAt >= readyTimeoutMs) ||
            now - startedAt >= maxWaitMs
          ) {
            if (fitCamera() && initial && pending) pending.current = false;
            return;
          }
        }
      }
      if (now - startedAt >= maxWaitMs) return;
      invalidate();
      fitFrame = requestAnimationFrame(fitWhenSettled);
    };
    const start = () => {
      startedAt = performance.now();
      fitFrame = requestAnimationFrame(fitWhenSettled);
    };
    // A slow SVG or base must not consume the settling timeout.
    if (initial) {
      if (pending) pending.current = true;
      startInitialFit.current = start;
    } else start();
    invalidate();

    return () => {
      startInitialFit.current = null;
      if (initial && pending) pending.current = false;
      if (fitFrame !== null) cancelAnimationFrame(fitFrame);
      if (animId.current !== null) {
        cancelAnimationFrame(animId.current);
        animId.current = null;
      }
    };
  }, [
    fitCamera,
    pending,
    fitOnMount,
    overviewRequest,
    trigger,
    heightMm,
    widthMm,
    baseWidthMm,
    baseHeightMm,
    baseThickness,
    uprightThickness,
    slantThickness,
    headstoneStyle,
    showBase,
    isSizeAdjustmentActive,
    target,
    invalidate,
    readyTimeoutMs,
  ]);

  return null;
}
