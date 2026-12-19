'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import DefaultCemeteryButton from '#/components/DefaultCemeteryButton';
import { matchesCemeteryQuery } from '#/lib/cemetery-check';
import {
  cemeteryRegions,
  cemeteryRequirementsPath,
  cemeteryReviewPath,
} from '#/lib/cemetery-requirements';
import CemeteryProducts from './CemeteryProducts';

type Region = (typeof cemeteryRegions)[number];
type Entry = Region['cemeteries'][number];
type CemeteryPhoto = { cemeteryId: string; alt: string } & (
  | { src: string }
  | { file: string; author: string; license: string }
);
const photos: Record<string, CemeteryPhoto> = {
  usa: {
    cemeteryId: 'green-wood',
    file: 'Green-Wood_Cemetery_Graves_under_a_tree.jpg',
    author: 'TCY',
    license: '3.0',
    alt: 'Historic headstones under a broad tree canopy',
  },
  canada: {
    cemeteryId: 'beechwood-ottawa',
    file: 'Beechwood_Cemetery_in_Ottawa.jpg',
    author: 'Suwannee.payne',
    license: '3.0',
    alt: 'A stone obelisk and headstones among trees in autumn',
  },
  australia: {
    cemeteryId: 'pinnaroo-valley',
    src: '/gallery/pinnaroo-002.webp',
    alt: 'A black granite plaque with laser-etched portraits set into the lawn',
  },
};
const linkClass =
  'day:text-[#74551d] font-medium text-[#ecd39b] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4';
const presets = (entry: Entry) =>
  entry.sizes.filter((s) => s.dimensions && s.presetId).length;

