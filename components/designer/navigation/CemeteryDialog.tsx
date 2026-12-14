'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import { data } from '#/app/_internal/_data';
import { useDesignerProductConversion } from './useDesignerProductConversion';
import DefaultCemeteryButton from '#/components/DefaultCemeteryButton';
import {
  cemeteryRegions,
  cemeteryGuideHref,
} from '#/lib/cemetery-requirements';
import {
  cemeteries,
  cemeteryProductCategory,
  compatible,
  matchesCemeteryQuery,
  type Selection,
} from '#/lib/cemetery-check';
import { useDefaultCemetery } from '#/lib/use-default-cemetery';

const regions = cemeteryRegions.map((region) => ({
  ...region,
  cemeteries: [...region.cemeteries].sort(
    (a, b) =>
      a.location.localeCompare(b.location, 'en') ||
      a.name.localeCompare(b.name, 'en'),
  ),
}));
const link = 'text-[#ecd39b] day:text-[#74551d] underline underline-offset-2';
const row =
  'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left hover:bg-neutral-500/10 focus-visible:outline-offset-[-2px]';

export function cemeteryProducts(entry: (typeof cemeteries)[number]) {
  const categories = new Set<string | undefined>(
    entry.sizes.map((size) =>
      size.dimensions
        ? cemeteryProductCategory(size.dimensions.product)
        : size.referenceCategory,
    ),
  );
  return data.products.filter((item) => categories.has(item.category));
}

