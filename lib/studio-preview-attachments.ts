import {
  Box3,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Raycaster,
  Vector3,
} from 'three';

// Allow for the small offsets used to keep overlays clear of the stone.
const SURFACE_GAP = 0.015;
const supportMaterial = new MeshBasicMaterial({ side: DoubleSide });

export function findUnsupportedStudioAttachments(scene: Object3D) {
  const surfaces = new Map<string, Mesh[]>();
  const unsupported: Object3D[] = [];
  scene.updateMatrixWorld(true);
  scene.traverseVisible((object) => {
    if (
      (object as Mesh).isMesh &&
      ['headstone', 'base', 'ledger', 'kerbset'].includes(object.name)
    ) {
      // Check the physical geometry independently of render material groups.
      const support = new Mesh((object as Mesh).geometry, supportMaterial);
      support.matrixWorld.copy(object.matrixWorld);
      const meshes = surfaces.get(object.name) ?? [];
      meshes.push(support);
      surfaces.set(object.name, meshes);
    }
  });

  const raycaster = new Raycaster();
  const bounds = new Box3();
  const center = new Vector3();
  const size = new Vector3();
  const outward = new Vector3();
  scene.traverseVisible((object) => {
    const data = object.userData;
    const surface =
      data.studioAttachmentSurface ??
      data.previewMotifSurface ??
      data.previewEmblemSurface;
    if (!surface) return;

    const support = surfaces.get(surface);
    bounds.setFromObject(object);
    if (support && !bounds.isEmpty()) {
      bounds.getCenter(center);
      bounds.getSize(size);
      if (data.studioAttachmentStandsOnSurface) outward.set(0, 1, 0);
      else outward.set(0, 0, 1);
      outward.transformDirection(object.matrixWorld);
      const halfDepth =
        (Math.abs(outward.x) * size.x +
          Math.abs(outward.y) * size.y +
          Math.abs(outward.z) * size.z) /
        2;
      const reach = halfDepth + SURFACE_GAP;
      raycaster.set(center.addScaledVector(outward, reach), outward.negate());
      raycaster.far = reach * 2;
      if (raycaster.intersectObjects(support, false).length) return;
    }

    unsupported.push(object);
  });
  return unsupported;
}

export function hideUnsupportedStudioAttachments(scene: Object3D) {
  const hidden = findUnsupportedStudioAttachments(scene);
  for (const object of hidden) object.visible = false;
  return () => {
    for (const object of hidden) object.visible = true;
  };
}
