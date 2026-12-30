import { laserDimensions, type LaserLayer } from './laser-etching';
import { isPet, studioShape, studioProducts } from './studio-products';
import { useHeadstoneStore } from '#/lib/headstone-store';
import {
  extraLaserTemplates,
  fitLaserTemplate,
  laserShapeName,
  roseGardenHeart,
  stillWaters,
  wingsOfPeace,
  roseGardenPremium,
} from './laser-template-layouts';
import type { HeadstoneState, Line } from '#/lib/headstone-store.types';
import {
  getDefaultInscriptionFont,
  STAINLESS_DEFAULT_INSCRIPTION_FONT,
  STAINLESS_LIGHT_REFLECTIVE_PRODUCT_ID,
  STAINLESS_LIGHT_TRANSMITTING_PRODUCT_ID,
} from '#/lib/stencil-fonts';
import { normalizeThreeColorValue } from '#/lib/headstone-store/color-utils';
import { getNextDesignLayer } from '#/lib/headstone-store/layer-utils';
import { createRef } from 'react';
import type { Group } from 'three';

const motifPath = '/shapes/motifs/rose_001.svg';
const fields = {
  tribute: 'In Loving Memory',
  name: 'Full Name',
  dates: 'Birth – Passing',
  secondName: 'Second Full Name',
  secondDates: 'Birth – Passing',
  family: 'Family Name',
  dedication: 'Dedicated To',
  message: 'Your Dedication',
  epitaph: 'Forever in Our Hearts',
};
type Field = keyof typeof fields;
type Placement = [field: Field, x: number, y: number, size: number];
type Point = [x: number, y: number];
type StainlessPreviewPrefix = 'light-transmitting' | 'light-reflective';
const laserPreviewPrefixes = {
  '4': 'laser',
  '22': 'laser-mini',
  '100': 'laser-monument',
} as const;
type LaserPreviewPrefix =
  (typeof laserPreviewPrefixes)[keyof typeof laserPreviewPrefixes];
type HeadstonePreview =
  | 'one-person'
  | 'two-people'
  | 'family'
  | 'photo'
  | 'floral';
type PlaquePreview =
  | 'memorial'
  | 'dedication'
  | 'photo'
  | 'companion'
  | 'floral';
const plaquePreviewPrefixes = {
  '5': 'bronze',
  '30': 'granite-plaque',
  '32': 'colour-plaque',
  '34': 'traditional-plaque',
  '52': 'yag-plaque',
} as const;
type PlaquePreviewPrefix =
  (typeof plaquePreviewPrefixes)[keyof typeof plaquePreviewPrefixes];

export type DesignTemplate = {
  id: string;
  name: string;
  lines: Placement[];
  photos: Point[];
  laserLayers?: LaserLayer[];
  motif: Point;
  artwork?: {
    path: string;
    point: Point;
    size: number;
    color: string;
    flipX?: boolean;
    rotationZ?: number;
  }[];
  lettering?: {
    font: string;
    color: string;
    fieldFonts?: Partial<Record<Field, string>>;
  };
  sampleText?: Partial<Record<Field, string>>;
  preview?:
    | `${'traditional' | 'traditional-monument' | LaserPreviewPrefix | StainlessPreviewPrefix}-${HeadstonePreview}`
    | `${Exclude<PlaquePreviewPrefix, 'yag-plaque'>}-${PlaquePreview}`
    | `yag-plaque-${Exclude<PlaquePreview, 'photo'>}`;
  detail?: string;
};

const portrait: Pick<DesignTemplate, 'lines' | 'photos' | 'motif'> = {
  lines: [
    ['tribute', 0, 0.3, 0.055],
    ['name', 0, -0.1, 0.088],
    ['dates', 0, -0.23, 0.052],
  ],
  photos: [[0, 0.1]],
  motif: [0.3, 0.08],
};

const memorialTemplates: DesignTemplate[] = [
  { id: 'one-person', name: 'Portrait & Rose', ...portrait },
  {
    id: 'two-people',
    name: 'Paired Portraits',
    lines: [
      ['tribute', 0, 0.3, 0.055],
      ['name', -0.23, -0.09, 0.065],
      ['secondName', 0.23, -0.09, 0.065],
      ['dates', -0.23, -0.21, 0.045],
      ['secondDates', 0.23, -0.21, 0.045],
    ],
    photos: [
      [-0.23, 0.1],
      [0.23, 0.1],
    ],
    motif: [0, -0.32],
  },
  {
    id: 'family',
    name: 'Family Memorial',
    lines: [
      ['family', 0, 0.28, 0.09],
      ['name', 0.12, 0.09, 0.067],
      ['dates', 0.12, -0.01, 0.046],
      ['secondName', 0.12, -0.13, 0.067],
      ['secondDates', 0.12, -0.23, 0.046],
    ],
    photos: [
      [-0.28, 0.08],
      [-0.28, -0.16],
    ],
    motif: [0, -0.34],
  },
];

