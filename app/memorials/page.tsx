import { SITE_URL } from '#/lib/site-url';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import MemorialFlagshipCard from '#/components/MemorialFlagshipCard';
import { featuredHeadstoneShapeHref } from '#/lib/home-headstone-shapes';
import { getProductCardImage } from '#/lib/product-card-image';
import { SparklesIcon, ArrowRightIcon } from '@heroicons/react/24/outline';
import MemorialPublicHeader from '#/components/MemorialPublicHeader';
import HomeFooter from '#/app/_ui/HomeFooter';
import {
  memorialTypePages,
  type MemorialTypeSlug,
} from '#/lib/memorial-product-pages';

const BASE_URL = SITE_URL;

export const metadata: Metadata = {
  title: 'Memorials & Headstones Catalog',
  description:
    'Explore custom memorials, headstones, grave markers, plaques, full monuments and memorial urns. Personalize with live 3D preview and online pricing.',
  alternates: {
    canonical: `${BASE_URL}/memorials`,
    languages: {
      'en-US': `${BASE_URL}/memorials`,
      'x-default': `${BASE_URL}/memorials`,
    },
  },
  openGraph: {
    title: 'Memorials & Headstones Catalog | Forever Shining',
    description:
      'Explore custom memorials, headstones, grave markers, plaques, full monuments and memorial urns. Personalize with live 3D preview and online pricing.',
    url: `${BASE_URL}/memorials`,
    siteName: 'Forever Shining',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: '/webp/products/APP_ID_4-medium.webp',
        alt: 'Custom headstones and memorials catalog by Forever Shining',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Memorials & Headstones Catalog | Forever Shining',
    description:
      'Explore custom memorials, headstones, grave markers, plaques, full monuments and memorial urns. Personalize with live 3D preview and online pricing.',
    images: ['/webp/products/APP_ID_4-medium.webp'],
  },
};

const memorialCards: {
  slug: MemorialTypeSlug | 'gallery';
  title: string;
  description: string;
  image: string;
  ctaLabel?: string;
}[] = [
  {
    slug: 'headstones',
    title: 'Headstones & Grave Markers',
    description:
      'Laser-etched black granite, traditional engraved stone, and custom upright headstones tailored for cemetery requirements.',
    image: getProductCardImage('4') ?? '/webp/products/APP_ID_4-medium.webp',
  },
  {
    slug: 'plaques',
    title: 'Memorial Plaques',
    description:
      'Cast bronze memorial plaques, stainless steel, laser color and traditional stone plaques for walls, gardens and cremation niches.',
    image: getProductCardImage('5') ?? '/webp/products/APP_ID_5-medium.webp',
  },
  {
    slug: 'full-monuments',
    title: 'Full Monuments',
    description:
      'Complete memorial installations with matching bases, ledgers, curbing and laser-etched or engraved headstones.',
    image:
      getProductCardImage('100') ?? '/webp/products/APP_ID_100-medium.webp',
  },
  {
    slug: 'urns',
    title: 'Memorial Urns',
    description:
      'Personalized stainless steel and vitreous enamel memorial urns with portraits, inscriptions and custom motifs.',
    image:
      getProductCardImage('2350') ?? '/webp/products/APP_ID_2350-medium.webp',
  },
  {
    slug: 'pet-memorials',
    title: 'Pet Memorials',
    description:
      'Compact mini headstones, engraved river rocks and memorial plaques honoring beloved dogs, cats and companion animals.',
    image: getProductCardImage('8') ?? '/webp/products/APP_ID_8-medium.webp',
  },
  {
    slug: 'gallery',
    title: 'Completed Installations Gallery',
    description:
      'Real photography of handcrafted granite headstones, bronze plaques, monuments, and pet tributes installed in cemeteries worldwide.',
    image: '/gallery/headstones-001-thumb.webp',
    ctaLabel: 'Gallery',
  },
];

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      '@id': `${BASE_URL}/memorials#webpage`,
      url: `${BASE_URL}/memorials`,
      name: 'Memorials & Headstones Catalog | Forever Shining',
      description:
        'Explore custom memorials, headstones, grave markers, plaques, full monuments and memorial urns.',
      isPartOf: { '@id': `${BASE_URL}#website` },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${BASE_URL}/memorials#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Memorials',
          item: `${BASE_URL}/memorials`,
        },
      ],
    },
    {
      '@type': 'ItemList',
      '@id': `${BASE_URL}/memorials#itemlist`,
      name: 'Memorial Categories',
      itemListElement: memorialCards.map((card, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: card.title,
        url: `${BASE_URL}/memorials/${card.slug}`,
      })),
    },
  ],
};

