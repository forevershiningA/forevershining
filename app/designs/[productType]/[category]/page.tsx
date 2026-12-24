import { SITE_URL } from '#/lib/site-url';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import CategoryReturnFocus from '#/components/designs/CategoryReturnFocus';
import CategoryDesignGrid, {
  type CategoryGridDesign,
} from '#/components/designs/CategoryDesignGrid';
import MobileNavToggle from '#/components/shared/MobileNavToggle';
import ServerDesignsTreeNav from '#/components/designs/ServerDesignsTreeNav';
import { ThemeToggle } from '#/components/theme/ThemeToggle';
import HomeFooter from '#/app/_ui/HomeFooter';
import {
  getCategoryDescription,
  getCategorySeoCopy,
  getCategoryTitle,
  getProductSeoInfo,
  getSeoReadyDesigns,
  isIndexableCategoryDesignSet,
} from '#/lib/design-seo';

interface CategoryPageProps {
  params: Promise<{ productType: string; category: string }>;
}

// Enable ISR - revalidate every 24 hours
export const revalidate = 86400;

// There are hundreds of valid product/category pairs. Returning an empty list
// makes Next.js generate each category statically on first request and retain
// it in the ISR cache without adding all categories to the deployment build.
export function generateStaticParams() {
  return [];
}

export const dynamicParams = true;

const MINOR_WORDS = new Set([
  'a',
  'an',
  'the',
  'of',
  'in',
  'on',
  'to',
  'by',
  'at',
  'or',
  'as',
  'for',
  'and',
]);

