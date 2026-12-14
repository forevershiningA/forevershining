import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { data } from '#/app/_internal/_data';
import { cemeteryProductCategory } from '#/lib/cemetery-check';
import type { CemeterySize } from '#/lib/cemetery-requirements';
import { getDesignerProductStepHref } from '#/lib/designer-product-routes';

export default function CemeteryProducts({
  cemeteryId,
  sizes,
}: {
  cemeteryId: string;
  sizes: CemeterySize[];
}) {
  const [selected, setSelected] = useState(0);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const syncFromHash = () => {
      if (window.location.hash !== '#' + cemeteryId) return;
      setExpanded(true);
      const preset = new URLSearchParams(window.location.search).get('size');
      const index = sizes.findIndex((size) => size.presetId === preset);
      if (index >= 0) setSelected(index);
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [cemeteryId, sizes]);
  const canSwitch =
    sizes.length > 1 &&
    sizes.every(
      (size) =>
        size.presetId &&
        size.dimensions?.product === sizes[0].dimensions?.product,
    );

  return (
    <div className="day:border-[#e4ddd2] my-4 space-y-4 border-y border-white/15 py-4">
      {canSwitch && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Choose a size</legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size, index) => (
              <label key={size.presetId} className="cursor-pointer">
                <input
                  type="radio"
                  name={cemeteryId}
                  checked={selected === index}
                  onChange={() => setSelected(index)}
                  className="peer sr-only"
                />
                <span className="day:border-[#d8cfc2] day:peer-checked:bg-[#74551d] day:peer-checked:text-white day:peer-checked:border-[#74551d] block rounded-lg border border-white/25 px-3 py-2 text-sm font-medium tabular-nums peer-checked:border-[#ecd39b] peer-checked:bg-[#ecd39b] peer-checked:text-neutral-950 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
                  <span className="block text-xs">{size.shortLabel}</span>
                  <span className="block text-base">
                    {size.value.split(' (')[0]}
                  </span>
                  {size.value.includes(' (') && (
                    <span className="block text-xs">
                      {size.value.split(' (')[1].slice(0, -1)}
                    </span>
                  )}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {(canSwitch ? [sizes[selected]] : sizes).map((size) => (
        <div key={canSwitch ? cemeteryId : size.label}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-sm">{size.label}</p>
            <span
              className={
                size.dimensions && size.presetId
                  ? 'day:bg-[#f3ead8] day:text-[#74551d] rounded-sm bg-[#ecd39b]/15 px-2 py-0.5 text-xs font-medium text-[#ecd39b]'
                  : 'day:bg-neutral-100 day:text-neutral-700 rounded-sm bg-white/10 px-2 py-0.5 text-xs text-neutral-300'
              }
            >
              {size.dimensions && size.presetId
                ? size.rule === 'maximum'
                  ? 'Maximum size'
                  : 'Catalogue size'
                : 'Published guidelines'}
            </span>
          </div>
          {!canSwitch && (
            <p className="mt-1 font-semibold tabular-nums">{size.value}</p>
          )}
          <ProductGrid
            cemeteryId={cemeteryId}
            size={size}
            defaultExpanded={expanded}
          />
        </div>
      ))}
    </div>
  );
}

function ProductGrid({
  cemeteryId,
  size,
  defaultExpanded,
}: {
  cemeteryId: string;
  size: CemeterySize;
  defaultExpanded: boolean;
}) {
  const [open, setOpen] = useState(defaultExpanded);
  useEffect(() => {
    if (defaultExpanded) setOpen(true);
  }, [defaultExpanded]);

  const { dimensions, presetId, referenceCategory } = size;
  const category = dimensions
    ? cemeteryProductCategory(dimensions.product)
    : referenceCategory;
  if (!category) return null;

  const isPreset = Boolean(dimensions && presetId);
  const query = new URLSearchParams({ cemetery: cemeteryId });
  if (isPreset && presetId) query.set('cemeterySize', presetId);
  const options = data.products.filter(
    (product) => product.category === category,
  );
  const styleLabel = category === 'headstones' ? 'headstone' : 'plaque';

  return (
    <>
      <div className="mt-3">
        <p className="day:text-neutral-700 mb-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
          {isPreset
            ? 'The designer applies the listed dimensions. Confirm the material and installation rules for your plot before ordering.'
            : 'These guidelines are for reference. Confirm the size and material for your plot before choosing a style.'}
        </p>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className={
            isPreset
              ? 'day:border-[#74551d] day:bg-[#74551d] day:text-white day:hover:bg-[#5e4416] inline-flex min-h-11 items-center gap-2 rounded-sm border border-[#ecd39b] bg-[#ecd39b] px-3.5 py-2 text-sm font-medium text-[#1d1a17] transition-colors hover:bg-[#e3c37f] focus-visible:outline-2 focus-visible:outline-offset-2'
              : 'day:border-[#b8ad9e] day:text-[#1d1a17] day:hover:bg-[#eee9df] inline-flex min-h-11 items-center gap-2 rounded-sm border border-white/30 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2'
          }
        >
          <span>
            {isPreset
              ? `Choose a ${styleLabel} style in this size`
              : `Explore ${options.length} ${styleLabel} styles in 3D`}
          </span>
          <span aria-hidden="true" className="text-xs">
            {open ? '▴' : '▾'}
          </span>
        </button>
      </div>
      {open && (
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {options.map((product) => (
            <li key={product.id}>
              <Link
                href={
                  getDesignerProductStepHref('select-size', product.id) +
                  '?' +
                  query
                }
                prefetch={false}
                className="day:bg-[#fbf9f5] day:border-[#dfd7ca] day:hover:border-[#9a742f] group flex h-full flex-col rounded-lg border border-white/15 bg-white/5 p-3 transition-colors hover:border-[#ecd39b] focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <Image
                  src={`/webp/products/${product.image}`}
                  alt=""
                  width={240}
                  height={160}
                  unoptimized
                  className="aspect-square h-auto w-full object-contain motion-safe:transition-transform motion-safe:group-hover:scale-105"
                />
                <span className="my-2 text-sm font-medium">{product.name}</span>
                <span className="day:text-[#74551d] mt-auto text-sm font-semibold text-[#ecd39b]">
                  Personalize →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {cemeteryId === 'pinnaroo-valley' && (
        <section className="day:bg-[#f5f1e8] mt-5 flex flex-col gap-4 rounded-lg bg-white/5 p-4 sm:flex-row sm:items-center">
          <a
            href="https://www.youtube.com/watch?v=MtU2Q9SXIe0"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Watch the Pinnaroo Valley plaque video on YouTube (opens in a new tab)"
            className="group relative block aspect-video shrink-0 overflow-hidden rounded-md sm:w-56"
          >
            <Image
              src="/pinnaroo-plaque-MtU2Q9SXIe0.jpg"
              alt=""
              fill
              unoptimized
              className="object-cover"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-sm font-medium text-white group-hover:bg-black/50">
              ▶ Watch video
            </span>
          </a>
          <div>
            <h3 className="font-serif text-xl">Our work at Pinnaroo Valley</h3>
            <p className="my-2 text-sm">
              Stainless steel plaque with vitreous enamel
            </p>
            <Link
              href={
                getDesignerProductStepHref('select-size', '32') + '?' + query
              }
              prefetch={false}
              className="day:text-[#74551d] text-sm font-semibold text-[#ecd39b] hover:underline"
            >
              Personalize a Full Colour Plaque →
            </Link>
          </div>
        </section>
      )}
    </>
  );
}
