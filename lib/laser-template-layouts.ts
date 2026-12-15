import type { DesignTemplate } from './designer-templates';

export const laserShapes = {
  'serpentine.svg': 'Serpentine',
  'headstone_27.svg': 'Heart',
  'headstone_46.svg': 'Butterfly',
  'headstone_25.svg': 'Cross',
  'military/pentagon.svg': 'Pentagon',
} as const;

export const miniShapes = {
  'serpentine.svg': 'Serpentine',
  'square.svg': 'Square',
  'half_round.svg': 'Half Round',
  'gable.svg': 'Gable',
  'curved_top.svg': 'Curved Top',
  'cropped_peak.svg': 'Cropped Peak',
  'curved_gable.svg': 'Curved Gable',
  'curved_peak.svg': 'Curved Peak',
  'left_wave.svg': 'Left Wave',
  'peak.svg': 'Peak',
  'right_wave.svg': 'Right Wave',
};
export function laserShapeName(url?: string | null, mini = false) {
  const shapes: Record<string, string> = mini ? miniShapes : laserShapes;
  const shape = url?.replace('/shapes/headstones/', '') ?? 'serpentine.svg';
  return Object.hasOwn(shapes, shape) ? shapes[shape] : undefined;
}

type Artwork = NonNullable<DesignTemplate['artwork']>;
function motif(
  file: string,
  x: number,
  y: number,
  size: number,
  flipX = false,
): Artwork[number] {
  return {
    path: '/shapes/motifs/' + file + '.svg',
    point: [x, y],
    size,
    color: '#eeeeee',
    flipX,
  };
}

function tribute(
  id: string,
  name: string,
  detail: string,
  artwork: Artwork,
  portrait = false,
): DesignTemplate {
  return {
    id,
    name,
    detail,
    artwork,
    motif: [0, 0.26],
    lines: portrait
      ? [
          ['name', 0, -0.06, 0.092],
          ['dates', 0, -0.17, 0.052],
          ['epitaph', 0, -0.29, 0.05],
        ]
      : [
          ['tribute', 0, 0.095, 0.055],
          ['name', 0, -0.02, 0.097],
          ['dates', 0, -0.13, 0.055],
          ['epitaph', 0, -0.265, 0.05],
        ],
    photos: portrait ? [[0, 0.17]] : [],
    lettering: {
      font: 'Garamond',
      color: '#eeeeee',
      fieldFonts: {
        tribute: 'Lucida Calligraphy',
        epitaph: 'Lucida Calligraphy',
      },
    },
    sampleText: {
      tribute: 'In Loving Memory',
      name: 'Alex Morgan',
      dates: '1941 – 2024',
      epitaph: 'Always remembered',
    },
  };
}

export const extraLaserTemplates: DesignTemplate[] = [
  tribute('eternal-roses', 'Eternal Roses', 'A pair of etched roses', [
    motif('rose_001', -0.27, 0.24, 0.22),
    motif('rose_001', 0.27, 0.24, 0.22, true),
    motif('1_011_01', 0, 0.245, 0.052),
  ]),
  tribute('tree-of-life', 'Tree of Life', 'A spreading tree above the name', [
    motif('tree_001', 0, 0.27, 0.22),
  ]),
  tribute(
    'butterfly-garden',
    'Butterfly Garden',
    'A butterfly and wildflowers',
    [
      motif('butterfly_004', 0, 0.26, 0.17),
      motif('flower_001', -0.35, -0.105, 0.115),
      motif('flower_001', 0.35, -0.105, 0.115, true),
    ],
  ),
  tribute(
    'portrait-doves',
    'Portrait & Doves',
    'A portrait between two doves',
    [
      motif('hero-dove-outline', -0.29, 0.17, 0.16),
      motif('hero-dove-outline', 0.29, 0.17, 0.16, true),
    ],
    true,
  ),
  tribute('music', 'A Life in Music', 'A staff of musical notes', [
    motif('musiclal-notes_001', 0, 0.265, 0.15),
  ]),
  tribute(
    'angel',
    'Guardian Angel',
    'A guardian angel above a portrait',
    [motif('angel_001', 0, 0.345, 0.115)],
    true,
  ),
  {
    ...tribute(
      'minimal',
      'Simple Tribute',
      'Name and dates in classic serif lettering',
      [],
    ),
    lines: [
      ['name', 0, 0.06, 0.105],
      ['dates', 0, -0.07, 0.06],
    ],
  },
];

// Coordinates are fractions of the stone, measured from its centre.
// Keep the layout inside each silhouette, away from engraved contour lines.
export function fitLaserTemplate(
  template: DesignTemplate,
  shapeUrl?: string | null,
): DesignTemplate {
  const shape = laserShapeName(shapeUrl);
  const fit =
    shape === 'Heart'
      ? [0.78, 0.71, 0.085]
      : shape === 'Butterfly'
        ? [0.76, 0.45, 0.016]
        : shape === 'Cross'
          ? [0.72, 0.72, -0.235]
          : shape === 'Pentagon'
            ? [0.78, 0.73, -0.09]
            : null;
  if (!fit) return template;
  const [sx, sy, offset] = fit;
  const scale = Math.min(sx, sy);
  const point = ([x, y]: [number, number]): [number, number] => [
    x * sx,
    y * sy + offset,
  ];
  return {
    ...template,
    lines: template.lines.map(([field, x, y, size]) => [
      field,
      ...point([x, y]),
      size * scale,
    ]),
    photos: template.photos.map(point),
    motif: point(template.motif),
    artwork: template.artwork?.map((item) => ({
      ...item,
      point: point(item.point),
      size: item.size * scale,
    })),
  };
}
