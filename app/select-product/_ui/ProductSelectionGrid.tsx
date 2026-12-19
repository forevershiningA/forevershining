'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { getProductCardImage } from '#/lib/product-card-image';
import { useRouter } from 'next/navigation';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
} from '@heroicons/react/24/outline';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { Product } from '#/lib/db';
import type { ProductPriceSample } from '#/lib/types/pricing';
import { getDesignerProductSlug } from '#/lib/designer-product-routes';
import { clearLocalDesignDraft } from '#/lib/use-local-design-draft';
import { orderProductsForDisplay } from '#/lib/product-display-order';
import { formatDimensionPair } from '#/lib/unit-system';
import { useUnitSystem } from '#/lib/use-unit-system';
import { formatAudPrice } from '#/lib/currency';
import { useCurrency } from '#/lib/use-currency';
import DesignerGalleryHeader from '#/components/designer/DesignerGalleryHeader';

type ProductCategory = {
  id: string;
  name: string;
  description: string;
  icon: string;
};

const productCategories: ProductCategory[] = [
  {
    id: 'plaques',
    name: 'Plaques',
    description: 'Flat memorial markers and wall plaques',
    icon: '',
  },
  {
    id: 'headstones',
    name: 'Headstones',
    description: 'Traditional upright memorial markers',
    icon: '',
  },
  {
    id: 'monuments',
    name: 'Full Monuments',
    description: 'Complete memorial structures',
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

const productGroups: ProductCategory[] = [
  ...productCategories.filter((category) => category.id === 'plaques'),
  ...productCategories.filter((category) => category.id === 'headstones'),
  ...productCategories.filter((category) => category.id === 'monuments'),
  ...productCategories.filter((category) => category.id === 'urns'),
  ...productCategories.filter((category) => category.id === 'pet-memorials'),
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

const PRODUCT_MATERIAL_TAGS: Record<string, string> = {
  '5': 'Cast Bronze',
  '4': 'Laser-Etched Granite',
  '124': 'Traditional Engraved Stone',
  '22': 'Compact Granite',
  '1': 'Light-Transmitting Steel',
  '23': 'Mirror-Polished Steel',
  '30': 'Black Granite',
  '32': 'Full-Colour Enamel',
  '34': 'Engraved Natural Stone',
  '52': 'Marine-Grade Steel',
  '100': 'Complete Granite Monument',
  '101': 'Traditional Stone Monument',
  '103': 'Classic Memorial Structure',
  '2350': 'Vitreous Enamel & Steel',
  '8': 'Granite Pet Headstone',
  '9': 'Granite Pet Plaque',
  '135': 'Natural Pet Rock',
};

type ProductGridProps = {
  products: Product[];
  priceMap: Record<string, ProductPriceSample | undefined>;
  descriptionMap: Record<string, string | undefined>;
};

function ProductCarousel({
  children,
  label,
  heading,
}: {
  children: ReactNode;
  label: string;
  heading?: ReactNode;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollBack, setCanScrollBack] = useState(false);
  const [canScrollForward, setCanScrollForward] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const update = () => {
      setCanScrollBack(track.scrollLeft > 1);
      setCanScrollForward(
        track.scrollLeft + track.clientWidth < track.scrollWidth - 1,
      );
    };
    const observer = new ResizeObserver(update);
    observer.observe(track);
    track.addEventListener('scroll', update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      track.removeEventListener('scroll', update);
    };
  }, [children]);

  const scroll = (direction: number) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({
      left:
        direction *
        (window.innerWidth < 768
          ? (track.firstElementChild?.getBoundingClientRect().width ??
              track.clientWidth) + 12
          : track.clientWidth + 20),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  };

  return (
    <div>
      {(heading || canScrollBack || canScrollForward) && (
        <div className="mb-3 flex items-end justify-between gap-4">
          <div className="min-w-0 flex-1">{heading}</div>
          {(canScrollBack || canScrollForward) && (
            <div className="flex shrink-0 items-center gap-1.5 pb-0.5">
              {[-1, 1].map((direction) => (
                <button
                  key={direction}
                  type="button"
                  aria-label={`${direction === -1 ? 'Previous' : 'Next'} products in ${label}`}
                  disabled={
                    direction === -1 ? !canScrollBack : !canScrollForward
                  }
                  onClick={() => scroll(direction)}
                  className="day:border-[#d6cebf] day:bg-white day:text-[#3f3830] day:hover:border-[#9a742f] day:hover:bg-[#9a742f]/10 day:hover:text-[#9a742f] flex size-8 items-center justify-center rounded-lg border border-white/20 bg-white/[0.04] text-white/85 transition-all hover:border-[#c49a45] hover:bg-[#c49a45]/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a742f] disabled:cursor-not-allowed disabled:opacity-25"
                >
                  {direction === -1 ? (
                    <ArrowLeftIcon className="size-4" />
                  ) : (
                    <ArrowRightIcon className="size-4" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="relative">
        <div
          ref={trackRef}
          role="region"
          aria-label={`${label} products`}
          tabIndex={0}
          className="grid snap-x snap-mandatory auto-cols-[84%] grid-flow-col items-stretch gap-3.5 overflow-x-auto overscroll-x-contain p-1 pb-2 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-[#9a742f] md:auto-cols-[100%] md:gap-4 @min-[38rem]/products:auto-cols-[calc((100%-16px)/2)] @min-[60rem]/products:auto-cols-[calc((100%-48px)/4)] [&::-webkit-scrollbar]:hidden"
        >
          {children}
        </div>
        {canScrollForward && (
          <div
            aria-hidden="true"
            className="day:from-[#f7f4ee]/85 pointer-events-none absolute inset-y-0 right-0 hidden w-8 bg-gradient-to-l from-[#0c0b0a]/75 to-transparent md:block"
          />
        )}
      </div>
    </div>
  );
}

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
  const currentProductId = useHeadstoneStore((s) => s.productId);

  const handleProductSelect = async (product: Product) => {
    if (loadingProductId) return;

    setLoadingProductId(product.id);
    try {
      useHeadstoneStore.getState().resetDesign();
      await clearLocalDesignDraft().catch((error: unknown) =>
        console.error('Unable to clear the local design draft', error),
      );
      await setProductId(product.id);
      const productSlug = getDesignerProductSlug(product.id);
      router.push(
        productSlug ? `/${productSlug}/select-shape` : '/select-shape',
      );
    } finally {
      setLoadingProductId(null);
    }
  };

  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      selectedCategory === 'all' || product.category === selectedCategory;
    return matchesCategory;
  });

  const groupedProducts = productGroups
    .map((group) => {
      const groupProducts = filteredProducts.filter(
        (product) => product.category === group.id,
      );

      return { ...group, products: orderProductsForDisplay(groupProducts) };
    })
    .filter((group) => group.products.length > 0);

  return (
    <div className="day:bg-[#f7f4ee] @container/products min-h-screen bg-[#0c0b0a]">
      {/* Studio Header Section — unified with Select Shape & Select Template */}
      <DesignerGalleryHeader
        title="Select Product"
        productName={`${products.length} memorials`}
        description="Select a memorial type to begin customizing shape, size, inscriptions, and finishes in 3D."
      />

      {/* Category Filter Bar */}
      <div className="day:border-[#dfd7ca] day:bg-[#f7f4ee]/95 sticky top-0 z-20 border-b border-white/10 bg-[#121110]/95 backdrop-blur-md">
        <div className="relative mx-auto max-w-7xl px-4 py-2 md:px-6 md:py-2.5 lg:px-8">
          <div className="-mx-4 flex snap-x items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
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
      <div className="mx-auto max-w-7xl px-4 pt-4 pb-24 md:px-6 md:pt-5 lg:px-8">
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
            <div className="grid gap-10">
              {groupedProducts.map((group) => (
                <section
                  key={group.id}
                  aria-labelledby={
                    selectedCategory === 'all'
                      ? `product-group-${group.id}`
                      : undefined
                  }
                  aria-label={
                    selectedCategory === 'all' ? undefined : group.name
                  }
                >
                  <ProductCarousel
                    label={group.name}
                    heading={
                      selectedCategory === 'all' && (
                        <div>
                          <h2
                            id={`product-group-${group.id}`}
                            className="day:text-[#1a1714] font-serif text-xl font-normal tracking-tight text-white md:text-2xl"
                          >
                            {group.name}
                            <span className="day:text-[#9a742f] ml-2.5 font-sans text-xs font-semibold tracking-wider text-[#c49a45] uppercase">
                              {group.products.length}{' '}
                              {group.products.length === 1
                                ? 'option'
                                : 'options'}
                            </span>
                          </h2>
                          <p className="day:text-[#6a6156] mt-0.5 text-xs text-white/65 md:text-sm">
                            {group.description}
                          </p>
                        </div>
                      )
                    }
                  >
                    {group.products.map((product) => {
                      const priceRange = priceMap[product.id];
                      const studioImage = getProductCardImage(product.id);
                      const summary = productSummaries[product.id];
                      const description =
                        summary?.description ??
                        descriptionMap[product.id] ??
                        'Fully customizable memorial with premium materials and finishes.';
                      const materialTag = PRODUCT_MATERIAL_TAGS[product.id];
                      const displayName = summary?.name ?? product.name;
                      const isSelected = currentProductId === product.id;

                      return (
                        <button
                          key={product.id}
                          onClick={() => handleProductSelect(product)}
                          disabled={loadingProductId !== null}
                          aria-label={`Select ${displayName}`}
                          aria-pressed={isSelected}
                          className={`group relative flex h-full min-w-0 cursor-pointer snap-start flex-col overflow-hidden rounded-xl border text-left transition-all duration-250 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9a742f] disabled:cursor-wait disabled:opacity-70 ${
                            isSelected
                              ? 'day:border-[#9a742f] day:bg-white day:shadow-[0_8px_20px_rgba(154,116,47,0.14)] day:ring-1 day:ring-[#9a742f] border-[#c49a45] bg-[#161412] ring-1 ring-[#c49a45]'
                              : 'day:border-[#dfd7ca] day:bg-white day:hover:border-[#9a742f] day:hover:shadow-[0_10px_24px_rgba(40,30,20,0.09)] border-white/10 bg-[#161412] hover:border-[#c49a45]/70 hover:shadow-lg'
                          }`}
                        >
                          {/* Product Image Stage */}
                          <div className="day:bg-gradient-to-b day:from-[#f7f4ec] day:to-[#eee7d8] relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-b from-[#1c1a17] to-[#141210]">
                            {isSelected && (
                              <span
                                className="day:bg-[#9a742f] day:text-white absolute top-2.5 right-2.5 z-10 flex size-6 items-center justify-center rounded-full bg-[#c49a45] text-[#121110] shadow-sm"
                                aria-label="Selected product"
                              >
                                <CheckIcon
                                  className="size-3.5 stroke-[2.5]"
                                  aria-hidden="true"
                                />
                              </span>
                            )}
                            <Image
                              src={
                                studioImage ?? `/webp/products/${product.image}`
                              }
                              alt={displayName}
                              fill
                              className={`${studioImage ? 'object-cover' : 'object-contain p-4'} transition-transform duration-500 ease-out will-change-transform group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100`}
                              sizes="(min-width: 1360px) 25vw, (min-width: 1024px) 45vw, (min-width: 608px) 50vw, 100vw"
                            />
                          </div>

                          {/* Product Details */}
                          <div className="flex flex-1 flex-col gap-2 p-3.5 md:p-4">
                            <div>
                              {materialTag && (
                                <span className="day:text-[#8f6a24] mb-1 block text-[10px] font-semibold tracking-[0.12em] text-[#c49a45] uppercase">
                                  {materialTag}
                                </span>
                              )}
                              <h3 className="day:text-[#1a1714] day:group-hover:text-[#9a742f] font-serif text-base leading-snug font-normal text-white transition-colors group-hover:text-[#f0d89f] md:text-lg">
                                {displayName}
                              </h3>
                              <p className="day:text-[#5a5248] mt-1 line-clamp-2 text-xs leading-relaxed text-stone-300">
                                {description}
                              </p>
                            </div>

                            {/* Pricing & Dimensions */}
                            <div className="day:border-[#eee7da] mt-auto border-t border-white/8 pt-2.5">
                              {priceRange ? (
                                <div className="flex items-baseline justify-between gap-2">
                                  <div>
                                    <span className="day:text-[#786e61] text-[10px] tracking-wider text-white/50 uppercase">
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
                                  <span className="day:text-[#786e61] text-right text-[10px] leading-tight text-white/50">
                                    Example size
                                    <span className="day:text-[#5a5248] block font-medium text-white/70">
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

                            {/* CTA Button */}
                            <div className="pt-1">
                              <span className="day:border-[#9a742f]/40 day:bg-[#f7f4ee] day:text-[#78541c] day:group-hover:border-[#9a742f] day:group-hover:bg-[#9a742f] day:group-hover:text-white inline-flex min-h-9 w-full items-center justify-between gap-2 rounded-lg border border-[#c49a45]/50 bg-transparent px-3 py-1.5 text-xs font-semibold text-[#f0d89f] transition-all duration-200 group-hover:border-[#c49a45] group-hover:bg-[#c49a45] group-hover:text-[#121110]">
                                <span>
                                  {loadingProductId === product.id
                                    ? 'Loading 3D Studio…'
                                    : 'Configure in 3D'}
                                </span>
                                <ArrowRightIcon className="size-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </ProductCarousel>
                </section>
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
                  className="day:border-[#9a742f] day:bg-[#9a742f] day:text-white day:hover:bg-[#856325] inline-flex items-center gap-2 rounded-lg border border-[#c49a45] bg-[#c49a45] px-4 py-2 text-xs font-semibold text-[#121110] transition-colors hover:bg-[#d5ad55] md:text-sm"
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
