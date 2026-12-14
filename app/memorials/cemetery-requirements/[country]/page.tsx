import { notFound } from 'next/navigation';
import Link from 'next/link';
import HomeFooter from '#/app/_ui/HomeFooter';
import MemorialPublicHeader from '#/components/MemorialPublicHeader';
import CemeteryList from './CemeteryList';
import type { Metadata } from 'next';
import {
  cemeteryRegions,
  cemeteryRequirementsPath,
} from '#/lib/cemetery-requirements';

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

const linkClass =
  'day:text-[#74551d] font-medium text-[#ecd39b] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4';

export default async function CemeteryRegulationsGuide({ params }: Props) {
  const region = await getRegion(params);
  const countryName = region.id === 'usa' ? 'the USA' : region.name;
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-[60] focus:bg-white focus:px-4 focus:py-2 focus:text-black"
      >
        Skip to main content
      </a>
      <MemorialPublicHeader activeType="guide" />
      <main
        id="main-content"
        className="day:bg-[#f7f4ee] day:text-[#1d1a17] min-h-screen bg-[#0c0b0a] text-white"
      >
        <CemeteryList key={region.id} region={region} title={countryName} />
        <div className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
          <section className="mt-12">
            <h2 className="font-serif text-3xl">How cemetery approval works</h2>
            <ol className="mt-5 grid gap-6 sm:grid-cols-3">
              {[
                [
                  'Find your cemetery',
                  'Check the rules for your section and plot. Keep the plot number handy if you have it.',
                ],
                [
                  'Design your memorial',
                  'Choose a style and add your inscription. Where available, you can start with a published size.',
                ],
                [
                  'Confirm the details',
                  'Our team can check the material, dimensions and installation rules and prepare a drawing for cemetery approval.',
                ],
              ].map(([heading, copy], i) => (
                <li
                  key={heading}
                  className="day:border-[#cbbb9d] border-t border-white/25 pt-4"
                >
                  <h3 className="font-serif text-xl">
                    <span className="day:text-[#74551d] mr-3 text-[#ecd39b]">
                      0{i + 1}
                    </span>
                    {heading}
                  </h3>
                  <p className="day:text-neutral-700 mt-2 text-sm leading-relaxed text-neutral-300">
                    {copy}
                  </p>
                </li>
              ))}
            </ol>
          </section>
          <section className="mt-12 max-w-3xl">
            <h2 className="mb-4 font-serif text-3xl">Common questions</h2>
            {[
              [
                'What if my cemetery isn’t listed?',
                'Send us the cemetery name, location and any plot details you have. We can check the requirements with the cemetery.',
              ],
              [
                'Does a listed size guarantee approval?',
                'No. A maximum sets an upper limit. A catalogue size is a specific option. Both depend on your section, plot and cemetery approval.',
              ],
              [
                'Can I choose any material or installer?',
                'Some sections require a particular material, foundation or installer. Check the linked cemetery rules and confirm these details before ordering.',
              ],
              [
                'Can I start without a cemetery?',
                'Yes. You can choose a cemetery later in the Select Size step of the designer.',
              ],
            ].map(([question, answer]) => (
              <details
                key={question}
                className="day:border-[#d8cfc2] border-t border-white/20"
              >
                <summary className="cursor-pointer py-4 font-medium">
                  {question}
                </summary>
                <p className="pb-5 leading-relaxed">{answer}</p>
              </details>
            ))}
            <Link
              href="/select-product"
              className={`mt-4 inline-block ${linkClass}`}
            >
              Start designing without a cemetery →
            </Link>
          </section>
        </div>
      </main>
      <HomeFooter />
    </>
  );
}
