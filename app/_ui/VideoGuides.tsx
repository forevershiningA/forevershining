'use client';
import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { PlayIcon } from '@heroicons/react/24/solid';
import type catalog from '#/app/_internal/video-guides.json';

type Guide = Omit<(typeof catalog)[number], 'transcript' | 'featured'>;
const control =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-current/30 hover:border-[#bc9554] focus-visible:outline-2';
const path = '/memorials/video-guides';

function durationLabel(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
export function GuidePlayer({
  guide,
  modal = false,
}: {
  guide: Guide;
  modal?: boolean;
}) {
  return (
    <div className="grid items-center gap-4 sm:grid-cols-[auto_1fr] sm:gap-8">
      <video
        key={guide.src}
        src={guide.src}
        poster={guide.poster}
        controls
        playsInline
        autoPlay={modal}
        preload="none"
        aria-label={guide.title}
        className="mx-auto aspect-[9/16] h-[min(52dvh,117vw)] w-auto max-w-full rounded-sm bg-black sm:h-[min(72dvh,37rem,60vw)]"
      />
      <div className="min-w-0">
        <p className="day:text-[#74551d] text-sm font-medium text-[#e6cb8b]">
          {guide.category}
        </p>
        {modal ? (
          <h2
            id="playing-guide"
            className="mt-1 font-serif text-2xl sm:text-4xl"
          >
            {guide.title}
          </h2>
        ) : (
          <h1 className="mt-2 font-serif text-4xl lg:text-5xl">
            {guide.title}
          </h1>
        )}
        <p className="mt-3 max-w-md leading-relaxed text-pretty">
          {guide.description}
        </p>
        <Link
          prefetch={false}
          href={guide.href}
          className="day:bg-[#1d1a17] day:text-white mt-5 inline-flex min-h-11 items-center rounded-sm bg-[#cfac6c] px-5 py-3 text-sm font-semibold text-[#181611] hover:opacity-90"
        >
          {guide.action} →
        </Link>
        {modal && (
          <Link
            prefetch={false}
            href={path + '/' + guide.slug}
            className="mt-3 block py-2 text-sm underline underline-offset-4"
          >
            Guide and transcript
          </Link>
        )}
      </div>
    </div>
  );
}

export default function VideoGuides({
  guides,
  home = false,
}: {
  guides: Guide[];
  home?: boolean;
}) {
  const CardHeading = home ? 'h3' : 'h2';
  const rail = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [category, setCategory] = useState('All guides');
  const [index, setIndex] = useState<number | null>(null);
  const visible =
    category === 'All guides'
      ? guides
      : guides.filter((g) => g.category === category);
  const current = index === null ? null : visible[index];
  function move(delta: number) {
    if (index !== null) {
      setIndex((index + delta + visible.length) % visible.length);
      return;
    }
    const row = rail.current;
    if (!row || row.children.length < 2) return;
    const last = row.scrollWidth - row.clientWidth;
    const step =
      row.children[1].getBoundingClientRect().left -
      row.getBoundingClientRect().left +
      row.scrollLeft;
    row.scrollTo({
      left:
        delta < 0 && row.scrollLeft < 2
          ? last
          : delta > 0 && row.scrollLeft >= last - 2
            ? 0
            : row.scrollLeft + delta * step,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }
  function arrows(player = false) {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={player ? 'Play previous guide' : 'Scroll guides left'}
          className={control}
          onClick={() => move(-1)}
        >
          <ChevronLeftIcon className="size-5" />
        </button>
        <button
          type="button"
          aria-label={player ? 'Play next guide' : 'Scroll guides right'}
          className={control}
          onClick={() => move(1)}
        >
          <ChevronRightIcon className="size-5" />
        </button>
      </div>
    );
  }
  return (
    <>
      {home ? (
        <div className="mb-6 flex items-end justify-between gap-3">
          <div>
            <h2
              id="tutorial-heading"
              className="font-serif text-3xl leading-tight lg:text-4xl"
            >
              How to Design Your Memorial Online
            </h2>
            <p className="day:text-[#625a51] mt-2 text-sm text-white/80 sm:text-base">
              Choose a style, personalize the details and review your design in
              3D.
            </p>
          </div>
          <div className="hidden sm:block">{arrows()}</div>
        </div>
      ) : (
        <div
          role="group"
          aria-label="Filter video guides"
          className="mb-7 flex flex-wrap gap-2"
        >
          {['All guides', ...new Set(guides.map((g) => g.category))].map(
            (c) => (
              <button
                type="button"
                key={c}
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className="min-h-11 rounded-sm border border-current/25 px-4 text-sm hover:border-[#bc9554] aria-pressed:border-[#cfac6c] aria-pressed:bg-[#cfac6c] aria-pressed:text-[#181611]"
              >
                {c}
              </button>
            ),
          )}
        </div>
      )}
      <div
        ref={rail}
        className={
          home
            ? 'flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none]'
            : 'grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
        }
      >
        {visible.map((g, i) => (
          <article
            key={g.slug}
            className={
              home
                ? 'w-[57%] shrink-0 snap-start sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)] xl:w-[calc((100%-4rem)/5)]'
                : 'min-w-0'
            }
          >
            <button
              type="button"
              aria-label={'Play ' + g.title + ', ' + durationLabel(g.duration)}
              onClick={() => {
                setIndex(i);
                dialog.current?.showModal();
                dialog.current?.scrollTo(0, 0);
              }}
              className="group relative block aspect-[9/16] w-full overflow-hidden rounded-md bg-[#211d19] focus-visible:outline-2 focus-visible:outline-offset-[-3px]"
            >
              <Image
                src={g.poster}
                alt=""
                fill
                sizes="(min-width:1280px) 231px, (min-width:1024px) 24vw, (min-width:640px) 32vw, 57vw"
                className="object-cover"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/60 via-transparent to-transparent">
                <span className="flex size-12 items-center justify-center rounded-full border border-white/60 bg-black/70 text-white group-hover:bg-[#cfac6c] group-hover:text-black">
                  <PlayIcon className="ml-1 size-6" />
                </span>
              </span>
              <span className="absolute right-2 bottom-2 rounded-sm bg-black/80 px-2 py-1 text-xs text-white tabular-nums">
                {durationLabel(g.duration)}
              </span>
            </button>
            <CardHeading className="mt-3 font-serif text-lg leading-tight sm:text-xl">
              <Link
                prefetch={false}
                className="underline-offset-4 hover:underline"
                href={path + '/' + g.slug}
              >
                {g.title}
              </Link>
            </CardHeading>
          </article>
        ))}
      </div>
      {home && (
        <div className="mt-5 flex items-center justify-between sm:justify-center">
          <Link
            href={path}
            prefetch={false}
            className="inline-flex min-h-11 items-center border-b border-[#bc9554] text-sm font-semibold"
          >
            View All Video Guides →
          </Link>
          <div className="sm:hidden">{arrows()}</div>
        </div>
      )}
      <dialog
        ref={dialog}
        onClose={() => setIndex(null)}
        aria-labelledby="playing-guide"
        className="day:bg-[#f8f6f0] day:text-[#1d1a17] m-auto max-h-[95dvh] w-[min(94vw,52rem)] rounded-md bg-[#191713] p-4 text-white backdrop:bg-black/80 sm:p-6"
      >
        <div className="mb-3 flex items-center justify-between">
          {arrows(true)}
          <span aria-live="polite" className="text-sm">
            {(index ?? 0) + 1} / {visible.length}
          </span>
          <button
            type="button"
            aria-label="Close video"
            className={control}
            onClick={() => dialog.current?.close()}
          >
            <XMarkIcon className="size-5" />
          </button>
        </div>
        {current && <GuidePlayer guide={current} modal />}
      </dialog>
    </>
  );
}