// Starter layouts adapted from public designs 1738637487059, 1701551546276 and
// 1724178257122. Positions are fractions of the selected stone's front face.
const traditionalTemplates: DesignTemplate[] = [
  {
    id: 'one-person',
    name: 'Classic Cross',
    detail: 'Centered lettering and a cross',
    preview: 'traditional-one-person',
    lines: [
      ['name', 0, 0.06, 0.105],
      ['dates', 0, -0.065, 0.065],
      ['epitaph', 0, -0.24, 0.056],
    ],
    photos: [[0.31, 0.035]],
    motif: [0, 0.29],
    artwork: [
      {
        path: '/shapes/motifs/cross_004.svg',
        point: [0, 0.29],
        size: 0.21,
        color: '#c99d44',
      },
    ],
    lettering: { font: 'Garamond', color: '#c99d44' },
    sampleText: {
      name: 'Alex Morgan',
      dates: '1941 – 2024',
      epitaph: 'Forever in our hearts',
    },
  },
  {
    id: 'two-people',
    name: 'Companion Tribute',
    detail: 'Paired inscriptions for a wide front',
    preview: 'traditional-two-people',
    lines: [
      ['name', -0.23, 0.09, 0.084],
      ['secondName', 0.23, 0.09, 0.084],
      ['dates', -0.23, -0.055, 0.061],
      ['secondDates', 0.23, -0.055, 0.061],
      ['epitaph', 0, -0.26, 0.059],
    ],
    photos: [
      [-0.23, 0.29],
      [0.23, 0.29],
    ],
    motif: [0, -0.28],
    artwork: [
      {
        path: '/shapes/motifs/1_138_23.svg',
        point: [-0.34, -0.25],
        size: 0.14,
        color: '#eeeeee',
      },
      {
        path: '/shapes/motifs/1_184_07.svg',
        point: [0.34, -0.25],
        size: 0.14,
        color: '#eeeeee',
      },
    ],
    lettering: { font: 'Garamond', color: '#eeeeee' },
    sampleText: {
      name: 'Alex Morgan',
      secondName: 'Jamie Morgan',
      dates: '1941 – 2024',
      secondDates: '1943 – 2025',
      epitaph: 'Always together',
    },
  },
  {
    id: 'family',
    name: 'Family Memorial',
    detail: 'Shared surname with room to add names',
    preview: 'traditional-family',
    lines: [
      ['family', 0, 0.28, 0.13],
      ['name', 0, 0.09, 0.066],
      ['dates', 0, 0.015, 0.048],
      ['secondName', 0, -0.1, 0.066],
      ['secondDates', 0, -0.175, 0.048],
    ],
    photos: [],
    motif: [0, 0],
    artwork: [],
    lettering: {
      font: 'Arial',
      color: '#eeeeee',
      fieldFonts: { family: 'Garamond' },
    },
    sampleText: {
      family: 'MORGAN',
      name: 'Alex Morgan',
      secondName: 'Jamie Morgan',
      dates: '1941 – 2024',
      secondDates: '1943 – 2025',
    },
  },
];

const plaqueTemplates: DesignTemplate[] = [
  {
    id: 'memorial-plaque',
    name: 'Memorial Plaque',
    lines: [
      ['tribute', 0, 0.25, 0.055],
      ['name', 0, 0.05, 0.09],
      ['dates', 0, -0.1, 0.052],
      ['epitaph', 0, -0.24, 0.048],
    ],
    photos: [],
    motif: [0.34, 0.23],
  },
  {
    id: 'dedication',
    name: 'Dedication Plaque',
    lines: [
      ['dedication', 0, 0.22, 0.06],
      ['name', 0, 0.03, 0.09],
      ['message', 0, -0.18, 0.056],
    ],
    photos: [],
    motif: [0.33, 0.22],
  },
  { id: 'photo-plaque', name: 'Photo Plaque', ...portrait },
];

const headstonePreviewNames: Record<string, HeadstonePreview | undefined> = {
  'one-person': 'one-person',
  'two-people': 'two-people',
  family: 'family',
  'photo-tribute': 'photo',
  'floral-tribute': 'floral',
};

const stainlessTemplateColour = '#25394b';

function getTraditionalMonumentTemplates(): DesignTemplate[] {
  return traditionalHeadstoneTemplates.map((template) => {
    const preview = headstonePreviewNames[template.id];
    return {
      ...template,
      preview: preview ? `traditional-monument-${preview}` : undefined,
    };
  });
}

function getStainlessTemplates(
  prefix: StainlessPreviewPrefix,
): DesignTemplate[] {
  return [...traditionalHeadstoneTemplates, ...extraLaserTemplates].map(
    (template) => {
      const preview = headstonePreviewNames[template.id];
      return {
        ...template,
        detail: template.detail
          ?.replace(/etched roses/i, 'cutout roses')
          .replace(/Gilded classic/i, 'Brushed steel')
          .replace(/gold filigree/i, 'cutout filigree')
          .replace(/carved floral/i, 'cutout floral')
          .replace(/gold roses/i, 'cutout roses'),
        preview: preview ? `${prefix}-${preview}` : undefined,
        lettering: {
          font: 'Garamond Stencil',
          color: stainlessTemplateColour,
          fieldFonts: {
            tribute: 'Lucida Calligraphy Stencil',
            epitaph: 'Lucida Calligraphy Stencil',
          },
        },
        artwork: template.artwork?.map((motif) => ({
          ...motif,
          color: stainlessTemplateColour,
        })),
      };
    },
  );
}

