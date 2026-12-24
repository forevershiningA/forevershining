import { SITE_URL } from '#/lib/site-url';
import type { Metadata } from 'next';

const BASE_URL = SITE_URL;

type GuideSeoInput = { path: string; title: string; description: string };

export function guideMetadata({
  path,
  title,
  description,
}: GuideSeoInput): Metadata {
  const url = `${BASE_URL}${path}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: 'Forever Shining',
      locale: 'en_US',
      type: 'article',
      images: [
        {
          url: '/api/og?title=Forever%20Shining%20Memorial%20Guide',
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/api/og?title=Forever%20Shining%20Memorial%20Guide'],
    },
  };
}

export function GuideStructuredData({
  path,
  title,
  description,
}: GuideSeoInput) {
  const url = `${BASE_URL}${path}`;
  const structuredData: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: title,
        description,
        mainEntityOfPage: url,
        publisher: { '@id': `${BASE_URL}#organization` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
          {
            '@type': 'ListItem',
            position: 2,
            name: path.startsWith('/memorials/')
              ? 'Memorials'
              : 'Memorial Designs',
            item:
              BASE_URL +
              (path.startsWith('/memorials/') ? '/memorials' : '/designs'),
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: title.replace(' | Forever Shining', ''),
            item: url,
          },
        ],
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}
