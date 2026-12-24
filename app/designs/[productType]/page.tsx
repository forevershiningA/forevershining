import { SITE_URL } from '#/lib/site-url';
import { Metadata } from 'next';
import Image from 'next/image';
import { getDesignThumbnail } from '#/lib/design-studio-images';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import MobileNavToggle from '#/components/shared/MobileNavToggle';
import ServerDesignsTreeNav from '#/components/designs/ServerDesignsTreeNav';
import { ThemeToggle } from '#/components/theme/ThemeToggle';
import HomeFooter from '#/app/_ui/HomeFooter';
import {
  getCategoryDescription,
  getCategoryTitle,
  getProductSeoInfo,
  getSeoReadyDesigns,
  getListedCategoryGroups,
  INDEXABLE_PRODUCT_SLUGS,
} from '#/lib/design-seo';

interface ProductPageProps {
  params: Promise<{ productType: string }>;
}

// Enable ISR - revalidate every 24 hours
export const revalidate = 86400;

export function generateStaticParams() {
  const productSlugs = new Set(
    getSeoReadyDesigns()
      .map((design) => design.productSlug)
      .filter((productSlug) => INDEXABLE_PRODUCT_SLUGS.has(productSlug)),
  );

  return [...productSlugs].map((productType) => ({ productType }));
}

export const dynamicParams = true;

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { productType: productSlug } = await params;

  const productInfo = getProductSeoInfo(productSlug);
  const designs = getSeoReadyDesigns().filter(
    (design) => design.productSlug === productSlug,
  );

  // Get unique categories
  const categories = getListedCategoryGroups(designs).map(
    ([category]) => category,
  );
  const categoryCount = categories.length;
  const designCount = designs.length;

  // Build title
  const title = `${productInfo.name} Designs | Forever Shining`;

  // Build concise description (~140-155 chars)
  const description = `Explore ${designCount.toLocaleString('en-US')} ${productInfo.shortName.toLowerCase()} designs across ${categoryCount} memorial themes. Personalize inscriptions, motifs and photos in 3D.`;

  // Build canonical URL
  const baseUrl = SITE_URL;
  const canonicalUrl = `${baseUrl}/designs/${productSlug}`;
  const previewImage = designs[0]
    ? `/screenshots/v2026-3d/${designs[0].id}.png`
    : '/backgrounds/tree-2916763_1920.webp';

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: { 'x-default': canonicalUrl, 'en-US': canonicalUrl },
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'Forever Shining',
      locale: 'en_US',
      type: 'website',
      images: [
        { url: previewImage, alt: `${productInfo.name} designs preview` },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [previewImage],
    },
    robots: INDEXABLE_PRODUCT_SLUGS.has(productSlug)
      ? undefined
      : { index: false, follow: true },
  };
}

