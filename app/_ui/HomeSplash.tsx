import Link from 'next/link';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import MemorialFlagshipCard from '#/components/MemorialFlagshipCard';
import { getDesignerProductStepHref } from '#/lib/designer-product-routes';
import { getProductPriceSamples } from '#/lib/server/product-pricing';
import {
  featuredHeadstoneShapeHref,
  featuredHeadstoneShapes,
} from '#/lib/home-headstone-shapes';
import HomeMemorialCarousel from './HomeMemorialCarousel';
import HomeMemorialPrice from './HomeMemorialPrice';

export default async function HomeSplash() {
  const prices = await getProductPriceSamples([
    ...new Set(
      featuredHeadstoneShapes.map(
        ({ studioProductId = '4' }) => studioProductId,
      ),
    ),
    '5',
    '34',
    '30',
    '32',
    '2350',
  ]);
  const priceDetails = (productId: string) => {
    const sample = prices[productId];
    return sample ? <HomeMemorialPrice sample={sample} /> : null;
  };

  const slides = featuredHeadstoneShapes.map(
    ({ id, label, studioRender, studioProductId = '4', studioDescription }) => (
      <MemorialFlagshipCard
        key={id}
        href={featuredHeadstoneShapeHref(studioProductId, id)}
        name={label}
        src={`/visuals/home-carousel/${studioRender}`}
        description={studioDescription}
        title={`Personalize ${label.replace('-Shaped', '-shaped')}`}
        actionVariant="outline"
        priceDetails={priceDetails(studioProductId)}
        imageFillsFrame
      />
    ),
  );
  slides.splice(
    1,
    0,
    <MemorialFlagshipCard
      key="bronze-plaque"
      href={getDesignerProductStepHref('select-shape', '5')}
      name="Bronze Plaque"
      description="Cast bronze plaques with polished natural bronze details, custom-coloured backgrounds and a protective lacquer finish."
      src="/visuals/home-carousel/bronze-plaque-doves.webp"
      title="Design a Bronze Plaque"
      priceDetails={priceDetails('5')}
      actionVariant="outline"
      imageFillsFrame
    />,
  );
  slides.splice(
    3,
    0,
    <MemorialFlagshipCard
      key="traditional-engraved-plaque"
      href={getDesignerProductStepHref('select-shape', '34')}
      name="Traditional Engraved Plaque"
      description="Traditionally engraved plaques in a range of durable natural stones and colours, with a finish made to last."
      src="/visuals/home-carousel/engraved-plaque-bronze.webp"
      title="Design a Traditionally Engraved Plaque"
      priceDetails={priceDetails('34')}
      actionVariant="outline"
      imageFillsFrame
    />,
  );
  slides.splice(
    5,
    0,
    <MemorialFlagshipCard
      key="laser-etched-black-granite-plaque"
      href={getDesignerProductStepHref('select-shape', '30')}
      name="Laser-Etched Black Granite Plaque"
      description="Precise laser engraving of intricate images, motifs, logos and photographs on granite surfaces."
      src="/visuals/home-carousel/laser-plaque.webp"
      title="Personalize a Laser-etched Granite Plaque"
      priceDetails={priceDetails('30')}
      actionVariant="outline"
      imageFillsFrame
    />,
  );
  slides.splice(
    7,
    0,
    <MemorialFlagshipCard
      key="full-color-plaque"
      href={getDesignerProductStepHref('select-shape', '32')}
      name="Full-color Plaque"
      description="Full-colour porcelain plaques with kiln-fired designs, combining vibrant colours, durability and long-lasting quality."
      src="/visuals/home-carousel/colour-plaque.webp"
      title="Create a Full-colour Plaque"
      priceDetails={priceDetails('32')}
      actionVariant="outline"
      imageFillsFrame
    />,
  );
  slides.push(
    <MemorialFlagshipCard
      key="stainless-steel-urn"
      href={getDesignerProductStepHref('select-shape', '2350')}
      name="Stainless Steel Inlaid Urn"
      description="Personalized stainless steel urns with full-colour porcelain inlays featuring intricate images, motifs and photographs."
      src="/visuals/home-carousel/heart-urn.webp"
      title="Personalize a Stainless Steel Urn"
      priceDetails={priceDetails('2350')}
      actionVariant="outline"
      imageFillsFrame
    />,
  );
  slides.unshift(
    <MemorialFlagshipCard
      key="twin-gable"
      href={featuredHeadstoneShapeHref('100', 'twin-gable')}
      name="Twin Gable Full Monument"
      description="Two gables crown a shared black granite base, with a separate tablet and ledger for each person."
      src="/visuals/home-carousel/twin-gable.webp"
      title="Personalize Twin Gable"
      actionVariant="outline"
      imageFillsFrame
      priority
    />,
  );
  return (
    <section
      aria-labelledby="home-heading"
      className="day:border-[#bdb4a6] day:bg-none day:bg-[#f1ede3] relative flex flex-col overflow-hidden border-b border-[#cfac6c]/20 bg-[#100d09]"
    >
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pt-8 pb-12 sm:px-6 sm:pt-12 sm:pb-16 lg:px-8 lg:pb-20">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
          <div className="flex max-w-xl flex-col items-start text-left">
            {/* Category / Craftsmanship pill */}
            <span className="day:border-[#d0c2ad] day:bg-[#e8e0d1] day:text-[#74551d] mb-4 inline-flex items-center gap-1.5 rounded-full border border-[#cfac6c]/40 bg-[#cfac6c]/10 px-3.5 py-1 text-xs font-semibold tracking-wider text-[#e6cb8b] uppercase">
              Handcrafted Precision · 3D Online Studio
            </span>

            <h1
              id="home-heading"
              className="day:text-[#1d1a17] !mb-0 scroll-mt-24 !pb-0 font-serif text-[2.25rem] leading-[1.10] tracking-[-0.025em] text-[#f4eee4] sm:text-[2.85rem] lg:text-5xl lg:leading-[1.08]"
            >
              Design a Custom Headstone
              <br className="hidden lg:block" /> or Memorial Plaque
            </h1>

            <div className="day:text-[#5c544a] mt-5 max-w-lg space-y-3 text-base leading-7 text-pretty text-[#bdb3a5] sm:text-lg sm:leading-8">
              <p>
                Choose your stone and shape, then add an inscription, motifs,
                and your own photo. Adjust the dimensions to meet your{' '}
                <Link
                  href="/memorials/cemetery-requirements"
                  className="day:text-[#74551d] font-medium text-[#e6cb8b] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  local cemetery’s requirements
                </Link>
                .
              </p>
              <p>
                Preview your design in 3D with live pricing. Save or share it,
                or order your custom headstone or memorial plaque when you’re
                ready.
              </p>
            </div>

            {/* Dual Action CTAs */}
            <div className="relative z-20 mt-7 flex w-full flex-col gap-3 sm:mt-8 sm:flex-row sm:items-center">
              <Link
                href="/select-product"
                prefetch={false}
                className="day:bg-[#1d1a17] day:text-white day:hover:bg-[#342e26] inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-[#cfac6c] px-6 py-3 text-center text-sm font-semibold tracking-[0.015em] text-[#1d1a17] shadow-sm transition-all hover:bg-[#e0c48c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6f511c]"
                aria-label="Design your memorial in 3D"
              >
                <span>Start designing in 3D</span>
                <ArrowRightIcon className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/designs"
                className="day:border-[#b8ad9e] day:bg-white day:text-[#1d1a17] day:hover:bg-[#f1ede3] day:focus-visible:outline-[#6f511c] inline-flex min-h-12 items-center justify-center rounded-sm border border-white/35 bg-white/5 px-5 py-3 text-center text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#cfac6c]"
              >
                Browse ready designs
              </Link>
            </div>
          </div>

          <HomeMemorialCarousel slides={slides} />
        </div>
      </div>
    </section>
  );
}
