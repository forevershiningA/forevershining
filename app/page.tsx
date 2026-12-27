import {
  australiaContact,
  northAmericaContact,
} from '#/lib/public-office-contacts';
import { SITE_URL } from '#/lib/site-url';
import type { Metadata } from 'next';
import MemorialPublicHeader from '#/components/MemorialPublicHeader';
import HomeSplash from './_ui/HomeSplash';
import HomeReviews from './_ui/HomeReviews';
import HomeProductSection from './_ui/HomeProductSection';
import HomeAiPromptSection from './_ui/HomeAiPromptSection';
import HomeTutorial from './_ui/HomeTutorial';
import HomeGallery, { type GalleryCategory } from './_ui/HomeGallery';
import HomeFooterSections from './_ui/HomeFooterSections';
import HomeFooter from './_ui/HomeFooter';
import { homeFaqItems } from './_internal/home-content';
import galleryJson from './_internal/home-gallery.json';

const visibleGalleryGroups = galleryJson.filter(
  (group) => !['pinnaroo', 'images'].includes(group.id),
);

const totalGalleryCount = visibleGalleryGroups.reduce(
  (sum, group) => sum + group.images.length,
  0,
);

const installationCaptions: Record<string, string> = {
  '/gallery/installed-003.webp':
    'Granite headstone with engraved butterflies and flowers',
  '/gallery/installed-001.webp': 'Flush granite marker with two portraits',
  '/gallery/installed-005.webp':
    'Full monument with a polished ledger and engraved portrait',
  '/gallery/installed-007.webp': 'Curved headstone with a portrait and horses',
};
const homeGalleryCategories: GalleryCategory[] = visibleGalleryGroups
  .filter((group) => group.id === 'installed')
  .map((group) => ({
    id: group.id,
    name: group.name,
    images: group.images
      .filter((photo) => installationCaptions[photo.src])
      .map(({ src, thumbnail }) => ({
        src,
        thumbnail,
        alt: installationCaptions[src],
      })),
  }));

const socialTitle = 'Design a Custom Headstone or Memorial Plaque';
const socialDescription =
  'Design a custom granite headstone, bronze grave marker, or companion monument online. Add a portrait and epitaph, preview in 3D, and see pricing as you design.';
const socialImage = '/social/forever-shining-home-v1.jpg';

export const metadata: Metadata = {
  title: {
    absolute: 'Custom Headstones & Grave Markers | Forever Shining USA',
  },
  description:
    'Design a custom granite headstone, bronze grave marker, or companion monument online. Add a portrait and epitaph, preview in 3D, and see pricing as you design.',
  alternates: {
    canonical: SITE_URL,
    languages: { 'en-US': SITE_URL, 'x-default': SITE_URL },
  },
  openGraph: {
    title: socialTitle,
    description: socialDescription,
    url: SITE_URL,
    siteName: 'Forever Shining',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: socialImage,
        type: 'image/jpeg',
        width: 1200,
        height: 630,
        alt: 'Forever Shining’s online design studio beside a finished granite headstone',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: socialTitle,
    description: socialDescription,
    images: [socialImage],
  },
};

const businessContacts = [
  {
    name: 'Australia',
    telephone: australiaContact.phoneHref.slice(4),
    email: australiaContact.email,
    streetAddress: '1/44 Port Kembla Dve',
    addressLocality: 'Bibra Lake',
    addressRegion: 'WA',
    postalCode: '6163',
    addressCountry: 'AU',
  },
  {
    name: 'North America',
    telephone: northAmericaContact.phoneHref.slice(4),
    email: northAmericaContact.email,
    streetAddress: '1101 Eagle Ridge Drive',
    addressLocality: 'Oshawa',
    addressRegion: 'Ontario',
    postalCode: 'L1K 0L8',
    addressCountry: 'CA',
  },
];

const businessContactsByPriority = [businessContacts[1], businessContacts[0]];
const primaryContact = businessContactsByPriority[0];

