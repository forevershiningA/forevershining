import type { Metadata } from 'next';
import HomeGallery from '#/app/_ui/HomeGallery';
import HomeFooter from '#/app/_ui/HomeFooter';
import MemorialPublicHeader from '#/components/MemorialPublicHeader';
import categories from '#/app/_internal/home-gallery.json';

export const metadata: Metadata = {
  title: 'Memorial Gallery',
  description:
    'Explore completed headstones, plaques, full monuments, urns, and pet memorials created by Forever Shining. Browse real installations by category.',
  alternates: { canonical: 'https://forevershining.org/memorials/gallery' },
  openGraph: {
    title: 'Memorial Gallery | Forever Shining',
    description:
      'Browse memorial photos and find inspiration for a personal tribute.',
    url: 'https://forevershining.org/memorials/gallery',
    type: 'website',
    images: [
      { url: '/gallery/headstones-001.webp', alt: 'Tufaanatu Niuia headstone' },
    ],
  },
};

export default async function MemorialGalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  const { category } = await searchParams;
  const galleryCategories = categories
    .filter((group) => !['pinnaroo', 'images'].includes(group.id))
    .map((group) => ({
      id: group.id,
      name: group.name,
      images: group.images.map(({ src, thumbnail, alt }) => ({
        src,
        thumbnail,
        alt,
      })),
    }));

  const initialCategory =
    galleryCategories.find((group) => group.id === category)?.id ?? 'all';

  const baseUrl = 'https://forevershining.org';
  const canonicalUrl = `${baseUrl}/memorials/gallery`;

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ImageGallery',
        '@id': `${canonicalUrl}#gallery`,
        url: canonicalUrl,
        name: 'Forever Shining Completed Memorial Gallery',
        description:
          'Explore headstones, plaques, full monuments, urns, and pet memorials created by Forever Shining.',
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Memorials',
            item: `${baseUrl}/memorials`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: 'Gallery',
            item: canonicalUrl,
          },
        ],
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
      <MemorialPublicHeader activeType="gallery" />
      <main id="main-content">
        <HomeGallery
          key={initialCategory}
          categories={galleryCategories}
          standalone
          initialCategory={initialCategory}
        />
      </main>
      <HomeFooter />
    </>
  );
}
