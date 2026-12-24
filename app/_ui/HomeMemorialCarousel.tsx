'use client';

import { useState } from 'react';
import MemorialFlagshipCard from '#/components/MemorialFlagshipCard';
import MemorialPrice from '#/components/MemorialPrice';
import type { ProductPriceSample } from '#/lib/types/pricing';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';

export type MemorialSlide = {
  href: string;
  name: string;
  src: string;
  title?: string;
  description: string;
  actionLabel: string;
  sample?: ProductPriceSample | null;
};

const controlClass =
  'pointer-events-auto grid size-11 place-items-center rounded-full border border-white/60 bg-[#171410] text-white shadow-md hover:bg-[#342e26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#cfac6c]';

export default function HomeMemorialCarousel({
  slides,
}: {
  slides: MemorialSlide[];
}) {
  const [active, setActive] = useState(0);
  const total = slides.length;

  if (!total) return null;
  const { sample, ...card } = slides[active];

  return (
    <section
      aria-label="Memorial styles"
      aria-roledescription="carousel"
      className="relative isolate min-w-0"
    >
      <MemorialFlagshipCard
        {...card}
        key={card.href}
        actionVariant="outline"
        imageFillsFrame
        priority={active === 0}
        prefetch={false}
        priceDetails={sample && <MemorialPrice sample={sample} />}
      />
      <noscript>
        <ul>
          {slides.slice(1).map((slide) => (
            <li key={slide.href}>
              <a href={slide.href}>{slide.title ?? slide.name}</a>
            </li>
          ))}
        </ul>
      </noscript>
      {total > 1 && (
        <div className="pointer-events-none absolute inset-x-5 top-5 z-10 flex aspect-[4/3] items-center justify-between">
          <button
            type="button"
            onClick={() => setActive((index) => (index + total - 1) % total)}
            aria-label="Previous memorial"
            className={controlClass + ' -translate-x-3'}
          >
            <ChevronLeftIcon className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setActive((index) => (index + 1) % total)}
            aria-label="Next memorial"
            className={controlClass + ' translate-x-3'}
          >
            <ChevronRightIcon className="size-5" aria-hidden="true" />
          </button>
          <span
            role="status"
            className="absolute right-2 bottom-1 rounded-full bg-[#171410] px-2.5 py-1 text-xs font-medium text-white tabular-nums"
          >
            <span className="sr-only">
              Style {active + 1} of {total}
            </span>
            <span aria-hidden="true">
              {active + 1} / {total}
            </span>
          </span>
        </div>
      )}
    </section>
  );
}