const traditionalHeadstoneTemplates: DesignTemplate[] = [
  {
    id: 'one-person',
    name: 'Classic Cross',
    detail: 'Gilded classic tribute with ornate cross',
    preview: 'traditional-one-person',
    lines: [
      ['tribute', 0, 0.115, 0.062],
      ['name', 0, 0.005, 0.104],
      ['dates', 0, -0.105, 0.058],
      ['epitaph', 0, -0.225, 0.056],
    ],
    photos: [],
    motif: [0, 0.275],
    artwork: [
      {
        path: '/shapes/motifs/cross_001.svg',
        point: [0, 0.275],
        size: 0.175,
        color: '#d8b058',
      },
      {
        path: '/shapes/motifs/1_011_01.svg',
        point: [0, -0.335],
        size: 0.058,
        color: '#d8b058',
      },
    ],
    lettering: {
      font: 'Garamond',
      color: '#d8b058',
      fieldFonts: {
        tribute: 'Lucida Calligraphy',
        epitaph: 'Lucida Calligraphy',
      },
    },
    sampleText: {
      tribute: 'In Loving Memory',
      name: 'Alex Morgan',
      dates: '1941 – 2024',
      epitaph: 'Forever in our hearts',
    },
  },
  {
    id: 'two-people',
    name: 'Companion Rose',
    detail: 'Companion layout with gold filigree & rose',
    preview: 'traditional-two-people',
    lines: [
      ['name', -0.245, 0.015, 0.068],
      ['secondName', 0.245, 0.015, 0.068],
      ['dates', -0.245, -0.095, 0.05],
      ['secondDates', 0.245, -0.095, 0.05],
      ['tribute', 0, 0.275, 0.064],
      ['epitaph', 0, -0.275, 0.058],
    ],
    photos: [
      [-0.24, 0.15],
      [0.24, 0.15],
    ],
    motif: [0, -0.04],
    artwork: [
      {
        path: '/shapes/motifs/1_011_01.svg',
        point: [0, 0.175],
        size: 0.06,
        color: '#d8b058',
      },
      {
        path: '/shapes/motifs/rose_002.svg',
        point: [0, -0.04],
        size: 0.1,
        color: '#d8b058',
      },
    ],
    lettering: {
      font: 'Garamond',
      color: '#d8b058',
      fieldFonts: {
        tribute: 'Lucida Calligraphy',
        epitaph: 'Lucida Calligraphy',
      },
    },
    sampleText: {
      tribute: 'In Loving Memory',
      name: 'Alex Morgan',
      secondName: 'Jamie Morgan',
      dates: '1941 – 2024',
      secondDates: '1943 – 2025',
      epitaph: 'Together Forever',
    },
  },
  {
    id: 'family',
    name: 'Family Memorial',
    detail: 'Shared surname with carved floral emblem',
    preview: 'traditional-family',
    lines: [
      ['family', 0, 0.215, 0.124],
      ['name', 0, 0.055, 0.074],
      ['dates', 0, -0.025, 0.05],
      ['secondName', 0, -0.13, 0.074],
      ['secondDates', 0, -0.21, 0.05],
    ],
    photos: [],
    motif: [0, -0.325],
    artwork: [
      {
        path: '/shapes/motifs/1_011_01.svg',
        point: [0, 0.34],
        size: 0.058,
        color: '#f2f2f2',
      },
      {
        path: '/shapes/motifs/flower_001.svg',
        point: [0, -0.325],
        size: 0.14,
        color: '#f2f2f2',
      },
    ],
    lettering: { font: 'Garamond', color: '#f2f2f2' },
    sampleText: {
      family: 'MORGAN',
      name: 'Alex Morgan',
      secondName: 'Jamie Morgan',
      dates: '1941 – 2024',
      secondDates: '1943 – 2025',
    },
  },
  {
    id: 'photo-tribute',
    name: 'Photo Tribute',
    detail: 'Ceramic photo space framed with gold roses',
    preview: 'traditional-photo',
    lines: [
      ['tribute', 0, 0.325, 0.058],
      ['name', 0, -0.105, 0.096],
      ['dates', 0, -0.21, 0.058],
      ['epitaph', 0, -0.315, 0.055],
    ],
    photos: [[0, 0.12]],
    motif: [-0.29, 0.11],
    artwork: [
      {
        path: '/shapes/motifs/flowerrose_02.svg',
        point: [-0.29, 0.11],
        size: 0.16,
        color: '#d8b058',
        flipX: false,
      },
      {
        path: '/shapes/motifs/flowerrose_02.svg',
        point: [0.29, 0.11],
        size: 0.16,
        color: '#d8b058',
        flipX: true,
      },
    ],
    lettering: {
      font: 'Garamond',
      color: '#d8b058',
      fieldFonts: {
        tribute: 'Lucida Calligraphy',
        epitaph: 'Lucida Calligraphy',
      },
    },
    sampleText: {
      tribute: 'In Loving Memory',
      name: 'Alex Morgan',
      dates: '1941 – 2024',
      epitaph: 'Always in our hearts',
    },
  },
  {
    id: 'floral-tribute',
    name: 'Dove & Roses',
    detail: 'Peaceful dove framed by long-stem roses',
    preview: 'traditional-floral',
    lines: [
      ['tribute', 0, 0.075, 0.051],
      ['name', 0, -0.045, 0.088],
      ['dates', 0, -0.155, 0.052],
      ['epitaph', 0, -0.275, 0.05],
    ],
    photos: [],
    motif: [0, 0.255],
    artwork: [
      {
        path: '/shapes/motifs/dove_004.svg',
        point: [0, 0.255],
        size: 0.165,
        color: '#f2f2f2',
      },
      {
        path: '/shapes/motifs/flowerrose_01.svg',
        point: [-0.385, -0.02],
        size: 0.29,
        color: '#f2f2f2',
        flipX: false,
      },
      {
        path: '/shapes/motifs/flowerrose_01.svg',
        point: [0.385, -0.02],
        size: 0.29,
        color: '#f2f2f2',
        flipX: true,
      },
    ],
    lettering: {
      font: 'Garamond',
      color: '#f2f2f2',
      fieldFonts: {
        tribute: 'Lucida Calligraphy',
        epitaph: 'Lucida Calligraphy',
      },
    },
    sampleText: {
      tribute: 'In Loving Memory',
      name: 'Alex Morgan',
      dates: '1941 – 2024',
      epitaph: 'Forever in our hearts',
    },
  },
];