export default async function ProductTypePage({ params }: ProductPageProps) {
  const { productType: productSlug } = await params;
  const productInfo = getProductSeoInfo(productSlug);
  const productDesigns = getSeoReadyDesigns().filter(
    (design) => design.productSlug === productSlug,
  );

  if (!productDesigns.length) {
    notFound();
  }

  const categoryGroups = getListedCategoryGroups(productDesigns);

  const baseUrl = SITE_URL;
  const canonicalUrl = `${baseUrl}/designs/${productSlug}`;
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${canonicalUrl}#collection`,
        url: canonicalUrl,
        name: `${productInfo.name} Designs`,
        description: productInfo.description,
        isPartOf: { '@id': `${baseUrl}#website` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Memorial Designs',
            item: `${baseUrl}/designs`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: productInfo.name,
            item: canonicalUrl,
          },
        ],
      },
      {
        '@type': 'ItemList',
        '@id': `${canonicalUrl}#itemlist`,
        name: `${productInfo.name} Categories`,
        numberOfItems: categoryGroups.length,
        itemListElement: categoryGroups.map(([catSlug, designs], index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: getCategoryTitle(catSlug),
          url: `${baseUrl}/designs/${productSlug}/${catSlug}`,
          ...(designs[0]
            ? { image: `${baseUrl}/screenshots/v2026-3d/${designs[0].id}.png` }
            : {}),
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <a
        href="#main-content"
        className="fixed top-4 left-4 z-[10001] -translate-y-24 rounded-md bg-[#cfac6c] px-4 py-2 font-semibold text-slate-950 transition-transform focus:translate-y-0"
      >
        Skip to main content
      </a>
      <MobileNavToggle desktopSidebar>
        <ServerDesignsTreeNav maxDesignLinksPerCategory={0} />
      </MobileNavToggle>

      <main
        id="main-content"
        className="day:bg-[#f8f6f0] day:text-[#1d1a17] min-h-screen overflow-y-auto bg-[#0d0c0b] text-white md:ml-[400px]"
      >
        <div className="container mx-auto max-w-7xl px-4 pt-14 pb-16 md:px-8 md:py-12">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 md:mb-8">
            <nav
              className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#756c62]"
              aria-label="Breadcrumb"
            >
              <Link
                href="/"
                className="day:hover:text-[#1d1a17] transition-colors hover:text-[#cfac6c]"
              >
                Home
              </Link>
              <ChevronRightIcon
                className="h-3.5 w-3.5 text-[#a89d8d]"
                aria-hidden="true"
              />
              <Link
                href="/designs"
                className="day:hover:text-[#1d1a17] transition-colors hover:text-[#cfac6c]"
              >
                Memorial Designs
              </Link>
              <ChevronRightIcon
                className="h-3.5 w-3.5 text-[#a89d8d]"
                aria-hidden="true"
              />
              <span
                aria-current="page"
                className="day:text-[#1d1a17] font-medium text-[#c0b39f]"
              >
                {productInfo.name}
              </span>
            </nav>
            <ThemeToggle inline />
          </div>

          <header className="mb-10 max-w-4xl md:mb-12">
            <div className="flex flex-col items-start gap-4 md:gap-6">
              <span className="day:border-[#d0c2ad] day:bg-[#e8e0d1] day:text-[#74551d] inline-flex items-center gap-1.5 rounded-full border border-[#cfac6c]/40 bg-[#cfac6c]/10 px-3.5 py-1 text-xs font-semibold tracking-wider text-[#e6cb8b] uppercase">
                Browse by Memorial Theme
              </span>
              <h1 className="day:text-[#1d1a17] font-serif text-3xl leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-5xl">
                {productInfo.name} Designs
              </h1>
            </div>
            <p className="day:text-[#5c544a] mt-4 max-w-3xl text-base leading-relaxed text-[#c3bbb0] sm:text-lg">
              {productInfo.description} Browse by memorial theme, then
              personalize a design with names, dates, verses, motifs and photos.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
              <p className="day:text-[#756c62] text-xs text-white/60">
                {productDesigns.length.toLocaleString()} total designs ·{' '}
                {categoryGroups.length} featured categories
              </p>
              <Link
                href="/select-product"
                prefetch={false}
                className="day:text-[#74551d] day:hover:text-[#1d1a17] text-xs font-semibold text-[#e6cb8b] underline underline-offset-4 transition-colors hover:text-white"
              >
                Or start from scratch in 3D →
              </Link>
              {productSlug === 'traditional-headstone' && (
                <Link
                  className="day:text-[#74551d] day:hover:text-[#1d1a17] text-xs font-medium text-[#e6cb8b] underline underline-offset-4 transition-colors hover:text-white"
                  href="/designs/traditional-headstone/serpentine-top"
                >
                  Compare serpentine top headstone designs →
                </Link>
              )}
              {productSlug === 'laser-etched-headstone' && (
                <Link
                  className="day:text-[#74551d] day:hover:text-[#1d1a17] text-xs font-medium text-[#e6cb8b] underline underline-offset-4 transition-colors hover:text-white"
                  href="/designs/laser-etched-headstone/butterfly-memorial"
                >
                  Compare butterfly headstone designs →
                </Link>
              )}
            </div>
          </header>

          <section aria-labelledby="product-categories-heading">
            <div className="mb-6">
              <span className="day:text-[#8a651f] text-xs font-semibold tracking-widest text-[#cfac6c] uppercase">
                Curated Themes
              </span>
              <h2
                id="product-categories-heading"
                className="day:text-[#1d1a17] mt-1 font-serif text-2xl font-normal text-white sm:text-3xl"
              >
                Browse {productInfo.shortName} Themes
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {categoryGroups.map(([category, designs], index) => {
                const preview = designs[0];
                return (
                  <Link
                    key={category}
                    href={`/designs/${productSlug}/${category}`}
                    className="group day:border-[#e4ddd2] day:bg-white day:shadow-sm day:hover:shadow-md flex h-full flex-col overflow-hidden rounded-sm border border-white/10 bg-[#141311] transition-all duration-300 hover:border-[#cfac6c]/60"
                  >
                    <div className="day:border-[#e8e2d7] day:bg-[#f6f3ed] relative aspect-[4/3] overflow-hidden border-b border-white/10 bg-[#0e0d0c]">
                      <Image
                        src={getDesignThumbnail(preview.id)}
                        alt={`${getCategoryTitle(category)} ${productInfo.shortName} preview`}
                        fill
                        priority={index < 3}
                        className="object-contain p-4 transition-transform duration-500 ease-out group-hover:scale-105"
                        sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="day:text-[#1d1a17] day:group-hover:text-[#8a651f] font-serif text-xl font-normal text-white transition-colors group-hover:text-[#f0d89f]">
                        {getCategoryTitle(category)}
                      </h3>
                      <p className="day:text-[#625a51] mt-2 mb-4 text-sm leading-relaxed text-white/70">
                        {getCategoryDescription(category)}
                      </p>
                      <div className="day:border-[#ebe4da] mt-auto flex items-center justify-between border-t border-white/10 pt-4 text-xs">
                        <span className="day:text-[#756c62] text-white/50">
                          {designs.length.toLocaleString()} designs
                        </span>
                        <span className="day:text-[#8a651f] inline-flex items-center font-semibold tracking-wider text-[#cfac6c] uppercase transition-transform group-hover:translate-x-1">
                          View Designs
                          <ChevronRightIcon
                            className="ml-1 h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          <section
            aria-labelledby="product-guides-heading"
            className="day:border-[#e4ddd2] day:bg-white/80 mt-12 max-w-4xl rounded-sm border border-white/10 bg-[#141311]/80 p-6 backdrop-blur-sm sm:p-8"
          >
            <h2
              id="product-guides-heading"
              className="day:text-[#1d1a17] mb-2 font-serif text-xl font-normal text-white sm:text-2xl"
            >
              Planning your {productInfo.name.toLowerCase()}
            </h2>
            <p className="day:text-[#5c544a] mb-5 text-sm leading-relaxed text-[#c3bbb0]">
              Not sure where to start? Read our step-by-step memorial guides or
              open the 3D studio to explore shapes, stone colors, and live
              pricing.
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
              <Link
                href="/designs/guide/buying-guide"
                className="day:text-[#74551d] day:hover:text-[#1d1a17] font-medium text-[#e6cb8b] underline underline-offset-4 transition-colors hover:text-white"
              >
                Memorial Buying Guide
              </Link>
              <Link
                href="/designs/guide/pricing"
                className="day:text-[#74551d] day:hover:text-[#1d1a17] font-medium text-[#e6cb8b] underline underline-offset-4 transition-colors hover:text-white"
              >
                Pricing Guide
              </Link>
              <Link
                href="/memorials/cemetery-requirements"
                className="day:text-[#74551d] day:hover:text-[#1d1a17] font-medium text-[#e6cb8b] underline underline-offset-4 transition-colors hover:text-white"
              >
                Cemetery Regulations
              </Link>
              <Link
                href="/designs"
                className="day:text-[#74551d] day:hover:text-[#1d1a17] font-medium text-[#e6cb8b] underline underline-offset-4 transition-colors hover:text-white"
              >
                All Memorial Designs
              </Link>
            </div>
          </section>
        </div>
      </main>
      <div className="md:ml-[400px]">
        <HomeFooter />
      </div>
    </>
  );
}
