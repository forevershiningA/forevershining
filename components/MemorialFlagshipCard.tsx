import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRightIcon } from '@heroicons/react/24/outline';

type Props = {
  href: string;
  name: string;
  title?: string;
  src: string;
  badge?: string;
  description?: string;
  price?: string | null;
  priceDetails?: ReactNode;
  actionLabel?: string;
  actionVariant?: 'filled' | 'outline';
  priority?: boolean;
  imageFillsFrame?: boolean;
};

export default function MemorialFlagshipCard({
  href,
  name,
  title = name,
  src,
  badge,
  description,
  price,
  priceDetails,
  actionVariant = 'filled',
  actionLabel = actionVariant === 'outline' ? 'Customize this style in 3D' : 'Customize this Style in 3D',
  priority,
  imageFillsFrame,
}: Props) {
  return (
    <div className="day:border-[#e2dad0] day:bg-white day:shadow-xl relative flex h-full flex-col overflow-hidden rounded-sm border border-white/12 bg-[#161513] p-5 shadow-2xl">
      <Link
        href={href}
        aria-label={`${actionLabel}: ${name}`}
        className="day:border-[#ece5d9] day:bg-[#f6f3ed] relative block aspect-[4/3] w-full shrink-0 overflow-hidden rounded-sm border border-white/10 bg-[#0e0d0c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#cfac6c]"
      >
        <Image
          src={src}
          alt={name}
          fill
          priority={priority}
          className={`transition-transform duration-700 hover:scale-105 ${imageFillsFrame ? 'object-cover' : 'object-contain p-4'}`}
          sizes="(max-width: 1024px) 100vw, 500px"
        />
        {badge && (
          <div className="day:border-[#d5c9b7] day:bg-white/90 day:text-[#70521c] absolute top-3 left-3 rounded-full border border-white/20 bg-black/70 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#e8cf94] uppercase backdrop-blur-xs">
            {badge}
          </div>
        )}
      </Link>
      {priceDetails && (
        <div className="pointer-events-none absolute inset-x-6 top-3 flex justify-center sm:top-6">
          {priceDetails}
        </div>
      )}

      <div className="my-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="day:text-[#1d1a17] font-serif text-lg font-medium text-white sm:text-xl">
            {title}
          </h2>
          {description && (
            <p className="day:text-[#6a6053] mt-1 text-xs text-white/60">
              {description}
            </p>
          )}
        </div>

        {price && (
          <div className="text-right">
            <span className="day:text-[#7a7063] block text-[11px] uppercase tracking-wider text-white/50">
              Starting from
            </span>
            <span className="day:text-[#1d1a17] font-serif text-xl font-semibold text-[#f0d89f]">
              {price}
            </span>
          </div>
        )}
      </div>

      <Link
        href={href}
        className={`mt-auto flex min-h-10 w-full items-center justify-center gap-2 rounded-sm border px-4 py-2.5 font-semibold transition-colors ${
          actionVariant === 'outline'
            ? 'day:border-neutral-400 day:text-[#1d1a17] day:hover:bg-neutral-100 day:focus-visible:outline-[#6f511c] border-white/35 text-sm text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#cfac6c]'
            : 'day:border-[#1d1a17] day:bg-[#1d1a17] day:text-white day:hover:bg-[#342e26] day:hover:text-white border-[#cfac6c]/60 bg-[#cfac6c]/15 text-xs tracking-wider text-[#f5dfae] uppercase hover:bg-[#cfac6c] hover:text-[#14120f]'
        }`}
      >
        <span>{actionLabel}</span>
        <ArrowRightIcon className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}
