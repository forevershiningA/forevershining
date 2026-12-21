import { architecturalItems } from './monument-construction';
import type { PricingBreakdown } from './project-schemas';

const quoteItems = [
  ['headstonePrice', 'Main memorial'],
  ...architecturalItems,
  ['basePrice', 'Base'],
  ['ledgerPrice', 'Ledger slab'],
  ['kerbsetPrice', 'Kerbset border'],
  ['borderPrice', 'Border'],
  ['additionsPrice', 'Additions'],
  ['motifsPrice', 'Motifs'],
  ['emblemsPrice', 'Emblems'],
  ['inscriptionPrice', 'Engraving'],
  ['imagePrice', 'Images'],
] as const satisfies ReadonlyArray<readonly [keyof PricingBreakdown, string]>;

export type CreatorPublicationQuote = {
  currency: string;
  totalCents: number;
  subtotalCents: number | null;
  taxCents: number | null;
  items: { label: string; cents: number }[];
};

function toCents(amount: unknown): number | null {
  if (typeof amount !== 'number' || amount < 0) return null;
  const cents = Math.round(amount * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

export function createCreatorPublicationQuote(
  totalPriceCents: number | null,
  currency: string,
  pricing: unknown,
): CreatorPublicationQuote | null {
  if (!/^[A-Z]{3}$/.test(currency)) return null;
  const breakdown =
    pricing && typeof pricing === 'object' ? (pricing as PricingBreakdown) : {};
  const total = totalPriceCents ?? toCents(breakdown.total);
  if (total === null || !Number.isSafeInteger(total) || total <= 0) return null;

  return {
    currency,
    totalCents: total,
    subtotalCents: toCents(breakdown.subtotal),
    taxCents: toCents(breakdown.tax),
    items: quoteItems.flatMap(([key, label]) => {
      const cents = toCents(breakdown[key]);
      return cents ? [{ label, cents }] : [];
    }),
  };
}
