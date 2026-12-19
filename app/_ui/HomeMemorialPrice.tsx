'use client';

import { formatAudPrice } from '#/lib/currency';
import type { ProductPriceSample } from '#/lib/types/pricing';
import {
  formatDimensionPair,
  resolveUnitSystemFromCurrency,
} from '#/lib/unit-system';
import { useCurrency } from '#/lib/use-currency';

export default function HomeMemorialPrice({
  sample,
}: {
  sample: ProductPriceSample;
}) {
  const { currency, rates } = useCurrency();
  const unitSystem = resolveUnitSystemFromCurrency(currency);

  return (
    <p className="rounded-full bg-[#171410] px-3 py-1 text-center text-xs font-medium text-white tabular-nums">
      Starting from{' '}
      <strong className="font-semibold">
        {formatAudPrice(sample.price, currency, rates, 0)}
      </strong>
      {' for '}
      <span className="whitespace-nowrap">
        {formatDimensionPair(sample.width, sample.height, unitSystem)}
      </span>
    </p>
  );
}
