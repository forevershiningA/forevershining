import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightIcon, BookOpenIcon } from '@heroicons/react/24/outline';
import MemorialPublicHeader from '#/components/MemorialPublicHeader';
import HomeFooter from '#/app/_ui/HomeFooter';
import { GuideStructuredData } from '#/lib/guide-seo';

type Props = {
  seo: { path: string; title: string; description: string };
  image: string;
  alt: string;
  sections: { title: string; text: string }[];
};

export default function MemorialGuide({ seo, image, alt, sections }: Props) {
  const pricing = seo.path === '/memorials/pricing';
  return (
    <>
      <GuideStructuredData {...seo} />
      <a
        href="#main-content"
        className="fixed top-4 left-4 z-[10001] -translate-y-24 rounded-md bg-[#cfac6c] px-4 py-2 font-semibold text-slate-950 focus:translate-y-0"
      >
        Skip to main content
      </a>
      <MemorialPublicHeader />
      <main
        id="main-content"
        data-seo-page="true"
        data-memorials-page="true"
        className="day:bg-[#f8f6f0] day:text-[#1d1a17] min-h-screen bg-[#0d0c0b] text-white"
      >
        <section className="day:border-[#e2dad0] day:bg-none day:bg-[#f1ede3] border-b border-white/10 bg-gradient-to-b from-[#171614] to-[#0f0e0c]">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
            <nav
              aria-label="Breadcrumb"
              className="day:text-[#665d52] mb-6 flex flex-wrap gap-2 text-sm text-[#b8ad9e]"
            >
              <Link href="/" className="hover:underline">
                Home
              </Link>
              <span aria-hidden="true">/</span>
              <Link href="/memorials" className="hover:underline">
                Memorials
              </Link>
              <span aria-hidden="true">/</span>
              <span
                aria-current="page"
                className="day:text-[#1d1a17] font-medium text-[#e4dbcd]"
              >
                {pricing ? 'Pricing Guide' : 'Buying Guide'}
              </span>
            </nav>
            <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-14">
              <div>
                <span className="day:border-[#d0c2ad] day:bg-[#e8e0d1] day:text-[#74551d] mb-4 inline-flex items-center gap-1.5 rounded-full border border-[#cfac6c]/40 bg-[#cfac6c]/10 px-3.5 py-1 text-xs font-semibold tracking-wider text-[#e6cb8b] uppercase">
                  <BookOpenIcon className="size-4" aria-hidden="true" />
                  Memorial guides
                </span>
                <h1 className="font-serif text-3xl leading-[1.12] tracking-tight sm:text-4xl lg:text-5xl">
                  {seo.title}
                </h1>
                <p className="day:text-[#5c544a] mt-5 max-w-xl text-base leading-relaxed text-[#c3bbb0] sm:text-lg sm:leading-8">
                  {seo.description}
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href={pricing ? '/contact' : '/memorials#choose-product'}
                    className="day:bg-[#1d1a17] day:text-white day:hover:bg-[#342e26] inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-[#cfac6c] px-6 py-3 text-sm font-semibold text-[#181611] hover:bg-[#dfc185]"
                  >
                    {pricing ? 'Request a quote' : 'Browse memorials'}
                    <ArrowRightIcon className="size-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href={
                      pricing ? '/memorials/buying-guide' : '/memorials/pricing'
                    }
                    className="day:border-[#c8beaf] day:hover:bg-[#e4ddcf] inline-flex min-h-12 items-center justify-center rounded-sm border border-white/20 px-6 py-3 text-sm font-medium hover:bg-white/5"
                  >
                    {pricing ? 'Buying guide' : 'Pricing guide'}
                  </Link>
                </div>
              </div>
              <div className="day:border-[#e2dad0] day:bg-white rounded-sm border border-white/10 bg-[#161513] p-3 shadow-lg sm:p-5">
                <Image
                  src={image}
                  alt={alt}
                  width={800}
                  height={600}
                  priority
                  sizes="(max-width: 1023px) 95vw, 460px"
                  className="aspect-[4/3] w-full rounded-sm object-cover"
                />
              </div>
            </div>
          </div>
        </section>
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          {sections.map(({ title, text }, index) => (
            <section
              key={title}
              className="day:border-[#e2dad0] grid gap-3 border-b border-white/10 py-7 last:border-0 lg:grid-cols-[2fr_3fr] lg:gap-14 lg:py-9"
            >
              <h2 className="flex items-baseline gap-4 font-serif text-2xl sm:text-3xl">
                <span
                  aria-hidden="true"
                  className="day:text-[#805e23] font-sans text-sm font-semibold text-[#cfac6c]"
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                {title}
              </h2>
              <p className="day:text-[#5c544a] max-w-prose leading-7 text-[#c3bbb0]">
                {text}
              </p>
            </section>
          ))}
          <Link
            className="day:text-[#74551d] my-5 inline-flex items-center gap-2 font-medium text-[#ecd39b] hover:underline"
            href="/memorials/cemetery-requirements"
          >
            Check cemetery requirements{' '}
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </main>
      <HomeFooter />
    </>
  );
}
