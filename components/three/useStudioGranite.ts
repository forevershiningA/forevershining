import { graniteRenderUrl } from '#/lib/granite-slabs';
import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  type Texture,
} from 'three';
import { LASER_ETCHED_BLACK_GRANITE_TEXTURE } from '#/lib/headstone-constants';
import { useHeadstoneStore } from '#/lib/headstone-store';

// The black laser swatch has a single RGB value. Supply subtle grain for the
// studio without changing the saved material or loading a different stone.
function makeBlackGrain() {
  const size = 512;
  const pixels = new Uint8Array(size * size * 4);
  let seed = 73;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < pixels.length; i += 4) {
    const value = 5 + random() * 14 + 50 * random() ** 18;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
    pixels[i + 3] = 255;
  }
  const texture = new DataTexture(pixels, size, size);
  texture.name = 'Studio black granite';
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  return texture;
}

// Only clones are uploaded. Share the immutable pixel source across surfaces.
let blackGrain: DataTexture | undefined;

function useStudioMode() {
  return useHeadstoneStore(
    (s) => s.hideScenery && !s.screenshotMode && !s.is2DMode,
  );
}

// The small template preview keeps its lightweight procedural texture.
export function useStudioGranite(path: string, original: Texture) {
  const enabled = useStudioMode();
  if (!enabled || path !== LASER_ETCHED_BLACK_GRANITE_TEXTURE) return original;
  return (blackGrain ??= makeBlackGrain());
}

export function useGraniteRenderUrl(path: string) {
  const studio = useStudioMode();
  return graniteRenderUrl(path, undefined, studio);
}
