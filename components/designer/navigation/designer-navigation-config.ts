import {
  ArrowsPointingOutIcon,
  CloudArrowUpIcon,
  CircleStackIcon,
  CubeIcon,
  CurrencyDollarIcon,
  DocumentTextIcon,
  PhotoIcon,
  PlusCircleIcon,
  RectangleStackIcon,
  ShieldCheckIcon,
  SparklesIcon,
  Squares2X2Icon,
  SwatchIcon,
  UserCircleIcon,
  ViewfinderCircleIcon,
} from '@heroicons/react/24/outline';

export const menuGroups = [
  {
    label: 'Setup',
    items: [
      { slug: 'select-product', name: 'Product', icon: CubeIcon },
      { slug: 'select-shape', name: 'Shape', icon: Squares2X2Icon },
      { slug: 'select-template', name: 'Template', icon: RectangleStackIcon },
      {
        slug: 'select-border',
        name: 'Border',
        icon: RectangleStackIcon,
        requiresBorder: true,
      },
      { slug: 'select-material', name: 'Material', icon: SwatchIcon },
      { slug: 'select-size', name: 'Size', icon: ArrowsPointingOutIcon },
      {
        slug: 'select-fastening',
        name: 'Fastening Type',
        icon: RectangleStackIcon,
        requiresBronzePlaque: true,
      },
      {
        slug: 'corners',
        name: 'Corners',
        icon: ViewfinderCircleIcon,
        requiresSSPlaque: true,
      },
      {
        slug: 'holes',
        name: 'Holes',
        icon: CircleStackIcon,
        requiresSSPlaque: true,
      },
    ],
  },
  {
    label: 'Design',
    items: [
      { slug: 'inscriptions', name: 'Inscriptions', icon: DocumentTextIcon },
      { slug: 'select-images', name: 'Images', icon: PhotoIcon },
      {
        slug: 'select-additions',
        name: 'Additions',
        icon: PlusCircleIcon,
        hiddenForPlaque: true,
      },
      {
        slug: 'select-emblems',
        name: 'Emblems',
        icon: ShieldCheckIcon,
        requiresBronzePlaque: true,
      },
      { slug: 'select-motifs', name: 'Motifs', icon: SparklesIcon },
    ],
  },
  {
    label: 'Account',
    items: [{ slug: 'my-account', name: 'My Account', icon: UserCircleIcon }],
  },
];

export const saveDesignAction = {
  slug: 'save-design',
  name: 'Save Design',
  icon: CloudArrowUpIcon,
};
export const checkPriceAction = {
  slug: 'check-price',
  name: 'Check Price',
  icon: CurrencyDollarIcon,
};
export const menuItems = [
  ...menuGroups.flatMap((group) => group.items),
  saveDesignAction,
  checkPriceAction,
];

export const expandableMenuSectionSlugs = new Set([
  'inscriptions',
  'select-additions',
  'select-motifs',
]);

export const guidedQuickNavLabels: Record<string, string> = {
  'select-product': 'Product',
  'select-shape': 'Shape',
  'select-template': 'Template',
  'select-material': 'Material',
  'select-size': 'Size',
  inscriptions: 'Inscriptions',
  'select-motifs': 'Motifs',
  'select-additions': 'Additions',
  'select-images': 'Images',
  'check-price': 'Check Price',
  'save-design': 'Save Design',
};

export const fullscreenPanelSlugs = new Set([
  'select-size',
  'select-shape',
  'select-material',
  'select-border',
  'select-fastening',
  'inscriptions',
  'select-images',
  'select-additions',
  'select-emblems',
  'select-motifs',
]);

export const stainlessSteelHeadstoneProductIds = new Set(['1', '23']);

interface MenuItemVisibilityOptions {
  hasConstruction?: boolean;
  productId: string | null;
  productLaser: string | undefined;
  isPlaque: boolean;
  hasBorder: boolean;
  isStainlessSteelHeadstone: boolean;
  shouldHideMaterialStep: boolean;
}

interface MenuItemVisibilityMetadata {
  slug: string;
  requiresBronzePlaque?: boolean;
  hiddenForPlaque?: boolean;
  requiresSSPlaque?: boolean;
}

export function isMenuItemVisible(
  item: MenuItemVisibilityMetadata,
  {
    productId,
    productLaser,
    hasConstruction,
    isPlaque,
    hasBorder,
    isStainlessSteelHeadstone,
    shouldHideMaterialStep,
  }: MenuItemVisibilityOptions,
) {
  if (item.slug === 'select-material' && shouldHideMaterialStep) return false;
  if (item.slug === 'select-border' && (!isPlaque || !hasBorder)) return false;
  if (
    item.slug === 'select-additions' &&
    ((productLaser === '1' && !(productId === '100' && hasConstruction)) ||
      isStainlessSteelHeadstone)
  )
    return false;
  if (item.requiresBronzePlaque && productId !== '5') return false;
  if (item.hiddenForPlaque && isPlaque) return false;
  if (item.requiresSSPlaque && productId !== '52') return false;
  return true;
}

export function getMaterialMenuLabel({
  canSelectStainlessGraniteBaseMaterial,
  productId,
  isUrn,
  defaultLabel,
}: {
  canSelectStainlessGraniteBaseMaterial: boolean;
  productId: string | null;
  isUrn: boolean;
  defaultLabel: string;
}) {
  if (canSelectStainlessGraniteBaseMaterial) return 'Material';
  if (productId === '5' || productId === '32' || isUrn) return 'Background';
  return defaultLabel;
}

export function getGuidedStepSlugs(shouldHideMaterialStep: boolean) {
  const steps = ['select-product', 'select-shape', 'select-template'];
  if (!shouldHideMaterialStep) steps.push('select-material');
  return steps;
}
