'use client';
import { useState, useEffect, useRef, type ReactNode } from 'react';
import { ArrowLeftIcon, ArrowRightIcon } from '@heroicons/react/24/outline';
export default function GalleryCarousel({
  children,
  label,
  items,
}: {
  children: ReactNode;
  label: string;
  items: 'products' | 'templates';
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollBack, setCanScrollBack] = useState(false);
  const [canScrollForward, setCanScrollForward] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const update = () => {
      setCanScrollBack(track.scrollLeft > 1);
      setCanScrollForward(
        track.scrollLeft + track.clientWidth < track.scrollWidth - 1,
      );
    };
    const observer = new ResizeObserver(update);
    observer.observe(track);
    track.addEventListener('scroll', update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      track.removeEventListener('scroll', update);
    };
  }, [children]);

  const scroll = (direction: number) => {
    const track = trackRef.current;
    if (!track || track.children.length < 2) return;
    track.scrollBy({
      left:
        direction *
        (track.children[1].getBoundingClientRect().left -
          track.children[0].getBoundingClientRect().left),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  };

  return (
    <div>
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 className="day:text-[#1a1714] font-serif text-xl text-white md:text-2xl">
          {label}
        </h2>
        {(canScrollBack || canScrollForward) && (
          <div className="flex shrink-0 items-center gap-1.5 pb-0.5">
            {[-1, 1].map((direction) => (
              <button
                key={direction}
                type="button"
                aria-label={`${direction === -1 ? 'Previous' : 'Next'} ${items} in ${label}`}
                disabled={direction === -1 ? !canScrollBack : !canScrollForward}
                onClick={() => scroll(direction)}
                className="day:border-[#d6cebf] day:bg-white day:text-[#3f3830] day:hover:border-[#9a742f] day:hover:bg-[#9a742f]/10 day:hover:text-[#9a742f] flex size-8 items-center justify-center rounded-lg border border-white/20 bg-white/[0.04] text-white/85 transition-all hover:border-[#c49a45] hover:bg-[#c49a45]/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a742f] disabled:cursor-not-allowed disabled:opacity-25"
              >
                {direction === -1 ? (
                  <ArrowLeftIcon className="size-4" />
                ) : (
                  <ArrowRightIcon className="size-4" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
      <div
        ref={trackRef}
        role="region"
        aria-label={`${label} ${items}`}
        tabIndex={0}
        className="-mx-1 grid snap-x snap-mandatory scroll-px-1 auto-cols-[84%] grid-flow-col items-stretch gap-3 overflow-x-auto overscroll-x-contain p-1 pb-2 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-[#9a742f] sm:auto-cols-[calc((100%-12px)/2)] md:auto-cols-[calc((100%-16px)/2)] md:gap-4 xl:auto-cols-[calc((100%-32px)/3)] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </div>
  );
}
