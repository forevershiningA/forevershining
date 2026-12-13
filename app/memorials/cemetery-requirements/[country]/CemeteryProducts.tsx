import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { data } from '#/app/_internal/_data';
import { compatible } from '#/lib/cemetery-check';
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
    ? dimensions.product === 'upright'
      ? 'headstones'
      : 'plaques'
    : referenceCategory;
  if (!category) return null;

  const options = data.products
    .filter((product) => product.category === category)
    .map((product) => {
      const preset =
        dimensions && compatible(dimensions.product, product.id)
          ? presetId
          : undefined;
      const query = new URLSearchParams({ cemetery: cemeteryId });
      if (preset) query.set('cemeterySize', preset);
      return {
        product,
        preset,
        href: `${getDesignerProductStepHref('select-size', product.id)}?${query}`,
      };
    })
    .sort((a, b) => Number(!!b.preset) - Number(!!a.preset));

  return (
    <>
      <p className="day:text-neutral-600 mt-2 text-sm text-neutral-300">
        {presetId
          ? 'Highlighted designs open with the selected size or limits. Confirm the material and design with the cemetery.'
          : 'For comparison only. Confirm the size and material with the cemetery before designing.'}
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {options.map(({ product, href, preset }) => (
          <li key={product.id}>
            <Link
              href={href}
              prefetch={false}
              className={`day:bg-[#fbf9f5] day:hover:border-[#9a742f] flex h-full flex-col rounded-lg border bg-white/5 p-3 transition-colors hover:border-[#ecd39b] focus-visible:outline-2 focus-visible:outline-offset-2 ${preset ? 'day:border-[#9a742f] border-[#ecd39b]' : 'day:border-[#dfd7ca] border-white/15'}`}
            >
              <span
                className={
                  preset
                    ? 'day:text-[#74551d] text-xs font-semibold text-[#ecd39b]'
                    : 'day:text-neutral-600 text-xs text-neutral-300'
                }
              >
                {preset
                  ? size.rule === 'maximum'
                    ? '✓ Size limits available'
                    : '✓ Catalogue size'
                  : 'Requires confirmation'}
              </span>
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
    </>
  );
}
