// components/three/FullMonumentFit.tsx
// Replaces AutoFit for 'full-monument' product type.
// Positions the camera to show the complete grave plot from an elevated front angle.
'use client';

import * as React from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { useMobileNavStore } from '#/lib/mobile-nav-store';
import { usePathname } from 'next/navigation';
import { fitMobilePreview } from './mobile-preview-framing';
import { FULL_MONUMENT_GROUP_NAME, UPRIGHT_ASSEMBLY_NAME } from './constants';

type FullMonumentFitProps = { trigger?: number };

const HEADSTONE_OBJECT_NAME = 'headstone';
const CAMERA_ANIMATION_MS = 630;
const BOX_EPSILON = 1e-4;
const HEADSTONE_FRONT_ELEVATION = 0.06;

/** Compute bounding box from structural Mesh children only, skipping motifs/helpers. */
const computeMeshBox = (root: THREE.Object3D): THREE.Box3 => {
  const box = new THREE.Box3();
  const _childBox = new THREE.Box3();
  root.updateWorldMatrix(true, true);
  root.traverse((child) => {
    if (!child.visible) return;
    if (!(child instanceof THREE.Mesh)) return;
    if (!child.geometry) return;
    // Skip motifs — placed on surfaces, shouldn't affect camera framing
    if (child.name.startsWith('motif-')) return;
    if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
    if (!child.geometry.boundingBox) return;
    _childBox.copy(child.geometry.boundingBox);
    _childBox.applyMatrix4(child.matrixWorld);
    // Sanity: skip meshes with extreme world positions (>10m from origin)
    const cx = (_childBox.min.x + _childBox.max.x) / 2;
    const cy = (_childBox.min.y + _childBox.max.y) / 2;
    const cz = (_childBox.min.z + _childBox.max.z) / 2;
    if (Math.abs(cx) > 10 || Math.abs(cy) > 10 || Math.abs(cz) > 10) return;
    box.union(_childBox);
  });
  return box;
};

type CameraPose = {
  position: THREE.Vector3;
  target: THREE.Vector3;
  near: number;
  far: number;
};

