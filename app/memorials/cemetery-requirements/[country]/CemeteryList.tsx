'use client';

import { useState } from 'react';
import DefaultCemeteryButton from '#/components/DefaultCemeteryButton';
import type { cemeteryRegions } from '#/lib/cemetery-requirements';
import CemeteryProducts from './CemeteryProducts';

const linkClass =
  'day:text-[#74551d] font-medium text-[#ecd39b] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4';

export default function CemeteryList({
  cemeteries,
}: {
  cemeteries: (typeof cemeteryRegions)[number]['cemeteries'];
}) {
  const [query, setQuery] = useState('');
  const words = query.toLowerCase().split(/[\s,]+/);
  const matches = cemeteries.filter(({ name, location }) => {
    const text = (name + ' ' + location).toLowerCase();
    return words.every((word) => text.includes(word));
  });

  return (
    <>
      <div className="my-5 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Search cemeteries"
          placeholder="Search by cemetery, city, state or province"
          className="day:bg-white day:border-[#d8cfc2] day:placeholder:text-neutral-600 w-full max-w-lg rounded-lg border border-white/25 bg-white/5 px-4 py-3 placeholder:text-neutral-400 focus-visible:outline-2 focus-visible:outline-[#ad8949]"
        />
        <span role="status" className="text-sm">
          {matches.length === 0
            ? 'No matching cemeteries'
            : matches.length === 1
              ? '1 cemetery'
              : matches.length + ' cemeteries'}
        </span>
      </div>
      <div className="grid gap-6">
        {matches.map(
          ({ id, name, location, sizes, details, source, sourceLabel }) => (
            <article
              id={id}
              key={id}
              className="day:border-[#e4ddd2] day:bg-white day:shadow-sm flex scroll-mt-8 flex-col rounded-sm border border-white/10 bg-[#171717] p-5 sm:p-6"
            >
              <h3 className="font-serif text-xl">{name}</h3>
              <p className="day:text-neutral-600 mt-1 text-sm text-neutral-400">
                {location}
              </p>
              <CemeteryProducts cemeteryId={id} sizes={sizes} />
              <p className="day:text-neutral-600 mb-4 text-sm leading-relaxed text-neutral-400">
                {details}
              </p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
                <a href={source} rel="nofollow" className={linkClass}>
                  {sourceLabel}
                </a>
                <DefaultCemeteryButton cemeteryId={id} />
              </div>
            </article>
          ),
        )}
      </div>
    </>
  );
}
