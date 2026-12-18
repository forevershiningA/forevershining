import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  ClockIcon,
  PlusIcon,
  CheckCircleIcon,
  SparklesIcon,
  ChatBubbleLeftRightIcon,
} from '@heroicons/react/24/outline';
import MemorialPublicHeader from '#/components/MemorialPublicHeader';
import HomeFooter from '#/app/_ui/HomeFooter';
import ContactForm from './ContactForm';

export const metadata: Metadata = {
  title: 'Contact Memorial Specialists',
  description:
    'Contact Forever Shining for compassionate guidance choosing a memorial, personalizing a design, cemetery permits, or pricing. Speak with our teams in North America and Australia.',
  alternates: { canonical: 'https://forevershining.org/contact' },
  openGraph: {
    title: 'Contact Memorial Specialists | Forever Shining',
    description:
      'Personal, no-pressure guidance with your memorial, from 3D design to cemetery delivery.',
    url: 'https://forevershining.org/contact',
    type: 'website',
  },
};

const offices = [
  {
    region: 'United States & Canada',
    phone: '(+1) 647 388 0931',
    phoneHref: 'tel:+16473880931',
    email: 'admin@bronze-plaque.com',
    address: ['1101 Eagle Ridge Drive', 'Oshawa, Ontario L1K 0L8', 'Canada'],
    hours: 'Mon – Fri: 9:00 AM – 5:00 PM EST',
  },
  {
    region: 'Australia & International',
    phone: '+61 8 6191 0396',
    phoneHref: 'tel:+61861910396',
    email: 'admin@forevershining.com.au',
    address: ['1/44 Port Kembla Dve', 'Bibra Lake WA 6163', 'Australia'],
    hours: 'Mon – Fri: 8:00 AM – 4:30 PM AWST',
  },
];

const benefits = [
  { icon: ChatBubbleLeftRightIcon, title: 'No-obligation advice' },
  { icon: CheckCircleIcon, title: 'Help with cemetery approval' },
  { icon: SparklesIcon, title: 'Personalised 3D previews' },
  { icon: ClockIcon, title: 'Reply within one business day' },
];

const questions = [
  [
    'Can I get a quote without a finished design?',
    'Yes. Tell us what you have in mind, even if you only know your budget or the type of memorial. We can suggest options and explain the costs.',
  ],
  [
    'Can you check my cemetery’s requirements?',
    'Yes. Share the cemetery name and location, plus the plot or section if you know it. We can check size and material restrictions and help with approval.',
  ],
  [
    'Can I send you a photo of a memorial I like?',
    'Yes. Attach a photo or sketch to your message and tell us what you like about it. You can also include a link to a saved design.',
  ],
  [
    'How long will my memorial take to make?',
    'After you approve the design, bronze plaques typically take 4–6 weeks and granite headstones 6–10 weeks. We can confirm delivery and installation timing for your cemetery.',
  ],
];