export default function FullMonumentFit({ trigger }: FullMonumentFitProps) {
  const { camera, controls, size, invalidate, scene, setFrameloop } =
    useThree() as {
      camera: THREE.PerspectiveCamera;
      controls?: any;
      size: { width: number; height: number };
      invalidate: () => void;
      scene: THREE.Scene;
      setFrameloop: (mode: 'always' | 'demand' | 'never') => void;
    };

  const ledgerWidthMm = useHeadstoneStore((s) => s.ledgerWidthMm);
  const ledgerHeightMm = useHeadstoneStore((s) => s.ledgerHeightMm);
  const ledgerDepthMm = useHeadstoneStore((s) => s.ledgerDepthMm);
  const baseWidthMm = useHeadstoneStore((s) => s.baseWidthMm);
  const kerbWidthMm = useHeadstoneStore((s) => s.kerbWidthMm);
  const kerbHeightMm = useHeadstoneStore((s) => s.kerbHeightMm);
  const kerbDepthMm = useHeadstoneStore((s) => s.kerbDepthMm);
  const widthMm = useHeadstoneStore((s) => s.widthMm);
  const heightMm = useHeadstoneStore((s) => s.heightMm);
  const baseHeightMm = useHeadstoneStore((s) => s.baseHeightMm);
  const baseThickness = useHeadstoneStore((s) => s.baseThickness);
  const uprightThickness = useHeadstoneStore((s) => s.uprightThickness);
  const productId = useHeadstoneStore((s) => s.productId);
  const assembly = useHeadstoneStore((s) => s.catalog?.product.assembly);
  const shapeUrl = useHeadstoneStore((s) => s.shapeUrl);
  const showBase = useHeadstoneStore((s) => s.showBase);
  const showLedger = useHeadstoneStore((s) => s.showLedger);
  const showKerbset = useHeadstoneStore((s) => s.showKerbset);
  const selected = useHeadstoneStore((s) => s.selected);
  const overviewRequest = useHeadstoneStore((s) => s.overviewRequest);
  const editingObject = useHeadstoneStore((s) => s.editingObject);
  const activePanel = useHeadstoneStore((s) => s.activePanel);
  const selectedInscriptionId = useHeadstoneStore(
    (s) => s.selectedInscriptionId,
  );
  const selectedAdditionId = useHeadstoneStore((s) => s.selectedAdditionId);
  const selectedMotifId = useHeadstoneStore((s) => s.selectedMotifId);
  const selectedImageId = useHeadstoneStore((s) => s.selectedImageId);
  const isMobileNavOpen = useMobileNavStore((s) => s.isOpen);
  const isSizeAdjustmentCompact = useMobileNavStore(
    (s) => s.isSizeAdjustmentCompact,
  );
  const isSizeAdjustmentActive = useMobileNavStore(
    (s) => s.isSizeAdjustmentActive,
  );
  const isBottomSheetCollapsed = useMobileNavStore(
    (s) => s.isBottomSheetCollapsed,
  );
  const pathname = usePathname();
  const isMobileMaterialStep = pathname?.endsWith('/select-material') ?? false;
  const isSizeStep = pathname?.endsWith('/select-size') ?? false;
  const isMobileInscriptionStep = pathname?.endsWith('/inscriptions') ?? false;
  const isMobileSheetCompact =
    isSizeAdjustmentCompact || isBottomSheetCollapsed;
  const selectedInscriptionSurface = useHeadstoneStore((s) =>
    selectedInscriptionId
      ? (s.inscriptions.find((line) => line.id === selectedInscriptionId)
          ?.target ?? 'headstone')
      : null,
  );
  const selectedAdditionSurface = useHeadstoneStore((s) =>
    selectedAdditionId
      ? (s.additionOffsets[selectedAdditionId]?.targetSurface ?? 'headstone')
      : null,
  );
  const selectedMotifSurface = useHeadstoneStore((s) =>
    selectedMotifId
      ? (s.motifOffsets[selectedMotifId]?.target ?? 'headstone')
      : null,
  );
  const selectedImageSurface = useHeadstoneStore((s) =>
    selectedImageId
      ? (s.selectedImages.find((image) => image.id === selectedImageId)
          ?.target ?? 'headstone')
      : null,
  );
  const isMaterialChange = useHeadstoneStore((s) => s.isMaterialChange);
  const animationFrameRef = React.useRef<number | null>(null);
  const hasAppliedInitialPoseRef = React.useRef(false);
  // The size-panel tabs set `editingObject` immediately; `selected` is a
  // canvas-selection state and may not update on routes other than /select-size.
  // Content selection takes precedence. An empty inscription editor has no
  // selected line yet, but it still needs a close, readable upright view.
  // Otherwise frame the active size-panel tab.
  const construction = useHeadstoneStore((s) => s.construction);
  // Double-clicking the scenery should restore the opening view even after
  // navigating away from Select Size.
  const openingView =
    isSizeStep || (construction?.id === 'twin-gable' && overviewRequest > 0);
  const focusedSurface =
    assembly === 'polish-traditional-double'
      ? 'ledger'
      : (selectedInscriptionSurface ??
        selectedAdditionSurface ??
        selectedMotifSurface ??
        selectedImageSurface ??
        (overviewRequest ? 'overview' : null) ??
        (activePanel === 'inscription' ? 'headstone' : editingObject));
  const shouldFocusHeadstone = focusedSurface === 'headstone';
  const shouldFocusBase = focusedSurface === 'base';
  // Zoom in for headstone or base (both are on the upright assembly)
  const shouldZoomIn = shouldFocusHeadstone || shouldFocusBase;
  const lastSelectedRef = React.useRef(shouldZoomIn);
  const lastFitKeyRef = React.useRef<string | null>(null);
  const materialChangeActiveRef = React.useRef(false);
  const lastAppliedBoxRef = React.useRef<THREE.Box3 | null>(null);
  const lastZoomModeRef = React.useRef<boolean | null>(null);
  const fitKey = [
    construction?.activeSide ?? '',
    construction && openingView ? 'assembly-size' : '',
    overviewRequest,
    ledgerWidthMm,
    ledgerHeightMm,
    ledgerDepthMm,
    baseWidthMm,
    kerbWidthMm,
    kerbHeightMm,
    kerbDepthMm,
    widthMm,
    heightMm,
    baseHeightMm,
    baseThickness,
    uprightThickness,
    productId ?? '',
    shapeUrl ?? '',
    showBase ? '1' : '0',
    showLedger ? '1' : '0',
    showKerbset ? '1' : '0',
    size.width,
    size.height,
  ].join('|');

  React.useLayoutEffect(() => {
    // Re-fitting the camera for every slider event fights the live geometry
    // interpolation. Hold the current view during the drag and fit once after
    // the interaction finishes.
    if (isSizeAdjustmentActive || (construction && !controls)) return;

    let retryRafId: number | null = null;
    const previousZoomIn = lastSelectedRef.current;
    const previousFitKey = lastFitKeyRef.current;
    const selectionChanged = previousZoomIn !== shouldZoomIn;
    const fitInputsChanged = previousFitKey !== fitKey;
    const materialChangeJustEnded =
      materialChangeActiveRef.current && !isMaterialChange;

    if (isMaterialChange) {
      materialChangeActiveRef.current = true;
    } else {
      materialChangeActiveRef.current = false;
    }

    lastSelectedRef.current = shouldZoomIn;
    lastFitKeyRef.current = fitKey;

    if (isMaterialChange && hasAppliedInitialPoseRef.current) {
      return;
    }

    if (materialChangeJustEnded && hasAppliedInitialPoseRef.current) {
      return;
    }

    if (
      hasAppliedInitialPoseRef.current &&
      selectionChanged &&
      !fitInputsChanged &&
      !shouldZoomIn &&
      !previousZoomIn
    ) {
      return;
    }

    const easeInOutCubic = (x: number) =>
      x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

    const getPoseFromBox = (
      box: THREE.Box3,
      zoomToHeadstone: boolean,
      preferredDirection?: THREE.Vector3,
    ): CameraPose | null => {
      const sizeVec = box.getSize(new THREE.Vector3());
      if (!isFinite(sizeVec.lengthSq()) || sizeVec.lengthSq() === 0) {
        return null;
      }

      const center = box.getCenter(new THREE.Vector3());
      const halfWidth = Math.max(0.2, sizeVec.x / 2);
      const halfHeight = Math.max(0.3, sizeVec.y / 2);
      const mobileSheetVisible = size.width < 768 && isMobileNavOpen;

      // Leave enough vertical room to fit the entire upright, base and statue
      // in the uncovered portion of a mobile viewport.
      const margin = mobileSheetVisible
        ? isMobileSheetCompact
          ? zoomToHeadstone
            ? 1.02
            : 1.15
          : zoomToHeadstone
            ? 1.32
            : 1.5
        : // Ledger and kerbset are edited in the context of the full plot.
          // Reserve a generous border around the complete monument so its
          // front kerb never falls outside the camera after coming from the
          // close headstone framing.
          zoomToHeadstone
          ? 1.02
          : 1.3;
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const aspect = Math.max(1e-6, size.width / Math.max(1, size.height));
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
      const distY = (halfHeight * margin) / Math.tan(vFov / 2);
      const distX = (halfWidth * margin) / Math.tan(hFov / 2);
      const depthPad = zoomToHeadstone
        ? sizeVec.z * 0.25 + 0.2
        : sizeVec.z * 0.4 + 0.4;
      let distance = Math.max(distX, distY) + depthPad;

      const elevation = THREE.MathUtils.degToRad(zoomToHeadstone ? 10 : 12);
      const fallbackDirection =
        assembly === 'polish-traditional-double' ||
        (construction && !zoomToHeadstone)
          ? new THREE.Vector3(
              0.48,
              Math.sin(elevation + 0.08),
              0.88,
            ).normalize()
          : new THREE.Vector3(0, Math.sin(elevation), Math.cos(elevation));
      const dir =
        preferredDirection && preferredDirection.lengthSq() > 1e-6
          ? preferredDirection.clone().normalize()
          : fallbackDirection;

      const minTargetY =
        box.min.y +
        sizeVec.y * (mobileSheetVisible ? 0.04 : zoomToHeadstone ? 0.3 : 0.35);
      const maxTargetY = box.min.y + sizeVec.y * (zoomToHeadstone ? 0.6 : 0.65);
      const targetY = THREE.MathUtils.clamp(
        box.min.y + sizeVec.y * (zoomToHeadstone ? 0.45 : 0.48),
        minTargetY,
        maxTargetY,
      );
      // On mobile the editing drawer covers 44% of the viewport. Shift the
      // framing target down in world space so the monument appears centred in
      // the uncovered upper portion instead of behind the bottom sheet.
      const mobileVerticalBias = mobileSheetVisible
        ? sizeVec.y *
          (isMobileSheetCompact
            ? zoomToHeadstone
              ? 0.24
              : 0.2
            : zoomToHeadstone
              ? 0.46
              : 0.4)
        : size.width < 768
          ? sizeVec.y * (zoomToHeadstone ? 0.08 : 0.04)
          : 0;

      const target = new THREE.Vector3(
        center.x,
        Math.max(minTargetY, targetY - mobileVerticalBias),
        center.z,
      );
      if (mobileSheetVisible && window.innerWidth < 768) {
        const sphere = box.getBoundingSphere(new THREE.Sphere());
        if (construction && openingView && !zoomToHeadstone)
          sphere.radius /= 1.3;
        const mobile = fitMobilePreview(
          sphere,
          dir,
          camera.fov,
          size.width,
          size.height,
          isBottomSheetCollapsed,
          isSizeAdjustmentCompact,
          openingView
            ? 0.44
            : isMobileMaterialStep
              ? 0.48
              : isMobileInscriptionStep
                ? 0.6
                : 0.75,
        );
        distance = mobile.distance;
        target.copy(mobile.target);
      }
      if (construction && !zoomToHeadstone && !mobileSheetVisible) {
        // Fit the projected corners, including the depth of the plot at an oblique angle.
        const right = new THREE.Vector3()
          .crossVectors(camera.up, dir)
          .normalize();
        const up = new THREE.Vector3().crossVectors(dir, right);
        const padding = openingView ? 1.12 : size.width < 768 ? 1.26 : 1.43;
        target.copy(center);
        distance = 0;
        for (const x of [box.min.x, box.max.x])
          for (const y of [box.min.y, box.max.y])
            for (const z of [box.min.z, box.max.z]) {
              const point = new THREE.Vector3(x, y, z).sub(target);
              distance = Math.max(
                distance,
                point.dot(dir) +
                  padding *
                    Math.max(
                      Math.abs(point.dot(right)) / Math.tan(hFov / 2),
                      Math.abs(point.dot(up)) / Math.tan(vFov / 2),
                    ),
              );
            }
        // Leave the near kerb above the price control in the tighter size view.
        if (openingView) target.y -= sizeVec.y * 0.16;
      }
      const camPos = target.clone().addScaledVector(dir, distance);
      const camDist = camPos.distanceTo(target);

      return {
        position: camPos,
        target,
        near: Math.max(0.01, camDist * 0.015),
        far: Math.max(100, camDist * 8),
      };
    };

    const getHeadstoneFrontDirection = (targetObj: THREE.Object3D) => {
      const worldQuaternion = new THREE.Quaternion();
      targetObj.getWorldQuaternion(worldQuaternion);

      const frontDirection = new THREE.Vector3(0, 0, 1).applyQuaternion(
        worldQuaternion,
      );
      frontDirection.y = 0;

      if (frontDirection.lengthSq() <= 1e-6) {
        frontDirection.set(0, 0, 1);
      } else {
        frontDirection.normalize();
      }

      frontDirection.y = HEADSTONE_FRONT_ELEVATION;
      return frontDirection.normalize();
    };

    const applyPose = (pose: CameraPose) => {
      camera.position.copy(pose.position);
      camera.up.set(0, 1, 0);
      camera.near = pose.near;
      camera.far = pose.far;
      camera.lookAt(pose.target);
      camera.updateProjectionMatrix();

      if (controls?.target) {
        controls.target.copy(pose.target);
        // Use the fitted camera distance as the baseline so the limits stay
        // appropriate for every full-monument size.
        const fittedDistance = pose.position.distanceTo(pose.target);
        controls.minDistance = fittedDistance * 0.6;
        // Permit only half of the previous zoom-out headroom (2× → 1.5×).
        controls.maxDistance = fittedDistance * 1.5;
        controls.update?.();
      }

      invalidate();
    };

    const animateToPose = (pose: CameraPose) => {
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }

      if (!hasAppliedInitialPoseRef.current) {
        applyPose(pose);
        hasAppliedInitialPoseRef.current = true;
        return;
      }

      const startPosition = camera.position.clone();
      const startTarget = controls?.target
        ? controls.target.clone()
        : new THREE.Vector3(0, 0, 0);
      const startNear = camera.near;
      const startFar = camera.far;
      const startTime = performance.now();
      const animationTarget = new THREE.Vector3();

      // The previous close-up's maxDistance can clamp the entire zoom-out.
      // Allow both poses during the transition, then tighten limits below.
      if (controls?.target) {
        const fittedDistance = pose.position.distanceTo(pose.target);
        controls.minDistance = Math.min(
          controls.minDistance,
          fittedDistance * 0.6,
        );
        controls.maxDistance = Math.max(
          controls.maxDistance,
          fittedDistance * 1.5,
        );
      }

      // The canvas normally renders on demand. Keep it live just while the
      // camera is interpolating; relying on one invalidate per manual RAF can
      // coalesce frames under load and make the final pose appear as a jump.
      setFrameloop('always');

      const step = (now: number) => {
        const progress = Math.min(1, (now - startTime) / CAMERA_ANIMATION_MS);
        const eased = easeInOutCubic(progress);

        camera.position.lerpVectors(startPosition, pose.position, eased);
        const nextTarget = animationTarget.lerpVectors(
          startTarget,
          pose.target,
          eased,
        );

        camera.up.set(0, 1, 0);
        camera.near = THREE.MathUtils.lerp(startNear, pose.near, eased);
        camera.far = THREE.MathUtils.lerp(startFar, pose.far, eased);
        camera.lookAt(nextTarget);
        camera.updateProjectionMatrix();

        if (controls?.target) {
          controls.target.copy(nextTarget);
          controls.update?.();
        }

        invalidate();

        if (progress < 1) {
          animationFrameRef.current = window.requestAnimationFrame(step);
          return;
        }

        animationFrameRef.current = null;
        // At progress === 1 the pose above is already exact. Applying it
        // again and calling OrbitControls.update() can re-apply its cached
        // spherical state, causing a visible final-frame camera correction.
        // Only finish configuring the interaction limits here.
        if (controls?.target) {
          const fittedDistance = pose.position.distanceTo(pose.target);
          controls.minDistance = fittedDistance * 0.6;
          controls.maxDistance = fittedDistance * 1.5;
        }
        setFrameloop('demand');
      };

      animationFrameRef.current = window.requestAnimationFrame(step);
    };

    const applyFitFromBox = (
      box: THREE.Box3,
      zoomToHeadstone: boolean,
      preferredDirection?: THREE.Vector3,
    ) => {
      const pose = getPoseFromBox(box, zoomToHeadstone, preferredDirection);
      if (!pose) {
        scheduleRetry();
        return;
      }

      // Every tab change uses the same interpolation path. In particular,
      // Headstone/Base → Ledger/Kerbset must zoom back to the full plot rather
      // than replacing the camera pose in a single frame. `animateToPose()`
      // temporarily switches the demand-rendered canvas to `always`, so the
      // transition cannot be lost while React applies the tab state update.
      animateToPose(pose);
      lastAppliedBoxRef.current = box.clone();
      lastZoomModeRef.current = zoomToHeadstone;
    };

    const scheduleRetry = () => {
      retryRafId = window.requestAnimationFrame(fitCamera);
    };

    const fitCamera = () => {
      const zoomIn = shouldZoomIn;
      const shouldAnimateFromZoomOut =
        hasAppliedInitialPoseRef.current &&
        selectionChanged &&
        !fitInputsChanged &&
        previousZoomIn &&
        !shouldZoomIn;
      // Headstone → headstone mesh, Base → upright assembly, otherwise → full monument
      const targetObj = shouldFocusHeadstone
        ? scene.getObjectByName(HEADSTONE_OBJECT_NAME)
        : shouldFocusBase
          ? (scene.getObjectByName(UPRIGHT_ASSEMBLY_NAME) ??
            scene.getObjectByName(HEADSTONE_OBJECT_NAME))
          : scene.getObjectByName(FULL_MONUMENT_GROUP_NAME);

      if (!targetObj) {
        scheduleRetry();
        return;
      }

      targetObj.updateWorldMatrix(true, true);
      const box = computeMeshBox(targetObj);
      const selectedAdditionObject = selectedAdditionId
        ? scene.getObjectByName(`addition-${selectedAdditionId}`)
        : null;
      if (selectedAdditionObject) {
        const additionBox = computeMeshBox(selectedAdditionObject);
        if (!additionBox.isEmpty()) box.union(additionBox);
      }
      // The upright assembly starts above the base, so its box alone omits
      // the exact area where base-mounted statues are placed.
      if (selectedAdditionId) {
        const baseObject = scene.getObjectByName('base');
        if (baseObject) {
          const baseBox = computeMeshBox(baseObject);
          if (!baseBox.isEmpty()) box.union(baseBox);
        }
      }
      if (box.isEmpty()) {
        scheduleRetry();
        return;
      }

      const previousBox = lastAppliedBoxRef.current;
      const boxChanged =
        !previousBox ||
        lastZoomModeRef.current !== zoomIn ||
        previousBox.min.distanceToSquared(box.min) > BOX_EPSILON ||
        previousBox.max.distanceToSquared(box.max) > BOX_EPSILON;

      if (
        hasAppliedInitialPoseRef.current &&
        !selectionChanged &&
        !fitInputsChanged &&
        !boxChanged
      ) {
        return;
      }

      const currentTarget = controls?.target
        ? controls.target.clone()
        : new THREE.Vector3(0, 0, 0);
      // The upright assembly can have a different local rotation than the
      // headstone mesh. Always take the viewing direction from the headstone
      // itself, otherwise base-mounted statues can be framed from the side.
      const frontReference =
        scene.getObjectByName(HEADSTONE_OBJECT_NAME) ?? targetObj;
      const preferredDirection = zoomIn
        ? getHeadstoneFrontDirection(frontReference)
        : shouldAnimateFromZoomOut
          ? camera.position.clone().sub(currentTarget).normalize()
          : undefined;

      applyFitFromBox(box, zoomIn, preferredDirection);
      retryRafId = null;
    };

    if (construction) scheduleRetry();
    else fitCamera();

    return () => {
      if (retryRafId !== null) {
        window.cancelAnimationFrame(retryRafId);
      }
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      setFrameloop('demand');
    };
  }, [
    ledgerWidthMm,
    ledgerHeightMm,
    ledgerDepthMm,
    baseWidthMm,
    kerbDepthMm,
    kerbWidthMm,
    kerbHeightMm,
    widthMm,
    heightMm,
    baseHeightMm,
    baseThickness,
    uprightThickness,
    productId,
    assembly,
    construction,
    shapeUrl,
    showBase,
    showLedger,
    showKerbset,
    selected,
    editingObject,
    activePanel,
    trigger,
    selectedInscriptionId,
    selectedAdditionId,
    selectedMotifId,
    selectedImageId,
    selectedInscriptionSurface,
    selectedAdditionSurface,
    selectedMotifSurface,
    selectedImageSurface,
    isMaterialChange,
    isMobileNavOpen,
    isMobileSheetCompact,
    isBottomSheetCollapsed,
    isSizeAdjustmentCompact,
    isMobileMaterialStep,
    openingView,
    isMobileInscriptionStep,
    isSizeAdjustmentActive,
    camera,
    size.width,
    size.height,
    controls,
    invalidate,
    scene,
    setFrameloop,
    fitKey,
    shouldFocusHeadstone,
    shouldFocusBase,
    shouldZoomIn,
  ]);

  return null;
}
