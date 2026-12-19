import {
  getPublishedDesigns,
  getPublishedPreviewIds,
  INDEXABLE_PRODUCT_SLUGS,
} from './design-publication';
export { INDEXABLE_PRODUCT_SLUGS } from './design-publication';
import {
  DESIGN_CATEGORIES,
  type DesignCategory,
  type SavedDesignMetadata,
} from '#/lib/saved-designs-data';

export const MIN_INDEXABLE_CATEGORY_DESIGNS = 5;

// Categories with clicks in the June 7–September 6, 2026 GSC export.
// Keep the product eligibility check: retired products are not revived here.
const SEARCH_VALIDATED_CATEGORIES = new Set([
  'stainless-steel-plaque/teacher-memorial',
  'laser-etched-headstone/nurse-memorial',
  'bronze-plaque/dove-memorial',
  'laser-etched-headstone/teacher-memorial',
  'traditional-headstone/psalm-23-memorial',
  'traditional-headstone/dove-memorial',
  'traditional-headstone/doctor-memorial',
  'laser-etched-headstone/dove-memorial',
  'mini-headstone/maori-memorial',
  'laser-monument/butterfly-memorial',
  'bronze-plaque/jewish-memorial',
]);

type ProductSeoInfo = {
  name: string;
  shortName: string;
  kind: 'headstone' | 'plaque' | 'monument' | 'memorial';
  finish: string;
  description: string;
};

type CategorySeoCopy = { description: string; intro: string; points: string[] };

const categorySeoCopy: Record<string, CategorySeoCopy> = {
  'teacher-memorial': {
    description:
      'Teacher memorial plaque and headstone layouts for remembering an educator, colleague or mentor.',
    intro:
      'Start with the wording that matters most: the teacher’s name, years of service and a short tribute from pupils or colleagues. Compare the space needed for a dedication before choosing a decorative motif or portrait.',
    points: [
      'For a school or garden dedication, confirm the mounting location and available plaque dimensions before personalising.',
      'Keep a longer message separate from the name so both remain easy to read at the intended viewing distance.',
      'Check names, dates and any school emblem permissions before approving the final proof.',
    ],
  },
  'butterfly-memorial': {
    description:
      'Butterfly headstone and plaque designs for granite memorials, photo etching and engraved remembrance layouts.',
    intro:
      'Compare butterfly headstone designs by the placement of the wings, the space around the inscription and the balance with any portrait. A single butterfly can leave more room for wording; paired butterflies can frame a name or photograph. Check the selected product’s engraving options before choosing fine detail.',
    points: [
      'Butterfly motifs can be placed beside portraits, above inscriptions or as paired corner details.',
      'Laser-etched black granite works well for detailed butterfly artwork and fine wing texture.',
      'Traditional engraved designs keep the butterfly detail simpler for cemetery-ready readability.',
    ],
  },
  'floral-memorial': {
    description:
      'Flower headstone engraving designs with roses, sprays and botanical details for granite memorials and plaques.',
    intro:
      'Compare roses, flower sprays and botanical borders by how much inscription space they leave. Corner flowers can suit a longer verse, while a side spray can frame a portrait. Review the design at the intended memorial size so small petals and lettering do not compete for space.',
    points: [
      'Rose and flower sprays are useful for corners, side panels and gentle inscription framing.',
      'Laser etching supports detailed petals and shaded floral artwork on polished black granite.',
      'Engraved floral layouts keep the wording prominent while adding a traditional decorative accent.',
    ],
  },
  'dove-memorial': {
    description:
      'Dove headstone engraving and memorial plaque designs with peaceful bird motifs, scripture and remembrance wording.',
    intro:
      'Compare a single dove, paired birds and dove motifs combined with scripture or flowers. Look at the direction of the bird and its position relative to the name: artwork above the inscription creates a different balance from a small corner motif. Leave enough space for the full wording before adding further symbols.',
    points: [
      'Dove motifs pair well with crosses, clouds, open sky artwork and short memorial verses.',
      'Bird engraving can be kept minimal for traditional stone or more detailed for laser-etched granite.',
      'These layouts leave clear space for readable names, dates and family wording.',
    ],
  },
  'pet-memorial': {
    description:
      'Pet memorial headstone and plaque designs for dogs, cats and companion animals, including horse memorial layouts.',
    intro:
      'Compare pet memorial layouts for dogs, cats and horses by the image you want to preserve. A horse silhouette or landscape needs different space from a close portrait of a dog or cat. Start with the name and short tribute, then check how the image fits the available memorial dimensions.',
    points: [
      'Photo-led layouts are useful when the pet portrait is the main remembrance detail.',
      'Horse memorial designs can use landscape, pasture or silhouette artwork alongside the inscription.',
      'Compact pet plaques and mini headstones keep the wording readable in smaller cemetery or garden spaces.',
    ],
  },
};

