import type { Metadata } from 'next';
import MemorialPublicHeader from '#/components/MemorialPublicHeader';
import HomeSplash from './_ui/HomeSplash';
import HomeHeadstoneShapes from './_ui/HomeHeadstoneShapes';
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

const homeGalleryCategories: GalleryCategory[] = visibleGalleryGroups.map(
  (group) => ({
    id: group.id,
    name: group.name,
    images: group.images
      .slice(0, 12)
      .map(({ src, thumbnail, alt }) => ({ src, thumbnail, alt })),
  }),
);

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
    canonical: 'https://forevershining.org',
    languages: {
      'en-US': 'https://forevershining.org',
      'x-default': 'https://forevershining.org',
    },
  },
  openGraph: {
    title: socialTitle,
    description: socialDescription,
    url: 'https://forevershining.org',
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
    telephone: '+61-8-6191-0396',
    email: 'admin@forevershining.com.au',
    streetAddress: '1/44 Port Kembla Dve',
    addressLocality: 'Bibra Lake',
    addressRegion: 'WA',
    postalCode: '6163',
    addressCountry: 'AU',
  },
  {
    name: 'North America',
    telephone: '+1-647-388-0931',
    email: 'admin@bronze-plaque.com',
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
      '@id': 'https://forevershining.org#organization',
      name: 'Forever Shining',
      url: 'https://forevershining.org',
      logo: {
        '@type': 'ImageObject',
        url: 'https://forevershining.org/ico/forever-transparent-logo-bw.png',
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
      '@id': 'https://forevershining.org#store',
      name: 'Forever Shining',
      url: 'https://forevershining.org',
      telephone: primaryContact.telephone,
      email: primaryContact.email,
      priceRange: '$-$$',
      parentOrganization: { '@id': 'https://forevershining.org#organization' },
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
          url: 'https://forevershining.org/memorials/headstones',
          itemOffered: {
            '@type': 'Product',
            name: 'Custom Granite Headstones',
            category: 'Memorial headstone',
          },
        },
        {
          '@type': 'Offer',
          url: 'https://forevershining.org/memorials/plaques',
          itemOffered: {
            '@type': 'Product',
            name: 'Bronze & Granite Memorial Plaques',
            category: 'Memorial plaque',
          },
        },
        {
          '@type': 'Offer',
          url: 'https://forevershining.org/memorials/full-monuments',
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
      '@id': 'https://forevershining.org#website',
      url: 'https://forevershining.org',
      name: 'Forever Shining',
      publisher: { '@id': 'https://forevershining.org#organization' },
      potentialAction: {
        '@type': 'SearchAction',
        target: 'https://forevershining.org/designs?q={search_term_string}',
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'WebPage',
      '@id': 'https://forevershining.org#webpage',
      url: 'https://forevershining.org',
      name: 'Custom Headstones & Grave Markers | Forever Shining USA',
      description:
        'Design a custom granite headstone, bronze grave marker, or companion monument online. Add a portrait and epitaph, preview in 3D, and see pricing as you design.',
      isPartOf: { '@id': 'https://forevershining.org#website' },
      about: { '@id': 'https://forevershining.org#store' },
    },
    {
      '@type': 'FAQPage',
      '@id': 'https://forevershining.org#faq',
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
      <MemorialPublicHeader className="[--public-header-background:#fafafa]" />
      <main
        id="main-content"
        className="day:bg-[#f8f6f0] day:text-[#1d1a17] min-h-screen bg-[#0c0b0a] text-white"
      >
        <HomeSplash />
        <HomeProductSection />
        <HomeAiPromptSection />
        <HomeReviews />
        <HomeHeadstoneShapes />
        <HomeTutorial />
        <HomeGallery
          categories={homeGalleryCategories}
          totalCount={totalGalleryCount}
        />
        <HomeFooterSections />
      </main>
      <HomeFooter />
    </>
  );
}
