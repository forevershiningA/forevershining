'use client';

import { useState } from 'react';
import styles from './HomeMemorialCarousel.module.css';
import Image from 'next/image';
import Link from 'next/link';
import { memorialMask } from './memorial-masks';
import MemorialPrice from '#/components/MemorialPrice';
import type { ProductPriceSample } from '#/lib/types/pricing';
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';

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
  const { href, src, name, actionLabel } = slides[active];
  const maskImage = memorialMask(src);

  return (
    <section
      aria-label="Memorial styles"
      aria-roledescription="carousel"
      className="relative isolate mx-auto w-full max-w-[34rem] min-w-0 text-[#241d17]"
    >
      <Link
        href={href}
        prefetch={false}
        aria-label={actionLabel + ': ' + name}
        className={styles.product}
      >
        <Image
          key={src}
          src={src}
          fill
          alt={name}
          priority={active === 0}
          sizes="(max-width: 576px) 100vw, 544px"
          className="object-contain"
          style={{ maskImage }}
        />
      </Link>
      {/* Stack captions in one grid cell so the tallest sets the height. */}
      <div className="mt-4 grid">
        {slides.map((slide, index) => (
          <div
            key={slide.href}
            className="col-start-1 row-start-1 self-center"
            style={{ visibility: index === active ? 'visible' : 'hidden' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <h2 className="font-serif text-lg">
                <strong>{slide.title ?? slide.name}</strong>
              </h2>
              {slide.sample && <MemorialPrice sample={slide.sample} />}
            </div>
            <p className="mt-2 min-h-10 text-sm leading-5">
              {slide.description}
            </p>
          </div>
        ))}
      </div>
      <Link
        href={href}
        prefetch={false}
        className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-sm bg-[#241d17] px-4 py-2 text-center text-sm font-semibold text-white hover:bg-[#443527]"
      >
        {actionLabel}
        <ArrowRightIcon className="size-4" aria-hidden="true" />
      </Link>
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
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex aspect-[4/3] items-center justify-between">
          <button
            type="button"
            onClick={() => setActive((index) => (index + total - 1) % total)}
            aria-label="Previous memorial"
            className={controlClass + ' max-sm:-translate-x-2'}
          >
            <ChevronLeftIcon className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setActive((index) => (index + 1) % total)}
            aria-label="Next memorial"
            className={controlClass + ' max-sm:translate-x-2'}
          >
            <ChevronRightIcon className="size-5" aria-hidden="true" />
          </button>
          <span
            role="status"
            className="absolute top-0 right-0 rounded-full bg-[#171410] px-2.5 py-1 text-xs font-medium text-white tabular-nums"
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
