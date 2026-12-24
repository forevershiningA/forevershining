import { SITE_URL } from '#/lib/site-url';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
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
    image: '/webp/products/APP_ID_4-medium.webp',
  },
  {
    slug: 'plaques',
    title: 'Memorial Plaques',
    description:
      'Cast bronze memorial plaques, stainless steel, laser color and traditional stone plaques for walls, gardens and cremation niches.',
    image: '/webp/products/APP_ID_5-medium.webp',
  },
  {
    slug: 'full-monuments',
    title: 'Full Monuments',
    description:
      'Complete memorial installations with matching bases, ledgers, curbing and laser-etched or engraved headstones.',
    image: '/webp/products/APP_ID_100-medium.webp',
  },
  {
    slug: 'urns',
    title: 'Memorial Urns',
    description:
      'Personalized stainless steel and vitreous enamel memorial urns with portraits, inscriptions and custom motifs.',
    image: '/webp/products/APP_ID_2350-medium.webp',
  },
  {
    slug: 'pet-memorials',
    title: 'Pet Memorials',
    description:
      'Compact mini headstones, engraved river rocks and memorial plaques honoring beloved dogs, cats and companion animals.',
    image: '/webp/products/APP_ID_8-medium.webp',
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
        className="day:bg-[#f7f4ee] day:text-[#1d1a17] min-h-screen bg-[#0c0b0a] text-white"
      >
        <section className="day:border-[#bdb4a6] day:bg-[#eee9df] day:text-[#1d1a17] border-b border-white/10 bg-gradient-to-b from-[#171614] to-[#0f0e0c] text-white">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
            <nav
              className="day:text-[#756c62] mb-4 text-sm text-[#8c8275]"
              aria-label="Breadcrumb"
            >
              <Link
                href="/"
                className="day:hover:text-[#6f511c] transition-colors hover:text-[#cfac6c]"
              >
                Home
              </Link>
              <span className="mx-2" aria-hidden="true">
                /
              </span>
              <span
                aria-current="page"
                className="day:text-[#1d1a17] font-medium text-[#e4dbcd]"
              >
                Memorials
              </span>
            </nav>

            <header className="max-w-3xl">
              <p className="day:text-[#8a651f] text-xs font-semibold tracking-[0.22em] text-[#cfac6c] uppercase">
                Memorial Products &amp; Categories
              </p>
              <h1 className="day:text-[#1d1a17] mt-2 font-serif text-3xl font-light tracking-tight text-white sm:text-5xl">
                Custom Memorials &amp; Headstones
              </h1>
              <p className="day:text-[#625a51] mt-4 text-base leading-relaxed font-light text-[#c3bbb0] sm:text-lg">
                Explore our range of personalized memorials. Choose a category
                below to browse styles, compare materials, read cemetery
                guidelines and design online with live 3D preview.
              </p>
              <Link
                href="/memorials/cemetery-requirements"
                className="day:text-[#74551d] mt-4 inline-block font-medium text-[#ecd39b] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                View cemetery requirements and dimensions
              </Link>
            </header>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {memorialCards.map((card, index) => (
              <article
                key={card.slug}
                className="group day:border-[#e4ddd2] day:bg-white day:shadow-sm flex flex-col overflow-hidden rounded-sm border border-white/10 bg-[#171717] transition-all duration-200 hover:border-[#cfac6c]/60"
              >
                <Link
                  href={`/memorials/${card.slug}`}
                  aria-label={`Explore ${card.title}`}
                  className="day:border-[#e4ddd2] day:bg-[#f5f1e9] relative block aspect-[4/3] overflow-hidden border-b border-white/10 bg-[#101010]"
                >
                  <Image
                    src={card.image}
                    alt={card.title}
                    fill
                    priority={index < 3}
                    className="object-contain p-4 transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </Link>

                <div className="flex flex-1 flex-col p-6">
                  <h2 className="day:text-[#1d1a17] day:group-hover:text-[#7b5a20] font-serif text-xl font-light text-white transition-colors group-hover:text-[#f0d89f]">
                    {card.title}
                  </h2>
                  <p className="day:text-[#625a51] mt-3 flex-1 text-sm leading-relaxed font-light text-stone-300">
                    {card.description}
                  </p>
                  <Link
                    href={`/memorials/${card.slug}`}
                    className="day:border-[#bdb4a6] day:text-[#1d1a17] day:hover:border-[#7b5a20] day:hover:bg-[#f7f4ee] mt-6 inline-flex min-h-11 items-center justify-between rounded-sm border border-[#cfac6c]/60 px-4 py-2.5 text-sm font-semibold text-[#f0d89f] transition-colors hover:bg-white/5"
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
