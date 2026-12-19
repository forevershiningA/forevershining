import studioIds from './design-studio-ids.json';

const studioDesignIds = new Set(studioIds);

export function getDesignStudioImages(id: string) {
  if (!studioDesignIds.has(id)) return null;

  const path = `/screenshots/studio/${id}`;
  return {
    main: `${path}.webp`,
    front: `${path}-front.webp`,
    thumbnail: `${path}-small.webp`,
    social: `${path}-social.jpg`,
  };
}

export function getDesignThumbnail(id: string) {
  return (
    getDesignStudioImages(id)?.thumbnail ??
    `/screenshots/v2026-3d/${id}_small.png`
  );
}
