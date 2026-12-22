export const original = { width: 895, length: 2435, height: 1600 };
export const limits = {
  width: [800, 1200],
  length: [2000, 2800],
  height: [1300, 1900],
} as const;
export const sections = ['Kerbs', 'Ledger', 'Upright', 'Accessories'] as const;
export type Section = (typeof sections)[number];
export type Part = {
  name: string;
  section: Section;
  profile?: number[];
  round?: boolean;
  side?: 'left' | 'right';
  shape: 'box' | 'gable' | 'vase' | 'holder';
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  h: number;
};

// Millimetres from the front left corner. Z is elevation in the source DWG.
// Only use the assembled solids (10EF7–10F43). The second set is exploded.
export function buildLP({
  width: w,
  length: l,
  height: h,
}: typeof original): Part[] {
  const parts: Part[] = [];
  function add(
    name: string,
    section: Section,
    x: number,
    y: number,
    z: number,
    width: number,
    depth: number,
    height: number,
    shape: Part['shape'] = 'box',
  ) {
    parts.push({
      name,
      section,
      x,
      y,
      z,
      w: width,
      d: depth,
      h: height,
      shape,
    });
  }
  add('Foot kerb', 'Kerbs', 0, 0, 0, w, 100, 300);
  add('Head kerb', 'Kerbs', 0, l - 100, 0, w, 100, 300);
  add('Cover slab', 'Ledger', 50, 45, 300, w - 100, l - 345, 50);
  add('Plinth', 'Upright', 0, l - 300, 300, w, 300, 100);
  add('Tablet', 'Upright', 150, l - 50, 400, w - 300, 50, h - 600);
  add('Pediment', 'Upright', 0, l - 300, h - 200, w, 300, 200, 'gable');
  for (const left of [true, false]) {
    const side = left ? 'Left' : 'Right';
    add(side + ' kerb', 'Kerbs', left ? 0 : w - 100, 100, 0, 100, l - 200, 300);
    add(
      side + ' pillar',
      'Upright',
      left ? 50 : w - 150,
      l - 280,
      400,
      100,
      280,
      h - 600,
    );
    add(
      side + ' vase',
      'Accessories',
      (left ? 206.5 : w - 206.5) - 101.2,
      l / 2 - 101.2,
      350,
      202.4,
      202.4,
      300.1,
      'vase',
    );
  }
  add(
    'Centre holder',
    'Accessories',
    w / 2 - 150.3,
    (745 * l) / original.length - 100.3,
    350,
    300.6,
    200.6,
    150,
    'holder',
  );
  return parts;
}

// Net section of the pediment. Accessories need separate machining drawings.
export function structuralVolume(parts: Part[]) {
  return (
    parts.reduce(
      (v, p) =>
        v +
        (p.section === 'Accessories'
          ? 0
          : p.w * p.d * (p.shape === 'gable' ? 70 + 130 / 2 : p.h)),
      0,
    ) / 1e9
  );
}