const laserHeadstoneTemplates: DesignTemplate[] = [
  {
    id: 'one-person',
    name: 'Classic Cross',
    detail: 'Classic tribute with etched cross & filigree',
    preview: 'laser-one-person',
    lines: [
      ['tribute', 0, 0.115, 0.062],
      ['name', 0, 0.005, 0.102],
      ['dates', 0, -0.105, 0.056],
      ['epitaph', 0, -0.225, 0.056],
    ],
    photos: [],
    motif: [0, 0.275],
    artwork: [
      {
        path: '/shapes/motifs/cross_001.svg',
        point: [0, 0.275],
        size: 0.165,
        color: '#eeeeee',
      },
      {
        path: '/shapes/motifs/1_011_01.svg',
        point: [0, -0.335],
        size: 0.055,
        color: '#dcdcdc',
      },
    ],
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
      epitaph: 'Forever in our hearts',
    },
  },
  {
    id: 'two-people',
    name: 'Botanical Companions',
    detail: 'Companion layout with shared surname',
    preview: 'laser-two-people',
    lines: [
      ['family', 0, 0.265, 0.102],
      ['name', -0.23, 0.005, 0.082],
      ['secondName', 0.23, 0.005, 0.082],
      ['dates', -0.23, -0.105, 0.052],
      ['secondDates', 0.23, -0.105, 0.052],
      ['epitaph', 0, -0.275, 0.06],
    ],
    photos: [
      [-0.23, 0.14],
      [0.23, 0.14],
    ],
    motif: [0, -0.05],
    artwork: [
      {
        path: '/shapes/motifs/1_011_01.svg',
        point: [0, 0.15],
        size: 0.06,
        color: '#e5e5e5',
      },
      {
        path: '/shapes/motifs/hero-botanical-outline.svg',
        point: [0, -0.05],
        size: 0.22,
        color: '#e5e5e5',
      },
    ],
    lettering: {
      font: 'Garamond',
      color: '#eeeeee',
      fieldFonts: { epitaph: 'Lucida Calligraphy' },
    },
    sampleText: {
      family: 'MORGAN',
      name: 'Alex',
      secondName: 'Jamie',
      dates: '1941 – 2024',
      secondDates: '1943 – 2025',
      epitaph: 'Together Forever',
    },
  },
  {
    id: 'family',
    name: 'Family Memorial',
    detail: 'Shared surname with floral etching',
    preview: 'laser-family',
    lines: [
      ['family', 0, 0.215, 0.122],
      ['name', 0, 0.055, 0.072],
      ['dates', 0, -0.025, 0.048],
      ['secondName', 0, -0.13, 0.072],
      ['secondDates', 0, -0.21, 0.048],
    ],
    photos: [],
    motif: [0, -0.32],
    artwork: [
      {
        path: '/shapes/motifs/1_011_01.svg',
        point: [0, 0.34],
        size: 0.055,
        color: '#e5e5e5',
      },
      {
        path: '/shapes/motifs/flower_001.svg',
        point: [0, -0.325],
        size: 0.135,
        color: '#e8e8e8',
      },
    ],
    lettering: { font: 'Garamond', color: '#eeeeee' },
    sampleText: {
      family: 'MORGAN',
      name: 'Alex Morgan',
      secondName: 'Jamie Morgan',
      dates: '1941 – 2024',
      secondDates: '1943 – 2025',
    },
  },
  {
    id: 'photo-tribute',
    name: 'Photo Tribute',
    detail: 'Portrait space framed with etched roses',
    preview: 'laser-photo',
    lines: [
      ['tribute', 0, 0.325, 0.056],
      ['name', 0, -0.105, 0.094],
      ['dates', 0, -0.21, 0.056],
      ['epitaph', 0, -0.315, 0.054],
    ],
    photos: [[0, 0.12]],
    motif: [-0.29, 0.12],
    artwork: [
      {
        path: '/shapes/motifs/rose_001.svg',
        point: [-0.29, 0.12],
        size: 0.145,
        color: '#e8e8e8',
        flipX: false,
      },
      {
        path: '/shapes/motifs/rose_001.svg',
        point: [0.29, 0.12],
        size: 0.145,
        color: '#e8e8e8',
        flipX: true,
      },
    ],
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
      epitaph: 'Always in our hearts',
    },
  },
  {
    id: 'floral-tribute',
    name: 'Dove & Botanical',
    detail: 'Peaceful dove framed by fine-line foliage',
    preview: 'laser-floral',
    lines: [
      ['tribute', 0, 0.075, 0.056],
      ['name', 0, -0.045, 0.092],
      ['dates', 0, -0.155, 0.054],
      ['epitaph', 0, -0.275, 0.051],
    ],
    photos: [],
    motif: [0, 0.25],
    artwork: [
      {
        path: '/shapes/motifs/hero-dove-outline.svg',
        point: [0, 0.26],
        size: 0.17,
        color: '#eeeeee',
      },
      {
        path: '/shapes/motifs/hero-botanical-outline.svg',
        point: [-0.375, -0.02],
        size: 0.4,
        color: '#e2e2e2',
        flipX: false,
      },
      {
        path: '/shapes/motifs/hero-botanical-outline.svg',
        point: [0.375, -0.02],
        size: 0.4,
        color: '#e2e2e2',
        flipX: true,
      },
    ],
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
      epitaph: 'Forever in our hearts',
    },
  },
];

function getLaserTemplates(prefix: LaserPreviewPrefix): DesignTemplate[] {
  return laserHeadstoneTemplates.map((template) => {
    const preview = headstonePreviewNames[template.id];
    return {
      ...template,
      preview: preview ? `${prefix}-${preview}` : undefined,
    };
  });
}

const plaquePreviews: Record<string, PlaquePreview | undefined> = {
  'memorial-plaque': 'memorial',
  dedication: 'dedication',
  'photo-plaque': 'photo',
  'companion-plaque': 'companion',
  'floral-plaque': 'floral',
};