function formatWords(words: string[]): string {
  // Strip trailing numeric duplicate suffix (e.g., "in-loving-memory-4" -> "In Loving Memory")
  const cleaned =
    words.length > 1 && /^\d+$/.test(words[words.length - 1])
      ? words.slice(0, -1)
      : words;

  return cleaned
    .map((word, index) => {
      if (index > 0 && MINOR_WORDS.has(word.toLowerCase())) {
        return word.toLowerCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function formatSlugForDisplay(slug: string): string {
  if (!slug) return 'Memorial Design';
  return formatWords(slug.split('-'));
}

function formatShapeName(shapeName: string): string {
  return shapeName
    .replace(/_/g, ' ')
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function formatDesignTitle(design: {
  slug: string;
  shapeName?: string;
}): string {
  if (!design.shapeName) return formatSlugForDisplay(design.slug);

  const shapeWords = design.shapeName
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .split('-');
  const slugWords = design.slug.split('-');
  const hasShapePrefix = shapeWords.every(
    (word, index) => slugWords[index] === word,
  );

  if (!hasShapePrefix) return formatSlugForDisplay(design.slug);

  const rest = slugWords.slice(shapeWords.length);
  const shapePart = formatShapeName(design.shapeName);
  const restPart = formatWords(rest);

  return restPart ? `${shapePart} - ${restPart}` : shapePart;
}

function getCollectionDesigns(productSlug: string, category: string) {
  return getSeoReadyDesigns().filter((design) => {
    if (design.productSlug !== productSlug) return false;
    if (
      productSlug === 'traditional-headstone' &&
      category === 'serpentine-top'
    ) {
      return design.shapeName?.toLowerCase().startsWith('serpentine');
    }
    return design.category === category;
  });
}

function getCategorySearchTitle(
  category: string,
  productKind: ReturnType<typeof getProductSeoInfo>['kind'],
  fallback: string,
): string {
  if (category === 'serpentine-top') return 'Serpentine Top Headstone Designs';

  if (category === 'butterfly-memorial' && productKind === 'headstone') {
    return 'Butterfly Headstone Designs';
  }

  if (category === 'floral-memorial' && productKind === 'headstone') {
    return 'Flower Headstone Engraving Designs';
  }

  return fallback;
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { productType: productSlug, category } = await params;

  const categoryTitle = getCategoryTitle(category);
  const productInfo = getProductSeoInfo(productSlug);

  // Get designs count
  const designs = getCollectionDesigns(productSlug, category);
  const designCount = designs.length;
  const designNoun = designCount === 1 ? 'design' : 'designs';

  // Get category description
  const categoryDesc = getCategoryDescription(category);

  // Build title
  const searchTitle = getCategorySearchTitle(
    category,
    productInfo.kind,
    `${categoryTitle} ${productInfo.shortName} Designs`,
  );
  const title = `${searchTitle} | Forever Shining`;

  // Build concise description (~145-160 chars)
  const description =
    category === 'butterfly-memorial' && productInfo.kind === 'headstone'
      ? `Explore ${designCount} butterfly headstone ${designNoun} in ${productInfo.finish}. Compare shapes and personalize your memorial in 3D.`
      : `Browse ${designCount} ${categoryTitle.toLowerCase()} ${productInfo.kind} ${designNoun} in ${productInfo.finish}. Personalize inscriptions, motifs and photos in 3D.`;

  // Build canonical URL
  const baseUrl = SITE_URL;
  const canonicalUrl = `${baseUrl}/designs/${productSlug}/${category}`;
  const previewImage = designs[0]
    ? `/screenshots/v2026-3d/${designs[0].id}.png`
    : '/backgrounds/tree-2916763_1920.webp';

  return {
    title: searchTitle,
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
      images: [{ url: previewImage, alt: `${searchTitle} preview` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [previewImage],
    },
    robots: isIndexableCategoryDesignSet(designs)
      ? undefined
      : { index: false, follow: true },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { productType: productSlug, category } = await params;
  const productInfo = getProductSeoInfo(productSlug);
  const categoryTitle = getCategoryTitle(category);
  const categoryDescription = getCategoryDescription(category);
  const categorySeoCopy = getCategorySeoCopy(category);
  const searchTitle = getCategorySearchTitle(
    category,
    productInfo.kind,
    `${categoryTitle} ${productInfo.shortName} Designs`,
  );
  const designs = getCollectionDesigns(productSlug, category).sort((a, b) =>
    formatDesignTitle(a).localeCompare(formatDesignTitle(b)),
  );

  if (!designs.length) {
    notFound();
  }

  const baseUrl = SITE_URL;
  const canonicalUrl = `${baseUrl}/designs/${productSlug}/${category}`;
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${canonicalUrl}#collection`,
        url: canonicalUrl,
        name: `${categoryTitle} ${productInfo.shortName} Designs`,
        description: categoryDescription,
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
            item: `${baseUrl}/designs/${productSlug}`,
          },
          {
            '@type': 'ListItem',
            position: 4,
            name: categoryTitle,
            item: canonicalUrl,
          },
        ],
      },
      {
        '@type': 'ItemList',
        '@id': `${canonicalUrl}#itemlist`,
        name: `${categoryTitle} ${productInfo.shortName} Designs`,
        numberOfItems: designs.length,
        itemListElement: designs
          .slice(0, 30)
          .map((design, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: formatDesignTitle(design),
            url: `${baseUrl}/designs/${design.productSlug}/${design.category}/${design.slug}`,
            image: `${baseUrl}/screenshots/v2026-3d/${design.id}.png`,
          })),
      },
    ],
  };

  const gridDesigns: CategoryGridDesign[] = designs.map((design) => ({
    id: design.id,
    productSlug: design.productSlug,
    category: design.category,
    slug: design.slug,
    title: formatDesignTitle(design),
    shapeLabel: design.shapeName ? formatShapeName(design.shapeName) : null,
    inscriptionCount: design.inscriptionCount,
    hasPhoto: design.hasPhoto,
    hasAdditions: design.hasAdditions,
    motifs: design.motifNames.slice(0, 4),
  }));

  const guideCopy = categorySeoCopy ?? {
    intro: `Every ${categoryTitle.toLowerCase()} ${productInfo.kind} template above is a customizable starting point crafted in ${productInfo.finish}. Open any layout in our 3D studio to edit names, dates, verses, fonts, and motifs with live pricing.`,
    points: [
      `Compare shapes and inscription balance across ${designs.length} ready-to-personalize ${categoryTitle.toLowerCase()} layouts.`,
      'Adjust lettering, swap decorative motifs, or add portrait photos while viewing realistic 3D stone lighting.',
      'Request a free digital proof and cemetery compliance check before manufacturing begins.',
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
              <Link
                href={`/designs/${productSlug}`}
                className="day:hover:text-[#1d1a17] transition-colors hover:text-[#cfac6c]"
              >
                {productInfo.name}
              </Link>
              <ChevronRightIcon
                className="h-3.5 w-3.5 text-[#a89d8d]"
                aria-hidden="true"
              />
              <span
                aria-current="page"
                className="day:text-[#1d1a17] font-medium text-[#c0b39f]"
              >
                {categoryTitle}
              </span>
            </nav>
            <ThemeToggle inline />
          </div>

          <header className="mb-10 max-w-4xl md:mb-12">
            <div className="flex flex-col items-start gap-4 md:gap-6">
              <span className="day:border-[#d0c2ad] day:bg-[#e8e0d1] day:text-[#74551d] inline-flex items-center gap-1.5 rounded-full border border-[#cfac6c]/40 bg-[#cfac6c]/10 px-3.5 py-1 text-xs font-semibold tracking-wider text-[#e6cb8b] uppercase">
                Choose a Starting Layout
              </span>
              <h1 className="day:text-[#1d1a17] font-serif text-3xl leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-5xl">
                {searchTitle}
              </h1>
            </div>
            <p className="day:text-[#5c544a] mt-4 max-w-3xl text-base leading-relaxed text-[#c3bbb0] sm:text-lg">
              {categoryDescription} {designs.length === 1 ? 'This' : 'These'}{' '}
              {productInfo.kind}{' '}
              {designs.length === 1 ? 'template' : 'templates'} can be
              personalized with names, dates, verses, motifs and photos before
              ordering in real-time 3D.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <p className="day:text-[#756c62] text-xs text-white/60">
                {designs.length.toLocaleString()} design{' '}
                {designs.length === 1 ? 'template' : 'templates'} to personalize
              </p>
              <Link
                href="/select-product"
                prefetch={false}
                className="day:text-[#74551d] day:hover:text-[#1d1a17] text-xs font-semibold text-[#e6cb8b] underline underline-offset-4 transition-colors hover:text-white"
              >
                Or start from scratch in 3D →
              </Link>
            </div>
          </header>

          <section
            id="category-design-list"
            aria-labelledby="category-designs-heading"
          >
            <CategoryReturnFocus />
            <h2 id="category-designs-heading" className="sr-only">
              {categoryTitle} design templates
            </h2>
            <CategoryDesignGrid
              designs={gridDesigns}
              categoryTitle={categoryTitle}
              productKind={productInfo.kind}
              productShortName={productInfo.shortName}
              productFinish={productInfo.finish}
            />
          </section>

          <section
            aria-labelledby="category-guide-heading"
            className="day:border-[#e4ddd2] day:bg-white/80 mt-12 max-w-4xl rounded-sm border border-white/10 bg-[#141311]/80 p-6 backdrop-blur-sm sm:p-8"
          >
            <h2
              id="category-guide-heading"
              className="day:text-[#1d1a17] mb-3 font-serif text-xl font-normal text-white sm:text-2xl"
            >
              Choosing {categoryTitle.toLowerCase()} {productInfo.kind} designs
            </h2>
            <p className="day:text-[#5c544a] mb-6 text-sm leading-relaxed text-[#c3bbb0]">
              {guideCopy.intro}
            </p>
            <ul className="grid gap-3 text-xs leading-relaxed md:grid-cols-3">
              {guideCopy.points.map((point) => (
                <li
                  key={point}
                  className="day:border-[#cfac6c] day:text-[#5c544a] border-l-2 border-[#cfac6c] pl-3 text-[#c3bbb0]"
                >
                  {point}
                </li>
              ))}
            </ul>
            <div className="day:border-[#ebe5da] mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-xs">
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
                href={`/designs/${productSlug}`}
                className="day:text-[#74551d] day:hover:text-[#1d1a17] font-medium text-[#e6cb8b] underline underline-offset-4 transition-colors hover:text-white"
              >
                All {productInfo.name} Categories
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