const productSeoInfo: Record<string, ProductSeoInfo> = {
  'laser-etched-headstone': {
    name: 'Laser-Etched Black Granite Headstone',
    shortName: 'Laser-Etched Headstone',
    kind: 'headstone',
    finish: 'laser-etched black granite',
    description:
      'Photo-realistic laser engraving on polished black granite for portraits, landscapes, verses and detailed memorial artwork.',
  },
  'traditional-headstone': {
    name: 'Traditional Engraved Headstone',
    shortName: 'Traditional Headstone',
    kind: 'headstone',
    finish: 'traditional engraved granite',
    description:
      'Timeless granite memorials with sandblasted inscriptions, hand-painted lettering and classic cemetery proportions.',
  },
  'bronze-plaque': {
    name: 'Bronze Memorial Plaque',
    shortName: 'Bronze Plaque',
    kind: 'plaque',
    finish: 'cast bronze',
    description:
      'Cast bronze memorial plaques with durable lettering, decorative borders and long-lasting cemetery-grade finishes.',
  },
  'traditional-plaque': {
    name: 'Traditional Engraved Plaque',
    shortName: 'Traditional Plaque',
    kind: 'plaque',
    finish: 'traditional engraved stone',
    description:
      'Classic engraved plaques for cremation niches, memorial walls, gardens and compact cemetery markers.',
  },
  'laser-colour-plaque': {
    name: 'Laser Color Memorial Plaque',
    shortName: 'Laser Color Plaque',
    kind: 'plaque',
    finish: 'color laser-etched',
    description:
      'Color memorial plaques for photo-led tributes, custom artwork and compact personalized memorial layouts.',
  },
  'stainless-steel-plaque': {
    name: 'Stainless Steel Memorial Plaque',
    shortName: 'Stainless Steel Plaque',
    kind: 'plaque',
    finish: 'stainless steel',
    description:
      'Modern stainless steel memorial plaques with clean lettering, reflective finishes and durable outdoor presentation.',
  },
  'mini-headstone': {
    name: 'Mini Headstone',
    shortName: 'Mini Headstone',
    kind: 'headstone',
    finish: 'compact black granite',
    description:
      'Small-format headstone designs for garden memorials, cremation memorials and compact remembrance spaces.',
  },
  'full-colour-plaque': {
    name: 'Full Color Memorial Plaque',
    shortName: 'Full Color Plaque',
    kind: 'plaque',
    finish: 'full color',
    description:
      'Full color memorial plaque designs for image-rich, highly personalized tribute plaques.',
  },
  'traditional-monument': {
    name: 'Traditional Monument',
    shortName: 'Traditional Monument',
    kind: 'monument',
    finish: 'traditional engraved granite',
    description:
      'Full monument layouts with traditional engraving, bases, ledgers and larger cemetery memorial proportions.',
  },
  'laser-monument': {
    name: 'Laser-Etched Monument',
    shortName: 'Laser Monument',
    kind: 'monument',
    finish: 'laser-etched granite',
    description:
      'Full monument designs with laser-etched granite panels, detailed imagery and personalized inscription layouts.',
  },
  pets: {
    name: 'Pet Memorial',
    shortName: 'Pet Memorial',
    kind: 'memorial',
    finish: 'pet memorial',
    description:
      'Pet memorial designs for dogs, cats and companion animals with photos, motifs and personal wording.',
  },
};

export function getProductSeoInfo(productSlug: string): ProductSeoInfo {
  return (
    productSeoInfo[productSlug] ?? {
      name: formatSlug(productSlug),
      shortName: formatSlug(productSlug),
      kind: 'memorial',
      finish: 'custom memorial',
      description:
        'Custom memorial designs with personalized inscriptions, motifs and live preview.',
    }
  );
}

export function formatSlug(slug: string): string {
  return slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function getCategoryTitle(category: string): string {
  if (category === 'serpentine-top') return 'Serpentine Top';
  return (
    DESIGN_CATEGORIES[category as DesignCategory]?.name ?? formatSlug(category)
  );
}

export function getCategoryDescription(category: string): string {
  if (category === 'serpentine-top')
    return 'Compare engraved granite headstones with a curved serpentine top. Explore floral, religious and portrait layouts to see how the lettering fits beneath the curve.';
  return (
    categorySeoCopy[category]?.description ??
    DESIGN_CATEGORIES[category as DesignCategory]?.description ??
    `Memorial designs for ${getCategoryTitle(category).toLowerCase()} tributes.`
  );
}

export function getCategorySeoCopy(
  category: string,
): CategorySeoCopy | undefined {
  return categorySeoCopy[category];
}

export function getScreenshotIds(): Set<string> {
  return getPublishedPreviewIds();
}

export function getSeoReadyDesigns(): SavedDesignMetadata[] {
  return getPublishedDesigns();
}

export function groupDesignsByProduct(designs: SavedDesignMetadata[]) {
  const groups = new Map<string, SavedDesignMetadata[]>();
  for (const design of designs) {
    const group = groups.get(design.productSlug) ?? [];
    group.push(design);
    groups.set(design.productSlug, group);
  }

  return Array.from(groups.entries()).sort((a, b) => b[1].length - a[1].length);
}

export function groupDesignsByCategory(designs: SavedDesignMetadata[]) {
  const groups = new Map<string, SavedDesignMetadata[]>();
  for (const design of designs) {
    const group = groups.get(design.category) ?? [];
    group.push(design);
    groups.set(design.category, group);
  }

  return Array.from(groups.entries()).sort((a, b) => b[1].length - a[1].length);
}

export function getListedCategoryGroups(designs: SavedDesignMetadata[]) {
  return groupDesignsByCategory(designs).filter(([, group]) =>
    isIndexableCategoryDesignSet(group),
  );
}

export function isIndexableCategoryDesignSet(designs: SavedDesignMetadata[]) {
  const first = designs[0];
  if (!first || !INDEXABLE_PRODUCT_SLUGS.has(first.productSlug)) return false;
  return (
    designs.length >= MIN_INDEXABLE_CATEGORY_DESIGNS ||
    SEARCH_VALIDATED_CATEGORIES.has(`${first.productSlug}/${first.category}`)
  );
}