export default function ContactPage() {
  const baseUrl = 'https://forevershining.org';
  const canonicalUrl = `${baseUrl}/contact`;

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ContactPage',
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: 'Contact Forever Shining Memorial Specialists',
        description:
          'Contact Forever Shining for help choosing a memorial, personalizing a design, pricing, or delivery.',
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Contact',
            item: canonicalUrl,
          },
        ],
      },
      {
        '@type': 'Organization',
        '@id': `${baseUrl}#organization`,
        name: 'Forever Shining',
        url: baseUrl,
        telephone: '+61 8 6191 0396',
        email: 'admin@forevershining.com.au',
        contactPoint: [
          {
            '@type': 'ContactPoint',
            telephone: '+1-647-388-0931',
            contactType: 'customer service',
            areaServed: ['US', 'CA'],
            availableLanguage: ['English'],
          },
          {
            '@type': 'ContactPoint',
            telephone: '+61-8-6191-0396',
            contactType: 'customer service',
            areaServed: ['AU', 'Global'],
            availableLanguage: ['English'],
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
      <MemorialPublicHeader activeType="contact" />

      <main
        id="main-content"
        className="day:bg-[#f8f6f0] day:text-[#1d1a17] min-h-screen bg-[#0d0c0b] text-white transition-colors"
      >
        {/* ========================================================================= */}
        {/* 1. HERO HEADER                                                            */}
        {/* ========================================================================= */}
        <section className="day:border-[#e2dad0] day:bg-none day:bg-[#f1ede3] relative border-b border-white/10 bg-gradient-to-b from-[#171614] to-[#0f0e0c]">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
            <nav
              className="day:text-[#756c62] mb-6 flex items-center gap-2 text-sm text-[#8c8275]"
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
              <span className="day:text-[#1d1a17] font-medium text-[#e4dbcd]">
                Contact
              </span>
            </nav>

            <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">
              Let’s talk about your memorial
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed sm:text-lg">
              We can help you choose a design, check cemetery requirements and
              prepare a personalised quote. You don’t need to have everything
              decided before getting in touch.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 lg:hidden">
              <a
                href="#offices"
                className="flex items-center justify-center gap-2 rounded-sm border border-current py-3 text-sm font-medium"
              >
                <PhoneIcon className="size-4" />
                Call us
              </a>
              <a
                href="#cemetery-review"
                className="day:bg-[#211d18] day:text-white rounded-sm bg-[#cfac6c] py-3 text-center text-sm font-medium text-black"
              >
                Send a message
              </a>
            </div>
            <ul className="mt-6 flex flex-wrap gap-5 lg:justify-between">
              {benefits.map(({ icon: Icon, title }) => (
                <li
                  key={title}
                  className="hidden items-center gap-2 text-sm last:flex lg:flex"
                >
                  <Icon
                    aria-hidden="true"
                    className="day:text-[#84601d] size-5 text-[#cfac6c]"
                  />
                  {title}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="mx-auto grid max-w-7xl items-start gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[1.35fr_1fr] lg:gap-16 lg:px-8 lg:py-12">
          <section
            id="cemetery-review"
            className="day:bg-white day:border-[#e6dfd4] min-w-0 scroll-mt-24 rounded-sm border border-white/10 bg-white/5 p-5 sm:p-8"
          >
            <h2 className="font-serif text-3xl">How can we help?</h2>
            <p className="mt-2 mb-6 leading-relaxed opacity-80">
              A few words are enough. If you’ve already saved a design, include
              its link or design ID.
            </p>
            <ContactForm />
          </section>
          <aside>
            <Image
              src="/visuals/bibra-lake-workshop.webp"
              alt="A craftsperson working on a floral engraving in polished granite"
              width={1100}
              height={619}
              sizes="(min-width: 1024px) 480px, 100vw"
              className="w-full rounded-sm"
            />
            <h2 className="mt-5 font-serif text-3xl">Talk to our team</h2>
            <p className="mt-2 leading-relaxed opacity-80">
              Whether you’re choosing a first design or checking the wording of
              an inscription, we can talk it through with you.
            </p>
            <div id="offices" className="scroll-mt-24">
              {offices.map((office) => (
                <section
                  key={office.region}
                  className="day:border-[#dfd6c6] mt-5 border-t border-white/15 pt-5"
                >
                  <h3 className="font-serif text-2xl">{office.region}</h3>
                  <address className="mt-2 space-y-2 text-sm not-italic">
                    <a
                      href={office.phoneHref}
                      className="flex min-h-11 items-center gap-3 text-xl font-semibold hover:underline"
                    >
                      <PhoneIcon className="size-5" />
                      {office.phone}
                    </a>
                    <a
                      href={'mailto:' + office.email}
                      className="flex items-center gap-3 hover:underline"
                    >
                      <EnvelopeIcon className="size-5 shrink-0" />
                      {office.email}
                    </a>
                    <p className="flex items-center gap-3">
                      <ClockIcon className="size-5 shrink-0" />
                      {office.hours}
                    </p>
                    <p className="flex items-start gap-3">
                      <MapPinIcon className="size-5 shrink-0" />
                      {office.address.join(', ')}
                    </p>
                  </address>
                </section>
              ))}
            </div>
          </aside>
        </div>
        <section className="mx-auto max-w-4xl px-5 pt-4 pb-16">
          <h2 className="mb-6 font-serif text-3xl">Before you get in touch</h2>
          {questions.map(([question, answer]) => (
            <details
              key={question}
              className="day:border-[#dfd6c6] group border-t border-white/15 last:border-b"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-medium">
                {question}
                <PlusIcon className="size-5 shrink-0 group-open:rotate-45" />
              </summary>
              <p className="max-w-2xl pb-5 leading-relaxed opacity-80">
                {answer}
              </p>
            </details>
          ))}
          <div className="mt-7 flex flex-wrap gap-6 text-sm underline underline-offset-4">
            <Link href="/designs">Browse designs</Link>
            <Link href="/select-product">Open 3D Studio</Link>
          </div>
        </section>
      </main>

      <HomeFooter />
    </>
  );
}