const bronzePlaqueTemplates: DesignTemplate[] = [
  {
    id: 'memorial-plaque',
    name: 'Memorial Plaque',
    detail: 'Classic bronze tribute with ornate cross',
    preview: 'bronze-memorial',
    lines: [
      ['tribute', 0, 0.105, 0.068],
      ['name', 0, -0.015, 0.115],
      ['dates', 0, -0.125, 0.064],
      ['epitaph', 0, -0.22, 0.058],
    ],
    photos: [],
    motif: [0, 0.27],
    artwork: [
      {
        path: '/shapes/motifs/cross_001.svg',
        point: [0, 0.27],
        size: 0.16,
        color: '#d8b56c',
      },
      {
        path: '/shapes/motifs/1_011_01.svg',
        point: [0, -0.31],
        size: 0.06,
        color: '#d8b56c',
      },
    ],
    lettering: {
      font: 'Garamond',
      color: '#d8b56c',
      fieldFonts: {
        tribute: 'Lucida Calligraphy',
        epitaph: 'Lucida Calligraphy',
      },
    },
    sampleText: {
      tribute: 'In Loving Memory',
      name: 'Alex Morgan',
      dates: '1941 – 2024',
      epitaph: 'Forever in our hearts',
    },
  },
  {
    id: 'dedication',
    name: 'Dedication Plaque',
    detail: 'Formal commemorative & bench plaque',
    preview: 'bronze-dedication',
    lines: [
      ['dedication', 0, 0.22, 0.052],
      ['name', 0, 0.045, 0.12],
      ['message', 0, -0.135, 0.06],
    ],
    photos: [],
    motif: [0, -0.295],
    artwork: [
      {
        path: '/shapes/motifs/1_208_05.svg',
        point: [-0.34, 0.27],
        size: 0.125,
        color: '#d8b56c',
        flipX: false,
      },
      {
        path: '/shapes/motifs/1_208_05.svg',
        point: [0.34, 0.27],
        size: 0.125,
        color: '#d8b56c',
        flipX: true,
      },
      {
        path: '/shapes/motifs/1_011_01.svg',
        point: [0, -0.295],
        size: 0.065,
        color: '#d8b56c',
      },
    ],
    lettering: {
      font: 'Garamond',
      color: '#d8b56c',
      fieldFonts: { message: 'Lucida Calligraphy' },
    },
    sampleText: {
      dedication: 'IN GRATEFUL DEDICATION TO',
      name: 'Alex Morgan',
      message: 'For a lifetime of kindness and service',
    },
  },
  {
    id: 'photo-plaque',
    name: 'Photo Plaque',
    detail: 'Ceramic portrait framed with cast roses',
    preview: 'bronze-photo',
    lines: [
      ['tribute', 0, 0.29, 0.064],
      ['name', 0, -0.145, 0.105],
      ['dates', 0, -0.265, 0.062],
    ],
    photos: [[0, 0.08]],
    motif: [-0.3, 0.08],
    artwork: [
      {
        path: '/shapes/motifs/flowerrose_02.svg',
        point: [-0.3, 0.08],
        size: 0.18,
        color: '#d8b56c',
        flipX: false,
      },
      {
        path: '/shapes/motifs/flowerrose_02.svg',
        point: [0.3, 0.08],
        size: 0.18,
        color: '#d8b56c',
        flipX: true,
      },
    ],
    lettering: {
      font: 'Garamond',
      color: '#d8b56c',
      fieldFonts: { tribute: 'Lucida Calligraphy' },
    },
    sampleText: {
      tribute: 'In Loving Memory',
      name: 'Alex Morgan',
      dates: '1941 – 2024',
    },
  },
  {
    id: 'companion-plaque',
    name: 'Companion Plaque',
    detail: 'Paired inscriptions for two loved ones',
    preview: 'bronze-companion',
    lines: [
      ['family', 0, 0.27, 0.11],
      ['name', -0.24, 0.015, 0.09],
      ['secondName', 0.24, 0.015, 0.09],
      ['dates', -0.24, -0.105, 0.058],
      ['secondDates', 0.24, -0.105, 0.058],
      ['epitaph', 0, -0.275, 0.062],
    ],
    photos: [
      [-0.24, 0.16],
      [0.24, 0.16],
    ],
    motif: [0, -0.04],
    artwork: [
      {
        path: '/shapes/motifs/1_011_01.svg',
        point: [0, 0.15],
        size: 0.062,
        color: '#d8b56c',
      },
      {
        path: '/shapes/motifs/rose_002.svg',
        point: [0, -0.04],
        size: 0.11,
        color: '#d8b56c',
      },
    ],
    lettering: {
      font: 'Garamond',
      color: '#d8b56c',
      fieldFonts: { epitaph: 'Lucida Calligraphy' },
    },
    sampleText: {
      family: 'MORGAN',
      name: 'Alex',
      secondName: 'Jamie',
      dates: '1941 – 2024',
      secondDates: '1943 – 2025',
      epitaph: 'Together Forever',
    },
  },
  {
    id: 'floral-plaque',
    name: 'Dove & Floral',
    detail: 'Peaceful dove with bronze floral spray',
    preview: 'bronze-floral',
    lines: [
      ['tribute', 0, 0.09, 0.064],
      ['name', 0, -0.03, 0.11],
      ['dates', 0, -0.145, 0.06],
    ],
    photos: [],
    motif: [0, 0.26],
    artwork: [
      {
        path: '/shapes/motifs/dove_004.svg',
        point: [0, 0.26],
        size: 0.17,
        color: '#d8b56c',
      },
      {
        path: '/shapes/motifs/flower_001.svg',
        point: [0, -0.285],
        size: 0.14,
        color: '#d8b56c',
      },
    ],
    lettering: {
      font: 'Garamond',
      color: '#d8b56c',
      fieldFonts: { tribute: 'Lucida Calligraphy' },
    },
    sampleText: {
      tribute: 'In Loving Memory',
      name: 'Alex Morgan',
      dates: '1941 – 2024',
    },
  },
];

function getPlaqueTemplates(productId?: string | null): DesignTemplate[] {
  if (productId === '5') return bronzePlaqueTemplates;
  const prefix =
    plaquePreviewPrefixes[productId as keyof typeof plaquePreviewPrefixes];
  if (!prefix) return plaqueTemplates;

  return bronzePlaqueTemplates.map((template) => {
    const preview = plaquePreviews[template.id];
    if (!preview) return template;

    const palette =
      prefix === 'granite-plaque'
        ? { text: '#eeeeee', motif: '#eeeeee' }
        : prefix === 'colour-plaque'
          ? { text: '#302822', motif: '#862f46' }
          : prefix === 'traditional-plaque'
            ? template.id === 'companion-plaque' ||
              template.id === 'floral-plaque'
              ? { text: '#f2f2f2', motif: '#f2f2f2' }
              : { text: '#d8b058', motif: '#d8b058' }
            : prefix === 'yag-plaque'
              ? { text: '#1e1e1e', motif: '#1e1e1e' }
              : { text: '#d8b56c', motif: '#d8b56c' };

    const detail = template.detail
      ?.replace(
        /bronze/gi,
        prefix === 'granite-plaque'
          ? 'laser-etched'
          : prefix === 'colour-plaque'
            ? 'full-colour'
            : prefix === 'traditional-plaque'
              ? 'gilded'
              : 'lasered',
      )
      .replace(
        /cast roses/gi,
        prefix === 'granite-plaque'
          ? 'etched roses'
          : prefix === 'colour-plaque'
            ? 'burgundy roses'
            : 'carved roses',
      );

    const mapped: DesignTemplate = {
      ...template,
      detail,
      lettering: template.lettering
        ? { ...template.lettering, color: palette.text }
        : { font: 'Garamond', color: palette.text },
      artwork: template.artwork?.map((motif) => ({
        ...motif,
        color: palette.motif,
      })),
    };

    if (prefix === 'yag-plaque') {
      return preview === 'photo'
        ? mapped
        : { ...mapped, preview: `${prefix}-${preview}` };
    }

    return { ...mapped, preview: `${prefix}-${preview}` };
  });
}

