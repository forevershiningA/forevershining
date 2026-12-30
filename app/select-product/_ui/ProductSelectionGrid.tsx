'use client';

import { useState } from 'react';
import GalleryCarousel from '#/components/designer/GalleryCarousel';
import Link from 'next/link';
import { architecturalMonument } from '#/lib/architectural-monuments';
import StudioProductImage from '#/components/StudioProductImage';
import { useRouter } from 'next/navigation';
import { CheckIcon } from '@heroicons/react/24/outline';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { Product } from '#/lib/db';
import type { ProductPriceSample } from '#/lib/types/pricing';
import { getDesignerSetupHref } from '#/lib/designer-product-routes';
import { clearLocalDesignDraft } from '#/lib/use-local-design-draft';
import { orderProductsForDisplay } from '#/lib/product-display-order';
import { formatDimensionPair } from '#/lib/unit-system';
import { useUnitSystem } from '#/lib/use-unit-system';
import { formatAudPrice } from '#/lib/currency';
import { useCurrency } from '#/lib/use-currency';
import DesignerGalleryHeader, {
  galleryCard,
} from '#/components/designer/DesignerGalleryHeader';

type ProductCategory = {
  id: string;
  name: string;
  description: string;
  icon: string;
};

const productCategories: ProductCategory[] = [
  {
    id: 'headstones',
    name: 'Headstones',
    description: 'Traditional upright memorial markers',
    icon: '',
  },
  {
    id: 'plaques',
    name: 'Plaques',
    description: 'Flat memorial markers and wall plaques',
    icon: '',
  },
  {
    id: 'monuments',
    name: 'Full Monuments',
    description: 'Complete memorial structures',
    icon: '',
  },
  {
    id: 'architectural',
    name: 'Architectural Monuments',
    description: 'Single and companion monuments with custom stonework',
    icon: '',
  },
  {
    id: 'urns',
    name: 'Urns',
    description: 'Memorial urns and cremation vessels',
    icon: '',
  },
  {
    id: 'pet-memorials',
    name: 'Pet Memorials',
    description: 'Pet headstones, plaques and rocks',
    icon: '',
  },
];

const productSummaries: Record<string, { name?: string; description: string }> =
  {
    '5': {
      description: 'Cast bronze with raised lettering and memorial motifs.',
    },
    '8': {
      description: 'A compact granite pet headstone with laser-etched details.',
    },
    '9': {
      description:
        'A granite pet plaque with laser-etched portraits and lettering.',
    },
    '135': {
      description:
        'A pet memorial rock with laser-etched portraits and lettering.',
    },
    '30': {
      name: 'Laser-etched Black Granite Plaque',
      description: 'Black granite with laser-etched portraits and lettering.',
    },
    '32': {
      description: 'Full-colour portraits and artwork on a memorial plaque.',
    },
    '34': { description: 'Engraved lettering and motifs on natural stone.' },
    '52': {
      description: 'Stainless steel with laser-marked lettering and artwork.',
    },
    '100': {
      description: 'A complete granite memorial with laser-etched details.',
    },
    '101': {
      description:
        'A complete stone memorial with engraved lettering and motifs.',
    },
    '103': {
      description: 'A traditional Polish-style full memorial in natural stone.',
    },
    '2350': { description: 'Stainless steel urn with vitreous enamel inlay.' },
    '4': {
      name: 'Laser-etched Granite',
      description:
        'Black granite with detailed portraits, lettering and artwork.',
    },
    '124': {
      name: 'Traditional Engraved',
      description:
        'Engraved lettering and motifs on granite, marble or sandstone.',
    },
    '22': {
      name: 'Mini Headstone',
      description:
        'A compact black granite memorial with laser-etched details.',
    },
    '1': {
      name: 'Light-transmitting Steel',
      description: 'Cut-through lettering with glass-backed motif options.',
    },
    '23': {
      name: 'Light-reflective Steel',
      description:
        'Polished stainless steel with reflective lettering and motifs.',
    },
  };

type ProductGridProps = {
  products: Product[];
  priceMap: Record<string, ProductPriceSample | undefined>;
  descriptionMap: Record<string, string | undefined>;
};