export default function CemeteryList({
  region,
  title,
}: {
  region: Region;
  title: string;
}) {
  const [query, setQuery] = useState('');
  const [onlySizes, setOnlySizes] = useState(false);
  const [active, setActive] = useState('');
  const term = query.trim();
  const photo = photos[region.id];
  const pictured = region.cemeteries.find(
    (entry) => entry.id === photo?.cemeteryId,
  );
  const match = (entry: Entry) =>
    (!onlySizes || presets(entry) > 0) &&
    matchesCemeteryQuery(term, entry.name, entry.location);
  const entries = region.cemeteries.filter(match);
  const other = term
    ? cemeteryRegions
        .filter((r) => r.id !== region.id)
        .flatMap((r) =>
          r.cemeteries.filter(match).map((entry) => ({ entry, country: r })),
        )
    : [];
  const checkHref =
    term && !entries.length && !other.length
      ? '/contact?cemeteryName=' + encodeURIComponent(term) + '#cemetery-review'
      : cemeteryReviewPath;
  useEffect(() => {
    try {
      document.cookie =
        'guide-country=' +
        region.id +
        '; Path=/memorials/cemetery-requirements; Max-Age=15552000; SameSite=Lax';
    } catch {
      // Country navigation also works when cookies are disabled.
    }
    const sync = () => {
      const id = window.location.hash.slice(1);
      if (!region.cemeteries.some((c) => c.id === id)) return;
      setQuery('');
      setOnlySizes(false);
      setActive(id);
      requestAnimationFrame(() =>
        document.getElementById(id)?.scrollIntoView(),
      );
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [region]);

  return (
    <>
      <section id={region.id} className="day:bg-[#eee9df] bg-[#171614]">
        <div className="mx-auto grid max-w-7xl items-center gap-5 px-4 py-5 sm:px-6 sm:py-8 lg:grid-cols-[3fr_2fr] lg:gap-10 lg:px-8">
          <div className="peer/search">
            <nav
              aria-label="Breadcrumb"
              className="mb-4 flex flex-wrap gap-2 text-xs sm:text-sm"
            >
              <Link href="/" className={linkClass}>
                Home
              </Link>
              <span aria-hidden="true">/</span>
              <Link href="/memorials" className={linkClass}>
                Memorials
              </Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Cemetery Requirements</span>
            </nav>
            <h1 className="font-serif text-3xl tracking-tight sm:text-5xl">
              Cemetery Requirements<span className="sr-only"> in {title}</span>
            </h1>
            <p className="day:text-[#544c42] mt-2 text-[#ddd6ca] sm:text-lg">
              Check what your cemetery allows, choose a memorial that meets its
              requirements, and personalize it in our 3D designer.
            </p>
            <nav
              aria-label="Countries"
              className="mt-5 grid grid-cols-3 gap-2 sm:flex"
            >
              {cemeteryRegions.map(({ id, name }) => (
                <Link
                  key={id}
                  href={cemeteryRequirementsPath + '/' + id}
                  aria-current={region.id === id ? 'page' : undefined}
                  className={
                    'rounded-md border py-3 text-center text-sm font-medium sm:px-6 ' +
                    (region.id === id
                      ? 'day:border-[#74551d] day:bg-[#74551d] day:text-white border-[#ecd39b] bg-[#ecd39b] text-neutral-950'
                      : 'day:border-[#b8ad9e] day:hover:bg-white border-white/35 hover:bg-white/10')
                  }
                >
                  {id === 'usa' ? 'USA' : name}
                </Link>
              ))}
            </nav>
            <label className="relative mt-3 block max-w-xl">
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute top-4 left-4 size-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="10" cy="10" r="7" />
                <path d="M15 15L22 22" />
              </svg>
              <input
                id="cemetery-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search cemeteries"
                placeholder={
                  'Cemetery, city or ' +
                  (region.id === 'canada' ? 'province' : 'state') +
                  '…'
                }
                className="day:border-[#c9bead] day:bg-white day:placeholder:text-neutral-600 h-13 w-full rounded-lg border border-white/30 bg-neutral-900 pr-4 pl-12 shadow-sm placeholder:text-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-2"
              />
            </label>
          </div>
          {photo && pictured && (
            <figure className="day:border-[#e2dad0] day:bg-white day:shadow-xl rounded-sm border border-white/12 bg-[#161513] p-3 shadow-2xl max-lg:peer-has-[input:not(:placeholder-shown)]/search:hidden lg:p-5">
              <div className="day:border-[#ece5d9] day:bg-[#f6f3ed] relative aspect-video overflow-hidden rounded-sm border border-white/10 bg-[#0e0d0c] lg:aspect-[4/3]">
                <Image
                  src={
                    'src' in photo
                      ? photo.src
                      : `/visuals/cemetery-requirements/${pictured.id}.webp`
                  }
                  alt={photo.alt}
                  fill
                  priority
                  sizes="(min-width: 1280px) 470px, (min-width: 1024px) 38vw, 100vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="day:text-[#6a6053] mt-4 text-xs text-white/60">
                <span className="day:text-[#1d1a17] block font-serif text-lg font-medium text-white sm:text-xl">
                  {pictured.name}
                </span>
                <span className="mt-1 block">
                  {pictured.location}, {region.name}
                </span>
                {'src' in photo ? (
                  <span className="mt-1 block text-xs">
                    Forever Shining gallery
                  </span>
                ) : (
                  <span className="mt-1 block text-xs">
                    Photo by{' '}
                    <a
                      className="underline underline-offset-2"
                      href={`https://commons.wikimedia.org/wiki/File:${photo.file}`}
                    >
                      {photo.author}
                    </a>
                    {' · '}
                    <a
                      className="underline underline-offset-2"
                      href={`https://creativecommons.org/licenses/by-sa/${photo.license}/`}
                    >
                      CC BY-SA {photo.license}
                    </a>
                    {' · Cropped'}
                  </span>
                )}
              </figcaption>
            </figure>
          )}
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <section aria-label="Cemetery results">
          <div className="my-3 flex flex-wrap items-center justify-between gap-x-4 text-sm">
            <p role="status">
              {entries.length}{' '}
              {entries.length === 1 ? 'cemetery' : 'cemeteries'} in{' '}
              {region.id === 'usa' ? 'the United States' : region.name}
              {other.length > 0 ? ' · ' + other.length + ' elsewhere' : ''}
            </p>
            <label className="flex min-h-11 cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                className="size-4 accent-[#886625]"
                checked={onlySizes}
                onChange={(e) => setOnlySizes(e.target.checked)}
              />
              Sizes available in designer
            </label>
          </div>
          {entries.length === 0 && (
            <div className="mb-4">
              <p>No matches in {title} with these filters.</p>
              <button
                className={linkClass + ' min-h-11'}
                onClick={() => {
                  setQuery('');
                  setOnlySizes(false);
                }}
              >
                Clear filters
              </button>
            </div>
          )}
          <div className="day:divide-[#e4ddd2] day:bg-white divide-y divide-white/15 rounded-lg bg-[#171717] shadow-sm">
            {entries.map((entry) => {
              const {
                id,
                name,
                location,
                sizes,
                details,
                source,
                sourceLabel,
              } = entry;
              const count = presets(entry);
              const open = active === id;
              return (
                <article key={id} id={id} className="scroll-mt-4">
                  <h2>
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={id + '-panel'}
                      onClick={(e) => {
                        setActive(open ? '' : id);
                        const url = new URL(window.location.href);
                        if (url.hash !== '#' + id || open)
                          url.searchParams.delete('size');
                        url.hash = open ? '' : id;
                        window.history.replaceState(null, '', url);
                        if (!open) {
                          const button = e.currentTarget;
                          requestAnimationFrame(() =>
                            button.scrollIntoView({ block: 'nearest' }),
                          );
                        }
                      }}
                      className="day:hover:bg-[#fbf9f5] grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-4 text-left hover:bg-white/5 focus-visible:outline-2 sm:grid-cols-[1fr_auto_auto] sm:gap-x-8 sm:px-6"
                    >
                      <span>
                        <span className="block font-serif text-xl sm:text-2xl">
                          {name}
                        </span>
                        <span className="day:text-neutral-600 mt-1 block text-sm text-neutral-400">
                          {location}
                        </span>
                      </span>
                      <span
                        className={
                          'col-start-1 row-start-2 text-sm sm:col-start-2 sm:row-start-1 ' +
                          (count
                            ? 'day:text-[#74551d] font-medium text-[#ecd39b]'
                            : 'day:text-neutral-600 text-neutral-400')
                        }
                      >
                        {count
                          ? count +
                            (count === 1 ? ' size' : ' sizes') +
                            ' in designer'
                          : 'Published guidelines'}
                      </span>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        className={
                          'col-start-2 row-span-2 row-start-1 size-5 sm:col-start-3 sm:row-span-1 ' +
                          (open ? 'rotate-180' : '')
                        }
                      >
                        <path d="m4 7 6 6 6-6" />
                      </svg>
                    </button>
                  </h2>
                  <div
                    id={id + '-panel'}
                    hidden={!open}
                    className="px-4 pb-5 sm:px-6"
                  >
                    <div className="day:bg-[#f7f4ee] flex flex-wrap items-center justify-between gap-3 rounded-md bg-white/5 p-4">
                      <p className="max-w-3xl text-sm leading-relaxed">
                        {details}
                      </p>
                      <DefaultCemeteryButton cemeteryId={id} />
                    </div>
                    <CemeteryProducts cemeteryId={id} sizes={sizes} />
                    <a
                      href={source}
                      rel="nofollow noopener noreferrer"
                      target="_blank"
                      className={linkClass + ' inline-block py-2 text-sm'}
                    >
                      {sourceLabel} ↗
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
          {other.length > 0 && (
            <section className="mt-6">
              <h2 className="font-serif text-2xl">
                Matches in other countries
              </h2>
              {other.map(({ entry, country }) => (
                <Link
                  key={entry.id}
                  href={
                    cemeteryRequirementsPath + '/' + country.id + '#' + entry.id
                  }
                  className={linkClass + ' block py-3'}
                >
                  {entry.name} · {entry.location}, {country.name} →
                </Link>
              ))}
            </section>
          )}
        </section>
        {entries.length > 2 && (
          <a
            href="#cemetery-search"
            className={linkClass + ' mt-3 inline-block py-3 text-sm'}
          >
            ↑ Back to search
          </a>
        )}
        <section
          id="before-you-order"
          className="day:bg-[#eee9df] mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-white/5 p-5 sm:p-8"
        >
          <div>
            <h2 className="font-serif text-2xl">
              Not sure what your cemetery allows?
            </h2>
            <p className="mt-2 text-sm">
              Share the cemetery name and any plot details. We’ll help confirm
              the rules before you order.
            </p>
          </div>
          <Link
            href={checkHref}
            className="day:bg-[#74551d] day:text-white rounded-md bg-[#ecd39b] px-5 py-3 text-sm font-medium text-neutral-950 hover:underline"
          >
            Request a cemetery check →
          </Link>
        </section>
      </div>
    </>
  );
}
