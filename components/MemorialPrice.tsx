'use client';

import { formatAudPrice } from '#/lib/currency';
import type { ProductPriceSample } from '#/lib/types/pricing';
import {
  formatDimensionPair,
  resolveUnitSystemFromCurrency,
} from '#/lib/unit-system';
import { useCurrency } from '#/lib/use-currency';

export default function MemorialPrice({
  sample,
  card = false,
}: {
  sample: ProductPriceSample;
  card?: boolean;
}) {
  const { currency, rates } = useCurrency();
  const displayCurrency =
    sample.currency === 'AUD' ? currency : sample.currency;
  const unitSystem = resolveUnitSystemFromCurrency(displayCurrency);
  const price =
    sample.currency === 'AUD'
      ? formatAudPrice(sample.price, currency, rates, 0)
      : Math.round(sample.price).toLocaleString('en-US');

  return (
    <p
      className={
        card
          ? 'day:text-[#1d1a17] text-sm text-white'
          : 'rounded-full bg-[#171410] px-3 py-1 text-center text-xs font-medium text-white tabular-nums'
      }
    >
      Estimate{' '}
      <strong className="font-semibold">
        {displayCurrency} {price}
      </strong>
      {' for '}
      <span className="whitespace-nowrap">
        {formatDimensionPair(sample.width, sample.height, unitSystem)}
      </span>
    </p>
  );
}
