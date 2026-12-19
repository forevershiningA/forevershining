'use client';

import { useEffect, useState } from 'react';

interface ThumbnailModalProps {
  src: string;
  /** Full-size image shown in the modal. Falls back to src if not provided. */
  fullSrc?: string;
  alt?: string;
  /** Tailwind size classes for the thumbnail. Defaults to 'h-24 w-24'. */
  thumbSize?: string;
}

export function ThumbnailModal({
  src,
  fullSrc,
  alt = 'Design preview',
  thumbSize = 'h-32 w-32',
}: ThumbnailModalProps) {
  const modalSrc = fullSrc || src;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        aria-label="View full-size design"
      >
        <img
          src={src}
          alt={alt}
          className={`${thumbSize} cursor-pointer rounded bg-gray-100 object-contain transition-opacity hover:opacity-80 dark:bg-gray-700`}
        />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Design preview"
        >
          <div
            className="relative w-full max-w-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setOpen(false)}
              className="absolute -top-8 right-0 text-2xl leading-none font-bold text-white hover:text-gray-300"
              aria-label="Close"
            >
              ×
            </button>
            <img
              src={modalSrc}
              alt={alt}
              className="max-h-[80vh] w-full rounded-lg object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </>
  );
}