export default function CemeteryDialog({
  initialId,
  showProducts = false,
  appliedPreset,
  selection,
  product,
  upright,
  review,
  onSelect,
  onClose,
}: {
  initialId?: string;
  showProducts?: boolean;
  appliedPreset?: string;
  selection?: Selection | null;
  product?: string;
  upright: boolean;
  review: string;
  onSelect: (value: Selection | null) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [query, setQuery] = useState('');
  const [id, setId] = useState(initialId);
  const favorite = useDefaultCemetery();
  const current = cemeteries.find((c) => c.id === id);
  const [productsOpen, setProductsOpen] = useState(showProducts);
  const { selectProduct } = useDesignerProductConversion({
    productId: product ?? null,
  });
  const options = current ? cemeteryProducts(current) : [];
  const search = query.trim();
  const results = regions
    .map((region) => ({
      ...region,
      cemeteries: region.cemeteries.filter((c) =>
        matchesCemeteryQuery(query, c.name, c.location, region.name, region.id),
      ),
    }))
    .filter((region) => region.cemeteries.length);
  const params = new URLSearchParams(review);
  if (current) params.set('cemetery', current.id);
  if (current?.id !== selection?.id) params.delete('preset');

  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => {
    dialog.current
      ?.querySelector<HTMLElement>('[data-initial-focus]')
      ?.focus({ preventScroll: true });
  }, [id, productsOpen]);

  function choose(value: Selection | null) {
    dialog.current?.close();
    if (value?.id !== selection?.id || value?.preset !== selection?.preset)
      onSelect(value);
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      className="day:border-[#dfd7ca] day:bg-[#f7f4ee] day:text-[#1a1714] m-auto w-[calc(100%_-_2rem)] max-w-lg overflow-hidden rounded-xl border border-white/15 bg-[#161412] p-0 font-sans text-sm text-white shadow-xl backdrop:bg-black/60"
    >
      <div className="flex max-h-[85dvh] flex-col gap-3 p-4 sm:p-5">
        <div className="flex shrink-0 items-center justify-between gap-2">
          <h2 id={titleId} className="text-lg font-medium">
            {productsOpen
              ? 'Change product'
              : (current?.name ?? 'Choose a cemetery')}
          </h2>
          <button
            type="button"
            className="size-9 shrink-0 rounded-md text-xl hover:bg-neutral-500/10"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        {current && productsOpen ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium">
                {current.name}
                <span className="block text-xs font-normal">
                  {current.location}
                </span>
              </p>
              <button
                type="button"
                className={link + ' min-h-9 shrink-0 text-xs'}
                data-initial-focus
                onClick={() => setProductsOpen(false)}
              >
                Back to details
              </button>
            </div>
            <p className="day:text-neutral-700 text-xs leading-relaxed text-neutral-300">
              You’ll stay in Select Size. Product settings and dimensions may
              change. Check the material and size for your plot.
            </p>
            <ul className="min-h-0 space-y-2 overflow-y-auto overscroll-contain">
              {options.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={item.id === product}
                    aria-current={item.id === product || undefined}
                    className={
                      row +
                      ' border border-neutral-500/30 disabled:border-[#b68a40] disabled:bg-[#b68a40]/10'
                    }
                    onClick={() => {
                      if (current.id !== selection?.id)
                        onSelect({ id: current.id });
                      dialog.current?.close();
                      const query =
                        current.id === selection?.id && appliedPreset
                          ? new URLSearchParams({
                              cemetery: current.id,
                              cemeterySize: appliedPreset,
                            })
                          : undefined;
                      selectProduct(item.id, query);
                    }}
                  >
                    <Image
                      src={'/webp/products/' + item.image}
                      alt=""
                      width={60}
                      height={60}
                      unoptimized
                      className="size-12 shrink-0 rounded-md object-contain sm:size-16"
                    />
                    <span className="flex-1 font-medium">{item.name}</span>
                    {item.id === product ? (
                      <span className="day:text-[#74551d] text-xs text-[#ecd39b]">
                        Current
                      </span>
                    ) : (
                      <span aria-hidden="true">→</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : current ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span>{current.location}</span>
              <button
                type="button"
                data-initial-focus
                className={link}
                onClick={() => setId(undefined)}
              >
                Change cemetery
              </button>
              {options.length > 0 && (
                <button
                  type="button"
                  className={link + ' min-h-9'}
                  onClick={() => setProductsOpen(true)}
                >
                  Change product
                </button>
              )}
            </div>
            <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain">
              <p className="text-xs">
                Choose a size to check your design. Your dimensions stay
                unchanged.
              </p>
              {current.sizes.map((s) => {
                const enabled =
                  s.presetId &&
                  s.dimensions &&
                  compatible(s.dimensions.product, product, upright);
                const content = (
                  <span>
                    {s.label}
                    <strong className="block font-medium">{s.value}</strong>
                  </span>
                );
                return enabled ? (
                  <button
                    type="button"
                    key={s.label}
                    className={
                      row +
                      ' border border-neutral-500/40 aria-pressed:border-[#b68a40]'
                    }
                    aria-pressed={
                      selection?.id === current.id &&
                      selection.preset === s.presetId
                    }
                    onClick={() =>
                      choose({ id: current.id, preset: s.presetId })
                    }
                  >
                    {content}
                    <span aria-hidden="true">
                      {selection?.id === current.id &&
                      selection.preset === s.presetId
                        ? '✓'
                        : '→'}
                    </span>
                  </button>
                ) : (
                  <div
                    key={s.label}
                    className="rounded-lg bg-neutral-500/10 p-3"
                  >
                    {content}
                    <p className="mt-1 text-xs">
                      {s.dimensions
                        ? 'Different memorial type'
                        : 'Reference only'}
                    </p>
                  </div>
                );
              })}
              <button
                type="button"
                className={link}
                onClick={() => choose({ id: current.id })}
              >
                Use cemetery without size limits
              </button>
              <p className="text-xs leading-relaxed">{current.details}</p>
              <DefaultCemeteryButton cemeteryId={current.id} />
            </div>
          </>
        ) : (
          <>
            <input
              data-initial-focus
              type="search"
              aria-label="Search cemeteries"
              placeholder="Cemetery, city or country"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full shrink-0 rounded-lg border border-neutral-500/40 bg-transparent px-3 py-2 text-base"
            />
            <div
              className="min-h-0 overflow-y-auto overscroll-contain"
              key={search}
            >
              {results.map((region) => (
                <div key={region.id}>
                  <h3 className="day:text-[#74551d] px-3 py-2 text-xs font-semibold tracking-wide text-[#ecd39b] uppercase">
                    {region.name}
                  </h3>
                  {region.cemeteries.map((c) => (
                    <button
                      type="button"
                      key={c.id}
                      className={row}
                      onClick={() => setId(c.id)}
                    >
                      <span>
                        {c.name}
                        <span className="block text-xs opacity-75">
                          {c.location}
                        </span>
                      </span>
                      <span className="text-xs">
                        {selection?.id === c.id
                          ? 'Selected'
                          : favorite === c.id
                            ? 'Saved'
                            : '→'}
                      </span>
                    </button>
                  ))}
                </div>
              ))}
              {!results.length && (
                <p role="status" className="p-3">
                  No matching cemetery. Try a city or ask us to check your plot.
                </p>
              )}
            </div>
          </>
        )}
        {!productsOpen && (
          <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-t border-neutral-500/30 pt-3 text-xs">
            <button type="button" className={link} onClick={() => choose(null)}>
              Design without a cemetery
            </button>
            <a
              className={link}
              target="_blank"
              rel="noopener"
              href={cemeteryGuideHref(
                current?.id,
                current?.id === selection?.id ? selection?.preset : undefined,
              )}
            >
              Rules & sources ↗
            </a>
            <a
              className={link}
              target="_blank"
              rel="noopener"
              href={'/contact?' + params + '#cemetery-review'}
            >
              Check my plot ↗
            </a>
          </div>
        )}
      </div>
    </dialog>
  );
}
