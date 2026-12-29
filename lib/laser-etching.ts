export const landscapes = [
  [15, 'Lake'],
  [7, 'Ocean'],
  [8, 'Wheat field'],
  [14, 'Woodland'],
  [24, 'Sunset'],
  [37, 'Mountains'],
  [39, 'Avenue'],
  [40, 'Coast'],
] as const;
export const landscapePath = (id: number) =>
  `/jpg/backgrounds/forever/l/${id}.jpg`;

export type LaserEffect = 'landscape' | 'relief' | 'portrait';
export type LaserLayer = {
  effect: LaserEffect;
  src: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  intensity: number;
};

export function landscape(id: number): LaserLayer {
  return {
    effect: 'landscape',
    src: landscapePath(id),
    name: 'Etched landscape',
    x: 0,
    y: -0.293,
    width: 0.96,
    height: 0.39,
    intensity: 0.71,
  };
}

export function relief(
  id: number,
  name: string,
  x: number,
  y: number,
  height: number,
): LaserLayer {
  return {
    effect: 'relief',
    src: `/additions/${id}/_${id}.webp`,
    name,
    x,
    y,
    width: height,
    height,
    intensity: 0.96,
  };
}

export const portraitSample: LaserLayer = {
  effect: 'portrait',
  src: '/images/template-previews/studio/portrait-0.webp',
  name: 'Portrait',
  x: 0,
  y: 0.296,
  width: 0.24,
  height: 0.286,
  intensity: 1,
};

export function laserDimensions(
  item: LaserLayer,
  width: number,
  height: number,
) {
  const scale = Math.min(width, height);
  return {
    widthMm: item.width * (item.effect === 'landscape' ? width : scale),
    heightMm: item.height * (item.effect === 'landscape' ? height : scale),
    xPos: item.x * width,
    yPos: item.y * height,
  };
}