const socialProfiles = [
  'https://www.facebook.com/ForeverShiningAustralia/',
  'https://www.instagram.com/forevershiningaus/',
  'https://twitter.com/ForeverShiningA',
  'https://www.pinterest.com/forevershining1/',
  'https://www.youtube.com/@forevershining/featured',
];

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}#organization`,
      name: 'Forever Shining',
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/ico/forever-transparent-logo-bw.png`,
      },
      sameAs: socialProfiles,
      contactPoint: businessContactsByPriority.map((contact) => ({
        '@type': 'ContactPoint',
        telephone: contact.telephone,
        contactType: 'customer service',
        email: contact.email,
        areaServed: contact.name,
        availableLanguage: ['English'],
      })),
      address: businessContactsByPriority.map((contact) => ({
        '@type': 'PostalAddress',
        streetAddress: contact.streetAddress,
        addressLocality: contact.addressLocality,
        addressRegion: contact.addressRegion,
        postalCode: contact.postalCode,
        addressCountry: contact.addressCountry,
      })),
    },
    {
      '@type': 'OnlineStore',
      '@id': `${SITE_URL}#store`,
      name: 'Forever Shining',
      url: SITE_URL,
      telephone: primaryContact.telephone,
      email: primaryContact.email,
      priceRange: '$-$$',
      parentOrganization: { '@id': `${SITE_URL}#organization` },
      address: {
        '@type': 'PostalAddress',
        streetAddress: primaryContact.streetAddress,
        addressLocality: primaryContact.addressLocality,
        addressRegion: primaryContact.addressRegion,
        postalCode: primaryContact.postalCode,
        addressCountry: primaryContact.addressCountry,
      },
      areaServed: [
        { '@type': 'Country', name: 'United States' },
        { '@type': 'Country', name: 'Canada' },
        { '@type': 'Country', name: 'Australia' },
        { '@type': 'Place', name: 'Europe' },
      ],
      makesOffer: [
        {
          '@type': 'Offer',
          url: `${SITE_URL}/memorials/headstones`,
          itemOffered: {
            '@type': 'Product',
            name: 'Custom Granite Headstones',
            category: 'Memorial headstone',
          },
        },
        {
          '@type': 'Offer',
          url: `${SITE_URL}/memorials/plaques`,
          itemOffered: {
            '@type': 'Product',
            name: 'Bronze & Granite Memorial Plaques',
            category: 'Memorial plaque',
          },
        },
        {
          '@type': 'Offer',
          url: `${SITE_URL}/memorials/full-monuments`,
          itemOffered: {
            '@type': 'Product',
            name: 'Full Granite Monuments',
            category: 'Memorial monument',
          },
        },
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}#website`,
      url: SITE_URL,
      name: 'Forever Shining',
      publisher: { '@id': `${SITE_URL}#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_URL}/designs?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'WebPage',
      '@id': `${SITE_URL}#webpage`,
      url: SITE_URL,
      name: 'Custom Headstones & Grave Markers | Forever Shining USA',
      description:
        'Design a custom granite headstone, bronze grave marker, or companion monument online. Add a portrait and epitaph, preview in 3D, and see pricing as you design.',
      isPartOf: { '@id': `${SITE_URL}#website` },
      about: { '@id': `${SITE_URL}#store` },
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE_URL}#faq`,
      mainEntity: homeFaqItems.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    },
  ],
};

export default function Page() {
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
      <MemorialPublicHeader
        compactContacts
        className="[--public-header-background:#fafafa]"
      />
      <main
        id="main-content"
        className="day:bg-[#f8f6f0] day:text-[#1d1a17] min-h-screen bg-[#0c0b0a] text-white"
      >
        <HomeSplash />
        <HomeProductSection />
        <HomeReviews />
        <HomeTutorial />
        <HomeGallery
          categories={homeGalleryCategories}
          totalCount={totalGalleryCount}
        />
        <HomeAiPromptSection />
        <HomeFooterSections />
      </main>
      <HomeFooter />
    </>
  );
}