export default function ProductSelectionGrid({
  products,
  priceMap,
  descriptionMap,
}: ProductGridProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [loadingProductId, setLoadingProductId] = useState<string | null>(null);
  const router = useRouter();
  const unitSystem = useUnitSystem();
  const { currency, rates } = useCurrency();
  const setProductId = useHeadstoneStore((s) => s.setProductId);
  const currentProductId = useHeadstoneStore(
    (s) => s.construction?.id ?? s.productId,
  );

  const handleProductSelect = async (product: Product) => {
    if (loadingProductId) return;
    const model = architecturalMonument(product.id);
    if (model) {
      router.push(model.href);
      return;
    }

    setLoadingProductId(product.id);
    try {
      useHeadstoneStore.getState().resetDesign();
      await clearLocalDesignDraft().catch((error: unknown) =>
        console.error('Unable to clear the local design draft', error),
      );
      await setProductId(product.id);
      router.push(getDesignerSetupHref(product.id));
    } finally {
      setLoadingProductId(null);
    }
  };

  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      selectedCategory === 'all' || product.category === selectedCategory;
    return matchesCategory;
  });

  const groupedProducts = productCategories
    .map((group) => {
      const groupProducts = filteredProducts.filter(
        (product) => product.category === group.id,
      );

      return { ...group, products: orderProductsForDisplay(groupProducts) };
    })
    .filter((group) => group.products.length > 0);

  return (
    <div className="day:bg-[#f7f4ee] min-h-screen bg-[#0c0b0a]">
      {/* Studio Header Section — unified with Select Shape & Select Template */}
      <DesignerGalleryHeader
        title="Select Product"
        productName="Memorial designer"
        description="Choose a memorial to design in 3D."
      />

      {/* Category Filter Bar */}
      <div className="pt-4">
        <div className="relative mx-auto max-w-7xl px-4 md:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSelectedCategory('all')}
              aria-pressed={selectedCategory === 'all'}
              className={`min-h-9 shrink-0 snap-start rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide transition-all duration-200 md:text-sm ${
                selectedCategory === 'all'
                  ? 'day:border-[#9a742f] day:bg-[#9a742f] day:text-white border-[#c49a45] bg-[#c49a45] text-[#121110] shadow-sm'
                  : 'day:border-[#d6cebf] day:bg-[#eee8dc]/70 day:text-[#5a5248] day:hover:border-[#9a742f]/50 day:hover:bg-[#e7e0d2] day:hover:text-[#1a1714] border-white/15 bg-white/[0.04] text-white/75 hover:border-[#c49a45]/50 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <span>All Products</span>
              <span
                className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                  selectedCategory === 'all'
                    ? 'day:bg-white/20 day:text-white bg-black/20 text-[#121110]'
                    : 'day:bg-[#dfd7ca] day:text-[#6a6156] bg-white/10 text-white/60'
                }`}
              >
                {products.length}
              </span>
            </button>
            {productCategories.map((category) => {
              const count = products.filter(
                (product) => product.category === category.id,
              ).length;
              const isSelected = selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategory(category.id)}
                  aria-pressed={isSelected}
                  className={`min-h-9 shrink-0 snap-start rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide transition-all duration-200 md:text-sm ${
                    isSelected
                      ? 'day:border-[#9a742f] day:bg-[#9a742f] day:text-white border-[#c49a45] bg-[#c49a45] text-[#121110] shadow-sm'
                      : 'day:border-[#d6cebf] day:bg-[#eee8dc]/70 day:text-[#5a5248] day:hover:border-[#9a742f]/50 day:hover:bg-[#e7e0d2] day:hover:text-[#1a1714] border-white/15 bg-white/[0.04] text-white/75 hover:border-[#c49a45]/50 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  <span>{category.name}</span>
                  <span
                    className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                      isSelected
                        ? 'day:bg-white/20 day:text-white bg-black/20 text-[#121110]'
                        : 'day:bg-[#dfd7ca] day:text-[#6a6156] bg-white/10 text-white/60'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div className="mx-auto max-w-7xl px-4 pt-4 pb-24 md:px-6 lg:px-8">
        {filteredProducts.length === 0 ? (
          <div className="py-20 text-center">
            <h3 className="day:text-[#1a1714] font-serif text-xl font-normal text-white">
              No products found
            </h3>
            <p className="day:text-[#786e61] mt-2 text-sm text-stone-400">
              Try adjusting your category selection
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-6">
              {groupedProducts.map((group) => (
                <GalleryCarousel
                  items="products"
                  key={group.id}
                  label={group.name}
                >
                  {group.products.map((product) => {
                    const priceRange = priceMap[product.id];

                    const model = architecturalMonument(product.id);
                    const summary = model ?? productSummaries[product.id];
                    const description =
                      summary?.description ??
                      descriptionMap[product.id] ??
                      'Fully customizable memorial with premium materials and finishes.';
                    const displayName = summary?.name ?? product.name;
                    const isSelected = currentProductId === product.id;

                    return (
                      <button
                        key={product.id}
                        onClick={() => handleProductSelect(product)}
                        disabled={loadingProductId !== null}
                        aria-label={`Select ${displayName}`}
                        aria-describedby={`product-price-${product.id}`}
                        aria-pressed={isSelected}
                        className={
                          galleryCard(isSelected) +
                          ' cursor-pointer snap-start text-left focus-visible:outline-2 focus-visible:outline-[#9a742f] disabled:cursor-wait disabled:opacity-70'
                        }
                      >
                        {/* Product Image Stage */}
                        <div className="day:bg-gradient-to-b day:from-[#f7f4ec] day:to-[#eee7d8] relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-b from-[#1c1a17] to-[#141210]">
                          {isSelected && (
                            <span
                              className="day:bg-[#856325] day:text-white absolute top-2.5 right-2.5 z-10 flex size-6 items-center justify-center rounded-full bg-[#c49a45] text-[#121110] shadow-sm"
                              aria-label="Selected product"
                            >
                              <CheckIcon
                                className="size-3.5 stroke-[2.5]"
                                aria-hidden="true"
                              />
                            </span>
                          )}
                          <StudioProductImage
                            id={product.id}
                            fallback={
                              model?.image ?? `/webp/products/${product.image}`
                            }
                            alt={displayName}
                            sizes="(min-width: 1360px) 25vw, (min-width: 1024px) 45vw, (min-width: 608px) 50vw, 100vw"
                          />
                        </div>

                        {/* Product Details */}
                        <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
                          <div>
                            <h3 className="day:text-[#1a1714] day:group-hover:text-[#78541c] font-serif text-base leading-tight font-normal text-white transition-colors group-hover:text-[#f0d89f] sm:text-xl">
                              {displayName}
                            </h3>
                            <p className="day:text-[#5a5248] mt-1 hidden text-sm text-stone-300 sm:block">
                              {description}
                            </p>
                          </div>

                          {/* Pricing & Dimensions */}
                          <div
                            id={`product-price-${product.id}`}
                            className="day:border-[#eee7da] mt-auto border-t border-white/8 pt-2"
                          >
                            {priceRange ? (
                              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                                <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                                  <span className="day:text-[#655c50] text-xs text-white/70">
                                    From
                                  </span>
                                  <span className="day:text-[#1a1714] block text-lg font-semibold tracking-tight text-white md:text-xl">
                                    {formatAudPrice(
                                      priceRange.price,
                                      currency,
                                      rates,
                                      0,
                                    )}
                                  </span>
                                </div>
                                <span
                                  title="Example size"
                                  className="day:text-[#655c50] text-xs text-white/70"
                                >
                                  <span className="sr-only">Example size </span>
                                  <span>
                                    {formatDimensionPair(
                                      priceRange.width,
                                      priceRange.height,
                                      unitSystem,
                                    )}
                                  </span>
                                </span>
                              </div>
                            ) : (
                              <p className="day:text-[#786e61] text-xs text-white/50">
                                Select product to configure size and live
                                pricing
                              </p>
                            )}
                          </div>

                          {loadingProductId === product.id && (
                            <span role="status">Loading...</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </GalleryCarousel>
              ))}
            </div>
            {/* Bottom Studio Guidance */}
            <div className="day:border-[#dfd7ca] day:bg-white day:shadow-sm mt-14 rounded-2xl border border-white/10 bg-[#161412] p-6 text-center md:p-8">
              <h3 className="day:text-[#1a1714] font-serif text-xl font-normal text-white md:text-2xl">
                Need help choosing the right memorial type?
              </h3>
              <p className="day:text-[#5a5248] mx-auto mt-2 max-w-xl text-xs leading-relaxed text-stone-300 md:text-sm">
                Our design specialists are available to guide you through
                cemetery regulations, material longevity, and custom
                inscriptions.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/contact"
                  className="day:border-[#9a742f] day:bg-[#856325] day:text-white day:hover:bg-[#856325] inline-flex items-center gap-2 rounded-lg border border-[#c49a45] bg-[#c49a45] px-4 py-2 text-xs font-semibold text-[#121110] transition-colors hover:bg-[#d5ad55] md:text-sm"
                >
                  Consult a Specialist
                </Link>
                <Link
                  href="/memorials/headstones"
                  className="day:border-[#d6cebf] day:bg-[#f7f4ee] day:text-[#5a5248] day:hover:bg-[#eee8dc] day:hover:text-[#1a1714] inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/[0.08] md:text-sm"
                >
                  Explore Product Catalog
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