export default function MemorialsIndexPage() {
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
      <MemorialPublicHeader />

      <main
        id="main-content"
        className="day:bg-[#f8f6f0] day:text-[#1d1a17] min-h-screen bg-[#0d0c0b] text-white"
        data-seo-page="true"
        data-memorials-page="true"
      >
        {/* ========================================================================= */}
        {/* 1. HERO SECTION                                                          */}
        {/* ========================================================================= */}
        <section className="day:border-[#e2dad0] day:bg-none day:bg-[#f1ede3] relative border-b border-white/10 bg-gradient-to-b from-[#171614] to-[#0f0e0c]">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
            {/* Breadcrumb */}
            <nav
              className="day:text-[#756c62] mb-6 text-sm text-[#8c8275]"
              aria-label="Breadcrumb"
            >
              <Link
                href="/"
                className="day:hover:text-[#1d1a17] transition-colors hover:text-[#cfac6c]"
              >
                Home
              </Link>
              <span
                className="day:text-[#a89d8d] mx-2 text-[#635c52]"
                aria-hidden="true"
              >
                /
              </span>
              <span
                aria-current="page"
                className="day:text-[#1d1a17] font-medium text-[#e4dbcd]"
              >
                Memorials
              </span>
            </nav>

            <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center lg:gap-14">
              {/* Left Column: Headline, Description & CTAs */}
              <div className="flex flex-col items-start">
                <span className="day:border-[#d0c2ad] day:bg-[#e8e0d1] day:text-[#74551d] mb-4 inline-flex items-center gap-1.5 rounded-full border border-[#cfac6c]/40 bg-[#cfac6c]/10 px-3.5 py-1 text-xs font-semibold tracking-wider text-[#e6cb8b] uppercase">
                  <SparklesIcon className="size-3.5" aria-hidden="true" />
                  Memorial Products &amp; Categories
                </span>

                <h1 className="day:text-[#1d1a17] max-w-2xl font-serif text-3xl leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-5xl">
                  Custom Memorials &amp; Headstones
                </h1>

                <p className="day:text-[#5c544a] mt-5 max-w-xl text-base leading-relaxed text-[#c3bbb0] sm:text-lg sm:leading-8">
                  Compare styles and materials, then personalize your memorial
                  with lettering, portraits, and motifs in a live 3D preview.
                </p>

                {/* Dual Action Buttons */}
                <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
                  <Link
                    href="#choose-product"
                    className="day:bg-[#1d1a17] day:text-white day:hover:bg-[#342e26] inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-[#cfac6c] px-6 py-3 text-sm font-semibold text-[#181611] shadow-sm transition-all hover:bg-[#dfc185]"
                  >
                    <span>Browse categories</span>
                    <ArrowRightIcon className="size-4" aria-hidden="true" />
                  </Link>

                  <Link
                    href="/memorials/cemetery-requirements"
                    className="day:border-[#c8beaf] day:text-[#1d1a17] day:hover:bg-[#e4ddcf] inline-flex min-h-12 items-center justify-center rounded-sm border border-white/20 bg-transparent px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-white/5"
                  >
                    Cemetery requirements
                  </Link>
                </div>
              </div>
              <MemorialFlagshipCard
                href={featuredHeadstoneShapeHref('100', 'twin-gable')}
                name="Twin Chapel"
                badge="Featured full monument"
                src="/visuals/home-carousel/twin-gable.webp"
                description="Two upright tablets with individual ledger slabs."
                actionLabel="Customize in 3D"
                priority
                imageFillsFrame
              />
            </div>
          </div>
        </section>
        <section
          id="choose-product"
          className="mx-auto max-w-7xl scroll-mt-12 px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
        >
          <div className="mb-10 max-w-3xl">
            <span className="day:text-[#8a651f] text-xs font-semibold tracking-widest text-[#cfac6c] uppercase">
              Memorial catalog
            </span>
            <h2 className="day:text-[#1d1a17] mt-1 font-serif text-2xl font-normal text-white sm:text-3xl lg:text-4xl">
              Browse by Category
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {memorialCards.map((card) => (
              <article
                key={card.slug}
                className="group day:border-[#e4ddd2] day:bg-white day:shadow-sm day:hover:shadow-md flex h-full flex-col overflow-hidden rounded-sm border border-white/10 bg-[#141311] transition-all duration-300 hover:border-[#cfac6c]/60"
              >
                <Link
                  href={`/memorials/${card.slug}`}
                  aria-label={`Explore ${card.title}`}
                  className="day:border-[#e8e2d7] day:bg-[#f6f3ed] relative block aspect-[4/3] overflow-hidden border-b border-white/10 bg-[#0e0d0c] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#cfac6c]"
                >
                  <Image
                    src={card.image}
                    alt={card.title}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </Link>

                <div className="flex flex-1 flex-col p-5">
                  <h3 className="day:text-[#1d1a17] day:group-hover:text-[#7b5a20] font-serif text-xl font-normal text-white transition-colors group-hover:text-[#f0d89f]">
                    {card.title}
                  </h3>
                  <p className="day:text-[#625a51] mt-3 flex-1 text-sm leading-relaxed text-white/70">
                    {card.description}
                  </p>
                  <Link
                    href={`/memorials/${card.slug}`}
                    className="day:border-[#1d1a17] day:bg-[#1d1a17] day:text-white day:hover:bg-[#342e26] day:hover:text-white day:group-hover:bg-[#342e26] day:group-hover:text-white mt-6 inline-flex min-h-11 w-full items-center justify-between gap-3 rounded-sm border border-[#cfac6c]/60 bg-transparent px-4 py-2.5 text-sm font-semibold text-[#f0d89f] transition-all group-hover:bg-[#cfac6c] group-hover:text-[#14120f]"
                  >
                    Browse{' '}
                    {card.ctaLabel ||
                      (card.slug !== 'gallery'
                        ? memorialTypePages[card.slug]?.navLabel
                        : 'Gallery') ||
                      'Options'}
                    <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
      <HomeFooter />
    </>
  );
}
