import videoGuides from '#/app/_internal/video-guides.json';
import { SITE_URL } from '#/lib/site-url';
import {
  cemeteryRegions,
  cemeteryRequirementsPath,
} from '#/lib/cemetery-requirements';
import { MetadataRoute } from 'next';
import { memorialTypePages } from '#/lib/memorial-product-pages';
import {
  getSeoReadyDesigns,
  groupDesignsByCategory,
  groupDesignsByProduct,
  isIndexableCategoryDesignSet,
} from '#/lib/design-seo';

const BASE_URL = SITE_URL;

// ISR: cache for 24 hours — data is static, regenerating on every crawl wastes budget
export const revalidate = 86400;

// Approximate date the design gallery launched (from GSC indexing chart)
const SITE_LAUNCH_DATE = new Date('2026-02-13');

export default function sitemap(): MetadataRoute.Sitemap {
  const designs = getSeoReadyDesigns();
  const productGroups = groupDesignsByProduct(designs);

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    ...cemeteryRegions.map(({ id }) => ({
      url: BASE_URL + cemeteryRequirementsPath + '/' + id,
      changeFrequency: 'monthly' as const,
      priority: 0.65,
    })),
    { url: `${BASE_URL}/contact`, changeFrequency: 'monthly', priority: 0.5 },
    {
      url: `${BASE_URL}/memorials/gallery`,
      changeFrequency: 'monthly',
      priority: 0.75,
    },
    {
      url: BASE_URL,
      lastModified: SITE_LAUNCH_DATE,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/designs`,
      lastModified: SITE_LAUNCH_DATE,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/memorials`,
      lastModified: SITE_LAUNCH_DATE,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified: SITE_LAUNCH_DATE,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified: SITE_LAUNCH_DATE,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  const guidePages: MetadataRoute.Sitemap = [
    '/memorials/buying-guide',
    '/designs/guide/design-your-own',
    '/memorials/pricing',
  ].map((path) => ({
    url: `${BASE_URL}${path}`,
    lastModified: SITE_LAUNCH_DATE,
    changeFrequency: 'monthly' as const,
    priority: 0.65,
  }));

  const memorialTypePagesSitemap: MetadataRoute.Sitemap = Object.keys(
    memorialTypePages,
  ).map((typeSlug) => ({
    url: `${BASE_URL}/memorials/${typeSlug}`,
    lastModified: SITE_LAUNCH_DATE,
    changeFrequency: 'monthly' as const,
    priority: 0.75,
  }));

  // Product type pages
  const productPages: MetadataRoute.Sitemap = productGroups.map(
    ([productSlug]) => ({
      url: `${BASE_URL}/designs/${productSlug}`,
      lastModified: SITE_LAUNCH_DATE,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }),
  );

  // Category pages — track the most recent design date per category for accurate lastModified
  const categoryLatest = new Map<string, Date>();
  for (const design of designs) {
    const key = `${design.productSlug}/${design.category}`;
    const designDate = new Date(parseInt(design.id));
    const existing = categoryLatest.get(key);
    if (!existing || designDate > existing) {
      categoryLatest.set(key, designDate);
    }
  }
  const indexableCategories = new Map<string, boolean>(
    productGroups.flatMap(([productSlug, productDesigns]) =>
      groupDesignsByCategory(productDesigns).map(
        ([category, categoryDesigns]) =>
          [
            `${productSlug}/${category}`,
            isIndexableCategoryDesignSet(categoryDesigns),
          ] as const,
      ),
    ),
  );
  const categoryPages: MetadataRoute.Sitemap = Array.from(
    categoryLatest.entries(),
  )
    .filter(([key]) => indexableCategories.get(key))
    .map(([key, date]) => ({
      url: `${BASE_URL}/designs/${key}`,
      lastModified: date,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }));

  // Individual design pages — only curated products with regenerated screenshots
  const designPages: MetadataRoute.Sitemap = designs.map((design) => ({
    url: `${BASE_URL}/designs/${design.productSlug}/${design.category}/${design.slug}`,
    lastModified: new Date(parseInt(design.id)),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
    images: [`${BASE_URL}/screenshots/v2026-3d/${design.id}.png`],
  }));

  return [
    ...staticPages,
    ...guidePages,
    ...['', ...videoGuides.map(({ slug }) => '/' + slug)].map((suffix) => ({
      url: BASE_URL + '/memorials/video-guides' + suffix,
    })),
    ...memorialTypePagesSitemap,
    ...productPages,
    ...categoryPages,
    { url: `${BASE_URL}/designs/traditional-headstone/serpentine-top` },
    ...designPages,
  ];
}
