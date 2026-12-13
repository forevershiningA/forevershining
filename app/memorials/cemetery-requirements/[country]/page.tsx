import { notFound } from 'next/navigation';
import Link from 'next/link';
import HomeFooter from '#/app/_ui/HomeFooter';
import MemorialPublicHeader from '#/components/MemorialPublicHeader';
import CemeteryList from './CemeteryList';
import type { Metadata } from 'next';
import { cemeteryRegions, cemeteryRequirementsPath, cemeteryReviewPath } from '#/lib/cemetery-requirements';

type Props = { params: Promise<{ country: string }> };

export function generateStaticParams() {
  return cemeteryRegions.map(({ id }) => ({ country: id }));
}

async function getRegion(params: Props['params']) {
  const { country } = await params;
  const region = cemeteryRegions.find(({ id }) => id === country);
  if (!region) notFound();
  return region;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, name } = await getRegion(params);
  const countryName = id === 'usa' ? 'the USA' : name;
  return {
    title: `Cemetery Headstone Requirements in ${countryName}`,
    description: `See published headstone and plaque dimensions by cemetery and section in ${countryName}. Request a plot-specific review before ordering.`,
    alternates: { canonical: cemeteryRequirementsPath + '/' + id },
  };
}

const linkClass = 'day:text-[#74551d] font-medium text-[#ecd39b] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4';

export default async function CemeteryRegulationsGuide({ params }: Props) {
  const region = await getRegion(params);
  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-[60] focus:bg-white focus:px-4 focus:py-2 focus:text-black">
        Skip to main content
      </a>
      <MemorialPublicHeader activeType="guide" />
      <main id="main-content" className="day:bg-[#f7f4ee] day:text-[#1d1a17] min-h-screen bg-[#0c0b0a] text-white">
        <section className="day:border-[#bdb4a6] day:bg-[#eee9df] day:bg-none border-b border-white/10 bg-gradient-to-b from-[#171614] to-[#0f0e0c]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-x-3 text-sm">
            <Link href="/" className={linkClass}>Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/memorials" className={linkClass}>Memorials</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Cemetery Requirements</span>
          </nav>
          <h1 className="max-w-3xl font-serif text-3xl font-light tracking-tight sm:text-5xl">
            Cemetery Requirements for Headstones and Plaques
          </h1>
          <p className="day:text-[#625a51] mt-4 max-w-2xl leading-relaxed text-[#c3bbb0] sm:text-lg">
            Find published sizes by cemetery and memorial type. Send us the cemetery name
            and, if you have them, the section and plot number. We’ll confirm the rules for
            your site and help prepare the drawing for cemetery approval.
          </p>
          <Link className={linkClass} href="/select-product">Start designing without a cemetery</Link>
          <nav aria-label="Countries" className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
            {cemeteryRegions.map(({ id, name }) => (
              <Link
                key={id}
                href={cemeteryRequirementsPath + '/' + id}
                aria-current={region.id === id ? 'page' : undefined}
                className={`rounded-sm border px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  region.id === id
                    ? 'day:border-[#74551d] day:bg-[#74551d] day:text-white border-[#ecd39b] bg-[#ecd39b] text-[#1d1a17]'
                    : 'day:border-[#b8ad9e] day:text-[#1d1a17] day:hover:bg-white border-white/35 hover:bg-white/10'
                }`}
              >
                {id === 'usa' ? 'USA' : name}
              </Link>
            ))}
          </nav>
        </div>
        </section>

        <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8 lg:pb-16">
          <section aria-labelledby={region.id} className="mt-12">
            <h2 id={region.id} className="scroll-mt-8 font-serif text-3xl">{region.name}</h2>
            <CemeteryList key={region.id} cemeteries={region.cemeteries} />
          </section>

          <section aria-labelledby="before-you-order" className="day:border-neutral-200 mt-12 border-t border-white/15 pt-8">
            <h2 id="before-you-order" className="font-serif text-3xl">Can’t find your cemetery?</h2>
            <p className="day:text-neutral-700 mt-4 max-w-2xl leading-relaxed text-neutral-300">
              Share the cemetery name, any plot details you have and a link to your saved design
              if you’ve started one. Our team checks the permitted dimensions, material,
              inscription, base and installation requirements with the cemetery. We can then
              prepare a dimensioned drawing for its approval before manufacture.
            </p>
            <Link href={cemeteryReviewPath} className={`mt-5 inline-block ${linkClass}`}>
              Request a cemetery check →
            </Link>
          </section>
        </div>
      </main>
      <HomeFooter />
    </>
  );
}
