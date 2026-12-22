import { z } from 'zod';
export const twinSize = { width: 2700, length: 2465, height: 2633 };
export const tablets = ['tablet.left.front', 'tablet.right.front'] as const;
export type TabletId = (typeof tablets)[number];
export const twinLimits = {
  width: [2500, 3000],
  length: [2200, 2800],
  height: [2400, 2900],
} as const;
const mm = (min: number, max: number) => z.number().int().min(min).max(max);
const content = z
  .object({ name: z.string().max(40), dates: z.string().max(40) })
  .strict();
export const twinDraft = z
  .object({
    id: z.literal('twin-gable'),
    revision: z.literal(1),
    active: z.enum(tablets),
    dimensionsMm: z.object({
      width: mm(...twinLimits.width),
      length: mm(...twinLimits.length),
      height: mm(...twinLimits.height),
    }),
    faces: z
      .object({ 'tablet.left.front': content, 'tablet.right.front': content })
      .strict(),
  })
  .strict();
export type TwinDraft = z.infer<typeof twinDraft>;
export function newTwin(): TwinDraft {
  return {
    id: 'twin-gable',
    revision: 1,
    active: tablets[0],
    dimensionsMm: { ...twinSize },
    faces: {
      'tablet.left.front': { name: '', dates: '' },
      'tablet.right.front': { name: '', dates: '' },
    },
  };
}
// Front left datum, Z up. Preserve central gaps and stone sections.
// Preview ranges only, pending fabrication review.
export function buildTwin(size: typeof twinSize) {
  const {
    width: w,
    length: l,
    height: h,
  } = twinDraft.shape.dimensionsMm.parse(size);
  const c = w / 2,
    u = h - 828;
  const parts: {
    name: string;
    x: number;
    y: number;
    z: number;
    w: number;
    d: number;
    h: number;
    profile: number[];
    round: boolean;
    face?: TabletId;
  }[] = [];
  function add(
    name: string,
    x: number,
    y: number,
    z: number,
    width: number,
    d: number,
    height: number,
    profile: number[] = [],
    round = false,
    face?: TabletId,
  ) {
    parts.push({ name, x, y, z, w: width, d, h: height, profile, round, face });
  }
  add('Centre foundation', c - 310, 0, 0, 620, l - 180, 100);
  add('Rear foundation', 180, l - 180, 0, w - 360, 180, 100);
  add('Rear kerb', 30, l - 240, 100, w - 60, 100, 400);
  add('Plinth', 30, l - 600, 500, w - 60, 460, 180);
  add('Cornice', 30, l - 780, u, w - 60, 640, 75);
  for (const y of [l - 700, l - 295])
    add('Gable ' + y, 130, y, u + 75, w - 260, 75, 300, [
      0,
      0,
      c - 130,
      300,
      w - 260,
      0,
    ]);
  add('Cross foot', c - 90, l - 550, u + 428, 180, 180, 100);
  add('Cross stem', c - 25, l - 485, u + 528, 50, 50, 300);
  for (const face of tablets) {
    const right = face === tablets[1];
    function side(
      name: string,
      x: number,
      y: number,
      z: number,
      width: number,
      d: number,
      height: number,
      round = false,
    ) {
      add(
        face + ' ' + name,
        right ? w - x - width : x,
        y,
        z,
        width,
        d,
        height,
        [],
        round,
      );
    }
    side('Front foundation', 0, 0, 0, c - 310, 180, 100);
    side('Side foundation', 0, 180, 0, 180, l - 180, 100);
    side('Front kerb', 105, 80, 100, c - 340, 100, 400);
    side('Outer kerb', 105, 180, 100, 75, l - 420, 400);
    side('Inner kerb', c - 310, 180, 100, 75, l - 420, 400);
    side('Ledger', 80, 65, 500, c - 290, l - 665, 100);
    side('Outer post', 110, l - 290, 680, 150, 150, u - 680);
    side('Inner post', c - 250, l - 265, 680, 50, 125, u - 680);
    side('Column', 110, l - 575, 680, 150, 150, u - 680, true);
    add(
      face,
      right ? c + 250 : 260,
      l - 215,
      680,
      c - 510,
      75,
      u - 680,
      [],
      false,
      face,
    );
    const span = c - 130,
      a = right ? 300 : 0,
      b = 300 - a;
    add(face + ' roof', right ? c : 130, l - 730, u + 75, span, 540, 375, [
      0,
      a,
      span,
      b,
      span,
      b + 75,
      0,
      a + 75,
    ]);
    side('Cross arm', c - 95, l - 485, u + 708, 70, 50, 50);
  }
  return parts;
}