const gildedTemplates: DesignTemplate[] = extraLaserTemplates.map(
  (template) => ({
    ...template,
    detail:
      template.id === 'eternal-roses'
        ? 'A pair of gilded roses'
        : template.detail,
    lettering: { font: 'Garamond', ...template.lettering, color: '#d8b058' },
    artwork: template.artwork?.map((item) => ({ ...item, color: '#d8b058' })),
  }),
);

function decorate(
  template: DesignTemplate,
  color: string,
  ink = color,
): DesignTemplate {
  return {
    ...template,
    lettering: { font: 'Garamond', ...template.lettering, color },
    artwork: template.artwork?.map((item) => ({ ...item, color: ink })),
  };
}

const extraPlaques = (id: string) => {
  const [text, ink] =
    id === '32'
      ? ['#302822', '#862f46']
      : id === '52'
        ? ['#1e1e1e']
        : id === '5'
          ? ['#d8b56c']
          : id === '34'
            ? ['#d8b058']
            : ['#eeeeee'];
  const choices = extraLaserTemplates.map((t) => decorate(t, text, ink));
  if (id === '52') {
    // No image addition on YAG. Keep the two engraved motifs without a portrait.
    const lineLayout = choices[0].lines;
    choices.push({
      ...choices[0],
      id: 'rose-border',
      name: 'Rose Border',
      lines: choices[0].lines.filter(([field]) => field !== 'epitaph'),
      detail: 'A pair of roses below the inscription',
      artwork: choices[0].artwork
        ?.slice(0, 2)
        .map((a) => ({ ...a, point: [a.point[0] * 1.3, -0.23] as Point })),
    });
    return choices.map((t) =>
      !t.photos.length
        ? t
        : {
            ...t,
            id: t.id === 'angel' ? 'engraved-angel' : 'paired-doves',
            name: t.id === 'angel' ? 'Guardian Angel' : 'Paired Doves',
            detail: 'Engraved tribute',
            lines: lineLayout,
            photos: [],
            artwork: t.artwork?.map((a) => ({
              ...a,
              point: [a.point[0], 0.26] as Point,
            })),
          },
    );
  }
  return choices;
};

const petNames: Record<string, string> = {
  'one-person': 'Paw Print',
  'two-people': 'Together Always',
  family: 'Two Companions',
  'photo-tribute': 'Pet Portrait',
  'floral-tribute': 'Dove & Flowers',
};
const petSamples = {
  name: 'Charlie',
  secondName: 'Bella',
  family: 'Best Friends',
  tribute: 'In Loving Memory',
  dates: '2011 – 2024',
  secondDates: '2013 – 2025',
  epitaph: 'Forever in our hearts',
};
function petTemplate(t: DesignTemplate): DesignTemplate {
  return {
    ...t,
    name: petNames[t.id] ?? t.name,
    detail:
      t.id === 'one-person'
        ? 'A paw print above the name'
        : t.id === 'family'
          ? 'Two names and dates'
          : t.id === 'two-people'
            ? 'Side-by-side portraits'
            : t.detail,
    sampleText: petSamples,
    artwork: t.artwork?.map((a) =>
      a.path.includes('cross_')
        ? { ...a, path: '/shapes/motifs/paw_001.svg' }
        : a,
    ),
  };
}

// [horizontal scale, vertical scale, vertical offset] relative to the face.
const studioFit: Record<string, [number, number, number]> = {
  triangle: [0.52, 0.61, -0.13],
  heart: [0.72, 0.62, 0.045],
  pet_heart: [0.72, 0.62, 0.045],
  pet_paw: [0.62, 0.45, -0.17],
  pet_bone: [0.78, 0.57, 0],
  cat_bowl: [0.64, 0.64, 0],
  pet_bowl_outline: [0.64, 0.64, 0],
  oval: [0.83, 0.84, 0],
  oval_vertical: [0.83, 0.84, 0],
  oval_horizontal: [0.83, 0.84, 0],
  circle: [0.83, 0.84, 0],
  gable: [0.94, 0.84, -0.055],
  peak: [0.94, 0.84, -0.055],
  curved_gable: [0.94, 0.84, -0.055],
  half_round: [0.94, 0.84, -0.055],
};
function fitStudio(t: DesignTemplate, shape?: string): DesignTemplate {
  if (!shape || !studioFit[shape]) return t;
  const [sx, sy, offset] = studioFit[shape];
  const pos = ([x, y]: Point): Point => [x * sx, y * sy + offset];
  const scale = Math.min(sx, sy);
  return {
    ...t,
    lines: t.lines.map(([k, x, y, size]) => [k, ...pos([x, y]), size * scale]),
    photos: t.photos.map(pos),
    motif: pos(t.motif),
    artwork: t.artwork?.map((a) => ({
      ...a,
      point: pos(a.point),
      size: a.size * scale,
    })),
  };
}

const laserLayouts = [...laserHeadstoneTemplates, ...extraLaserTemplates];

// The Polish double monument has two 36%-wide tablets on either side of a recessed panel.
// Preserve template field IDs so switching layouts keeps the customer's own inscriptions.
function polishLayout(t: DesignTemplate): DesignTemplate {
  const paired = t.lines.some(([key]) => key === 'secondName');
  const left = -0.302,
    right = 0.302;
  if (paired) {
    const lines: Placement[] = t.lines.map(([field]) => {
      switch (field) {
        case 'name':
          return [field, left, -0.038, 0.085];
        case 'dates':
          return [field, left, -0.145, 0.048];
        case 'secondName':
          return [field, right, -0.038, 0.085];
        case 'secondDates':
          return [field, right, -0.145, 0.048];
        case 'tribute':
          return [field, left, 0.255, 0.047];
        case 'epitaph':
          return [field, right, 0.255, 0.047];
        default:
          return [field, left, 0.17, 0.09];
      }
    });
    return {
      ...t,
      lines,
      photos: t.photos.map((_, i) => [i ? right : left, 0.115]),
      artwork: t.artwork?.map((a, i) => ({
        ...a,
        point: [i ? right : left, t.photos.length ? -0.245 : i ? 0.15 : -0.25],
        size: Math.min(a.size, 0.11),
      })),
    };
  }
  return {
    ...t,
    lines: t.lines.map(([field, , y, size]) => [
      field,
      left,
      y * 0.74,
      size * 0.76,
    ]),
    photos: t.photos.map(([, y]) => [left, y * 0.74]),
    artwork: t.artwork?.map((a) => ({
      ...a,
      point: [right + a.point[0] * 0.32, a.point[1] * 0.72],
      size: a.size * 0.8,
    })),
  };
}

