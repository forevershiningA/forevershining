import Link from 'next/link';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import { getDesignerProductStepHref } from '#/lib/designer-product-routes';
import { getProductPriceSamples } from '#/lib/server/product-pricing';
import {
  featuredHeadstoneShapeHref,
  featuredHeadstoneShapes,
} from '#/lib/home-headstone-shapes';
import HomeMemorialCarousel, {
  type MemorialSlide,
} from './HomeMemorialCarousel';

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
  const slides: MemorialSlide[] = featuredHeadstoneShapes.map(
    ({
      id,
      label,
      studioRender,
      studioProductId = '4',
      studioDescription,
    }) => ({
      href: featuredHeadstoneShapeHref(studioProductId, id),
      name: label,
      src: `/visuals/home-carousel/${studioRender}`,
      description: studioDescription,
      actionLabel: 'View Headstone Designs',
      sample: prices[studioProductId],
    }),
  );
  slides.splice(1, 0, {
    href: getDesignerProductStepHref('select-shape', '5'),
    name: 'Bronze Plaque',
    description:
      'Choose a border and background color to frame raised bronze lettering and emblems.',
    src: '/visuals/home-carousel/bronze-plaque-doves.webp',
    title: 'Cast Bronze Memorial Plaque',
    actionLabel: 'Choose a Plaque Shape',
    sample: prices['5'],
  });
  slides.splice(3, 0, {
    href: getDesignerProductStepHref('select-shape', '34'),
    name: 'Traditional Engraved Plaque',
    description:
      'Choose a natural stone color and personalize the inscription with a name, dates, and a short verse.',
    src: '/visuals/home-carousel/engraved-plaque-bronze.webp',
    title: 'Engraved Stone Memorial Plaque',
    actionLabel: 'Choose a Plaque Shape',
    sample: prices['34'],
  });
  slides.splice(5, 0, {
    href: getDesignerProductStepHref('select-shape', '30'),
    name: 'Laser-Etched Black Granite Plaque',
    description:
      'Add a laser-etched portrait and inscription to polished black granite.',
    src: '/visuals/home-carousel/laser-plaque.webp',
    title: 'Laser-Etched Granite Plaque',
    actionLabel: 'Choose a Plaque Shape',
    sample: prices['30'],
  });
  slides.splice(7, 0, {
    href: getDesignerProductStepHref('select-shape', '32'),
    name: 'Full-color Plaque',
    description:
      'Pair a favorite photograph with a personal message on a kiln-fired porcelain memorial plaque.',
    src: '/visuals/home-carousel/colour-plaque.webp',
    title: 'Full-Color Porcelain Plaque',
    actionLabel: 'Choose a Plaque Shape',
    sample: prices['32'],
  });
  slides.push({
    href: getDesignerProductStepHref('select-shape', '2350'),
    name: 'Stainless Steel Inlaid Urn',
    description:
      'Personalize the enamel inlay with a photograph, a name, and a short dedication.',
    src: '/visuals/home-carousel/heart-urn.webp',
    title: 'Stainless Steel Cremation Urn',
    actionLabel: 'Choose an Urn Style',
    sample: prices['2350'],
  });
  slides.unshift({
    href: featuredHeadstoneShapeHref('100', 'twin-gable'),
    name: 'Twin Chapel',
    description:
      'A chapel-style companion monument in black granite. Each person has a separate upright tablet and a granite slab covering the grave.',
    src: '/visuals/home-carousel/twin-gable.webp',
    title: 'Twin Chapel',
    actionLabel: 'View Twin Chapel Designs',
  });
  return (
    <section
      aria-labelledby="home-heading"
      className="day:border-[#bdb4a6] day:bg-none day:bg-[#f1ede3] relative flex flex-col overflow-hidden border-b border-[#cfac6c]/20 bg-[#100d09]"
    >
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
          <div className="flex max-w-xl flex-col items-start text-left">
            <h1
              id="home-heading"
              className="day:text-[#1d1a17] !mb-0 scroll-mt-24 !pb-0 font-serif text-[2.25rem] leading-[1.10] tracking-[-0.025em] text-[#f4eee4] sm:text-[2.85rem] lg:text-5xl lg:leading-[1.08]"
            >
              Design a Memorial That Tells Their Story
            </h1>
            <p className="day:text-[#5c544a] mt-4 max-w-lg text-base leading-relaxed text-pretty text-[#d3cabb] sm:text-lg">
              Personalize a headstone, plaque or monument in 3D. Add photos and
              inscriptions, see the price change as you design, and share your
              design with family.
            </p>
            {/* Dual Action CTAs */}
            <div className="relative z-20 mt-5 flex w-full flex-col gap-2 sm:mt-6 sm:flex-row sm:items-center">
              <Link
                href="/select-product"
                prefetch={false}
                className="day:bg-[#1d1a17] day:text-white day:hover:bg-[#342e26] inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-[#cfac6c] px-6 py-3 text-center text-sm font-semibold tracking-[0.015em] text-[#1d1a17] shadow-sm transition-all hover:bg-[#e0c48c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6f511c]"
              >
                <span>Design a Memorial</span>
                <ArrowRightIcon className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/designs"
                prefetch={false}
                className="day:border-[#b8ad9e] day:bg-white day:text-[#1d1a17] day:hover:bg-[#f1ede3] day:focus-visible:outline-[#6f511c] inline-flex min-h-12 items-center justify-center rounded-sm border border-white/35 bg-white/5 px-5 py-3 text-center text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#cfac6c]"
              >
                Browse Memorial Designs
              </Link>
            </div>
          </div>

          <HomeMemorialCarousel slides={slides} />
        </div>
      </div>
    </section>
  );
}
