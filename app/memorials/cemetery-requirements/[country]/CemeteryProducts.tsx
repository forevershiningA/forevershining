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
  useEffect(() => {
    if (window.location.hash !== '#' + cemeteryId) return;
    const preset = new URLSearchParams(window.location.search).get('size');
    const index = sizes.findIndex((size) => size.presetId === preset);
    if (index >= 0) setSelected(index);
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
                  {size.shortLabel} · {size.value}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {(canSwitch ? [sizes[selected]] : sizes).map((size) => (
        <div key={size.label}>
          <p className="text-sm">{size.label}</p>
          {!canSwitch && (
            <p className="font-semibold tabular-nums">{size.value}</p>
          )}
          <ProductGrid cemeteryId={cemeteryId} size={size} />
        </div>
      ))}
    </div>
  );
}

function ProductGrid({
  cemeteryId,
  size,
}: {
  cemeteryId: string;
  size: CemeterySize;
}) {
  const { dimensions, presetId, referenceCategory } = size;
  const category = dimensions
    ? cemeteryProductCategory(dimensions.product)
    : referenceCategory;
  if (!category) return null;

  const query = new URLSearchParams({ cemetery: cemeteryId });
  if (dimensions && presetId) query.set('cemeterySize', presetId);
  const options = data.products.filter(
    (product) => product.category === category,
  );

  return (
    <>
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
              className="day:bg-[#fbf9f5] day:border-[#dfd7ca] day:hover:border-[#9a742f] flex h-full flex-col rounded-lg border border-white/15 bg-white/5 p-3 transition-colors hover:border-[#ecd39b] focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Image
                src={`/webp/products/${product.image}`}
                alt=""
                width={240}
                height={160}
                unoptimized
                className="aspect-[3/2] h-auto w-full object-contain"
              />
              <span className="my-2 text-sm font-medium">{product.name}</span>
              <span className="day:text-[#74551d] mt-auto text-sm font-semibold text-[#ecd39b]">
                Personalize →
              </span>
            </Link>
          </li>
        ))}
      </ul>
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
            <h4 className="font-serif text-xl">Our work at Pinnaroo Valley</h4>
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