function productTemplates(
  isPlaque: boolean,
  id?: string | null,
  shapeUrl?: string | null,
): DesignTemplate[] {
  switch (id) {
    case '22':
      return laserLayouts;
    case '4': {
      const layouts = laserLayouts.map((t) => fitLaserTemplate(t, shapeUrl));
      const shape = laserShapeName(shapeUrl);
      if (shape === 'Heart')
        return [roseGardenPremium, roseGardenHeart, ...layouts];
      if (shape === 'Serpentine')
        return [stillWaters, wingsOfPeace, ...layouts];
      return layouts;
    }
    case '124':
      return [...traditionalHeadstoneTemplates, ...gildedTemplates].map((t) =>
        fitLaserTemplate(t, shapeUrl),
      );
    case '100':
      return [...getLaserTemplates('laser-monument'), ...extraLaserTemplates];
    case '103':
      return [...getTraditionalMonumentTemplates(), ...gildedTemplates].map(
        polishLayout,
      );
    case '101':
      return [...getTraditionalMonumentTemplates(), ...gildedTemplates];
    case STAINLESS_LIGHT_REFLECTIVE_PRODUCT_ID:
      return getStainlessTemplates('light-reflective');
    case STAINLESS_LIGHT_TRANSMITTING_PRODUCT_ID:
      return getStainlessTemplates('light-transmitting');
    case '2350':
      return laserLayouts.map((t) => decorate(t, '#263947', '#714453'));
  }
  if (isPet(id)) return laserLayouts.map(petTemplate);
  if (!isPlaque) return memorialTemplates;
  return [
    ...getPlaqueTemplates(id),
    ...(id && studioProducts[id] ? extraPlaques(id) : []),
  ];
}

export function getDesignTemplates(
  isPlaque: boolean,
  supportsPhotos: boolean,
  productId?: string | null,
  shapeUrl?: string | null,
  includeAllLayouts = false,
) {
  const layouts = productTemplates(isPlaque, productId, shapeUrl);
  // The gallery only has renders for the original silhouettes. The editor
  // can fit any of these layouts to the shape selected after the template.
  const templates =
    includeAllLayouts && productId === '4'
      ? [
          ...[roseGardenPremium, roseGardenHeart, stillWaters, wingsOfPeace]
            .filter(
              (candidate) =>
                !layouts.some((layout) => layout.id === candidate.id),
            )
            .map((layout) => fitLaserTemplate(layout, shapeUrl)),
          ...layouts,
        ]
      : layouts;
  const shape = productId ? studioShape(productId, shapeUrl) : undefined;
  const fitted = shape ? templates.map((t) => fitStudio(t, shape)) : templates;
  if (shape === 'twin-gable')
    for (const [index, template] of fitted.entries()) {
      fitted[index] = {
        ...template,
        photos:
          template.photos.length === 2
            ? template.photos.map(([, y]): Point => [0, y])
            : template.photos,
        lines: template.lines.map(
          ([field, x, y, size]): Placement => [
            field,
            ['name', 'dates', 'secondName', 'secondDates'].includes(field)
              ? 0
              : x,
            y,
            size,
          ],
        ),
      };
    }
  if (supportsPhotos) return fitted;

  return fitted
    .filter(
      ({ id }) =>
        !['photo-plaque', 'photo-tribute', 'portrait-doves', 'angel'].includes(
          id,
        ),
    )
    .map((template) => ({
      ...template,
      photos: [],
      ...(template.id === 'one-person' && !template.preview
        ? {
            lines: [
              ['tribute', 0, 0.23, 0.055],
              ['name', 0, 0.04, 0.088],
              ['dates', 0, -0.12, 0.052],
            ] as Placement[],
          }
        : {}),
    }));
}

const templateLine = (id: string) => {
  const match = /^template:([^:]+):([^:]+):/.exec(id);
  const field = match?.[2] as Field | undefined;
  return match && field && Object.hasOwn(fields, field)
    ? { templateId: match[1], field }
    : null;
};

const photoSlotIndex = (id: string) => {
  const match = /^template-photo-(\d+)-/.exec(id);
  return match ? Number(match[1]) : null;
};

export function getAvailableTemplatePhotoSlots(
  lines: Line[],
  catalog: HeadstoneState['catalog'],
  images: HeadstoneState['selectedImages'],
  shapeUrl?: string | null,
  side?: 'left' | 'right',
) {
  if (!catalog?.product.additions?.some(({ type }) => type === 'image'))
    return [];

  const id = lines
    .map((line) => templateLine(line.id))
    .find(Boolean)?.templateId;
  const template = getDesignTemplates(
    catalog.product.type === 'plaque',
    true,
    catalog.product.id,
    shapeUrl,
    true,
  ).find((item) => item.id === id);
  return (template?.photos ?? [])
    .map((point, index) => ({ point, index }))
    .filter(
      ({ index }) => !side || (side === 'right' ? index === 1 : index === 0),
    )
    .filter(
      ({ index }) =>
        !images.some(
          (image) =>
            (image.target ?? 'headstone') === 'headstone' &&
            photoSlotIndex(image.id) === index,
        ),
    );
}

export function previewTemplateLine(field: Field) {
  return fields[field];
}

export const templateMotifPath = motifPath;

export function applyDesignerTemplate(template: DesignTemplate) {
  const state = useHeadstoneStore.getState();
  const { widthMm, heightMm } = state;
  const font = getDefaultInscriptionFont(state.productId, state.catalog);
  const color = normalizeThreeColorValue(
    state.catalog?.product.defaultColor ?? '#c99d44',
  );
  const twin = state.construction?.id === 'twin-gable';
  const matched = new Map<Field, Line>();
  const extras: Line[] = [];

  for (const line of state.inscriptions) {
    if (
      twin &&
      state.construction?.rightItems?.includes('text:' + line.id) &&
      !line.id.includes(':second')
    ) {
      extras.push(line);
      continue;
    }
    const field = templateLine(line.id)?.field;
    if (
      field &&
      template.lines.some(([key]) => key === field) &&
      !matched.has(field)
    ) {
      matched.set(field, line);
    } else if (
      !field ||
      ![
        fields[field],
        ...(isPet(state.productId)
          ? [(petSamples as Partial<Record<Field, string>>)[field]]
          : []),
        traditionalTemplates.find(
          ({ id }) => id === templateLine(line.id)?.templateId,
        )?.sampleText?.[field],
        traditionalHeadstoneTemplates.find(
          ({ id }) => id === templateLine(line.id)?.templateId,
        )?.sampleText?.[field],
        [roseGardenHeart, stillWaters, wingsOfPeace, ...laserLayouts].find(
          ({ id }) => id === templateLine(line.id)?.templateId,
        )?.sampleText?.[field],
        bronzePlaqueTemplates.find(
          ({ id }) => id === templateLine(line.id)?.templateId,
        )?.sampleText?.[field],
      ].includes(line.text)
    ) {
      extras.push(line);
    }
  }

  const layer = getNextDesignLayer(state);
  const lines = template.lines.map(([field, x, y, size], index): Line => {
    const existing = matched.get(field);
    return {
      id: `template:${template.id}:${field}:${crypto.randomUUID()}`,
      text: existing?.text ?? template.sampleText?.[field] ?? fields[field],
      font:
        template.lettering?.fieldFonts?.[field] ??
        template.lettering?.font ??
        existing?.font ??
        font,
      color: template.lettering?.color ?? existing?.color ?? color,
      sizeMm: Math.max(5, Math.min(heightMm, widthMm) * size),
      rotationDeg: 0,
      textAlign: 'center',
      target: 'headstone',
      coordinateSpace: 'mm-center',
      xPos: x * widthMm,
      yPos: y * heightMm,
      baseWidthMm: widthMm,
      baseHeightMm: heightMm,
      ref: createRef<Group>(),
      layer: existing?.layer ?? layer + index,
    };
  });

  // Keep uploaded images and move only photos explicitly assigned to template slots.
  const selectedImages = state.selectedImages
    .filter(
      (image) =>
        !(
          image.id.startsWith('template-etching-') &&
          (image.imageUrl.startsWith('/jpg/backgrounds/forever/') ||
            image.imageUrl.startsWith('/additions/'))
        ),
    )
    .map((image) => {
      if ((image.target ?? 'headstone') !== 'headstone') return image;
      const slot = photoSlotIndex(image.id);
      const point = slot === null ? undefined : template.photos[slot];
      return point
        ? { ...image, xPos: point[0] * widthMm, yPos: point[1] * heightMm }
        : image;
    });

  for (const [index, item] of (template.laserLayers ?? []).entries()) {
    const dimensions = laserDimensions(item, widthMm, heightMm);
    selectedImages.push({
      id: 'template-etching-' + crypto.randomUUID(),
      typeId: 21,
      typeName: item.name,
      imageUrl: item.src,
      ...dimensions,
      croppedAspectRatio: dimensions.widthMm / dimensions.heightMm,
      laserEffect: item.effect,
      laserIntensity: item.intensity,
      colorMode: 'bw',
      rotationZ: 0,
      target: 'headstone',
      coordinateSpace: 'mm-center',
      layer: layer + lines.length + index,
    });
  }

  const generatedMotifs = template.artwork?.map(
    ({ path, point, size, color, flipX, rotationZ }, index) => ({
      motif: {
        id: `template-motif-${crypto.randomUUID()}`,
        svgPath: path,
        color,
      },
      offset: {
        xPos: point[0] * widthMm,
        yPos: point[1] * heightMm,
        heightMm: size * Math.min(widthMm, heightMm),
        scale: 1,
        rotationZ: rotationZ ?? 0,
        target: 'headstone' as const,
        coordinateSpace: 'mm-center' as const,
        flipX: flipX ?? false,
        flipY: false,
        baseWidthMm: widthMm,
        baseHeightMm: heightMm,
        layer:
          layer + lines.length + (template.laserLayers?.length ?? 0) + index,
      },
    }),
  );
  const isCustomMotif = (id: string) => !id.startsWith('template-motif-');

  useHeadstoneStore.setState({
    inscriptions: [...lines, ...extras],
    selectedImages,
    ...(generatedMotifs && {
      selectedMotifs: [
        ...state.selectedMotifs.filter(({ id }) => isCustomMotif(id)),
        ...generatedMotifs.map(({ motif }) => motif),
      ],
      motifOffsets: {
        ...Object.fromEntries(
          Object.entries(state.motifOffsets).filter(([id]) =>
            isCustomMotif(id),
          ),
        ),
        ...Object.fromEntries(
          generatedMotifs.map(({ motif, offset }) => [motif.id, offset]),
        ),
      },
    }),
    activePanel: null,
    activeInscriptionText: '',
    selectedInscriptionId: null,
    selectedImageId: null,
    templatePhotoSlot: null,
    selectedMotifId: null,
    selectedAdditionId: null,
    selectedEmblemId: null,
    editingObject: 'headstone',
    selected: null,
  });
  if (
    template.laserLayers ||
    state.selectedImages.length !== selectedImages.length
  )
    void state.calculateImageCost();
  state.calculateInscriptionCost();

  if (generatedMotifs) state.calculateMotifCost();
  else if (!state.selectedMotifs.length) {
    state.addMotif(motifPath);
    const id = useHeadstoneStore.getState().selectedMotifId;
    if (id) {
      state.setMotifOffset(id, {
        xPos: template.motif[0] * widthMm,
        yPos: template.motif[1] * heightMm,
        heightMm: Math.min(widthMm, heightMm) * 0.14,
        coordinateSpace: 'mm-center',
      });
    }
    useHeadstoneStore.setState({ selectedMotifId: null, activePanel: null });
  }
}
