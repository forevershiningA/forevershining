import { architecturalItems } from '../monument-construction';
/**
 * Shared helpers for email integration triggers.
 */

import type { DesignerSnapshot, PricingBreakdown } from '#/lib/project-schemas';
import type { DesignQuote } from '#/lib/pricing-contract';
import { buildPdfQuoteFromProject } from '#/lib/design-quote';
import type { QuoteLineItem } from './types';

export function savedQuoteTotals(
  breakdown: PricingBreakdown | null | undefined,
  totalCents: number | null | undefined,
) {
  const { subtotal, tax } = breakdown ?? {};
  if (
    typeof subtotal !== 'number' ||
    typeof tax !== 'number' ||
    !Number.isFinite(subtotal + tax) ||
    subtotal < 0 ||
    tax < 0 ||
    totalCents == null ||
    Math.round((subtotal + tax) * 100) !== totalCents
  )
    return {};
  const subtotalCents = Math.round(subtotal * 100);
  // Keep the displayed amounts additive when the estimate has fractional cents.
  return { subtotalCents, taxCents: totalCents - subtotalCents };
}

export function appendDesignName(label: string, designName: string): string {
  return `${label.trimEnd()} ${designName}`.trim();
}

/**
 * Converts a PricingBreakdown into an array of QuoteLineItems for email templates.
 * Kept for non-designer emails (e.g. order flows) that only have aggregate totals.
 */
export function breakdownToQuoteItems(
  breakdown: PricingBreakdown | null | undefined,
): QuoteLineItem[] {
  if (!breakdown) return [];

  const items: QuoteLineItem[] = [];

  const mapping: { key: keyof PricingBreakdown; label: string }[] = [
    { key: 'headstonePrice', label: 'Headstone' },
    ...architecturalItems.map(([key, label]) => ({ key, label })),
    { key: 'basePrice', label: 'Base' },
    { key: 'ledgerPrice', label: 'Ledger Slab' },
    { key: 'kerbsetPrice', label: 'Kerbset Border' },
    { key: 'borderPrice', label: 'Stainless Steel Border' },
    { key: 'inscriptionPrice', label: 'Inscriptions' },
    { key: 'motifsPrice', label: 'Motifs' },
    { key: 'emblemsPrice', label: 'Emblems' },
    { key: 'imagePrice', label: 'Images' },
    { key: 'additionsPrice', label: 'Additions' },
  ];

  for (const { key, label } of mapping) {
    const value = breakdown[key];
    if (typeof value === 'number' && value > 0) {
      const cents = Math.round(value * 100);
      items.push({
        description: label,
        unitPriceCents: cents,
        totalCents: cents,
      });
    }
  }

  return items;
}

/**
 * Builds a detailed, per-item QuoteLineItem list mirroring the in-app price
 * popup: one row per inscription, per motif, per addition (with descriptive
 * metadata such as text, size, colour, variant).
 */
export function detailedQuoteItems(args: {
  quote?: DesignQuote;
  breakdown: PricingBreakdown | null | undefined;
  designState: DesignerSnapshot | null | undefined;
  totalCents?: number | null;
  currency?: string | null;
}): QuoteLineItem[] {
  const { quote, breakdown, designState, totalCents, currency } = args;
  if (!designState) return breakdownToQuoteItems(breakdown);

  const detailedQuote = buildPdfQuoteFromProject(
    {
      totalPriceCents: quote?.totalCents ?? totalCents ?? null,
      currency: quote?.currency ?? currency ?? null,
      pricingBreakdown: quote?.breakdown ?? breakdown ?? null,
      designState: designState as unknown as Parameters<
        typeof buildPdfQuoteFromProject
      >[0]['designState'],
    },
    quote,
  );

  const toCents = (v: number) => Math.round(v * 100);
  const items: QuoteLineItem[] = [];

  const headstone = detailedQuote.items.find((i) => i.label === 'Headstone');
  if (headstone && headstone.amount > 0) {
    items.push({
      description: 'Headstone',
      quantity: 1,
      unitPriceCents: toCents(headstone.amount),
      totalCents: toCents(headstone.amount),
    });
  }

  const base = detailedQuote.items.find((i) => i.label === 'Base');
  if (base && base.amount > 0) {
    items.push({
      description: 'Base',
      quantity: 1,
      unitPriceCents: toCents(base.amount),
      totalCents: toCents(base.amount),
    });
  }

  for (const label of [
    'Ledger Slab',
    'Kerbset Border',
    'Stainless Steel Border',
  ]) {
    const component = detailedQuote.items.find((item) => item.label === label);
    if (!component || component.amount <= 0) continue;
    const cents = toCents(component.amount);
    items.push({
      description: label,
      quantity: component.quantity,
      unitPriceCents: cents,
      totalCents: cents,
    });
  }

  for (const line of detailedQuote.inscriptions) {
    const meta = [
      line.font,
      line.sizeMm ? `${line.sizeMm}mm` : null,
      line.colorName,
    ]
      .filter(Boolean)
      .join(', ');
    items.push({
      description: `Inscription: "${line.text}"${meta ? ` (${meta})` : ''}`,
      quantity: 1,
      unitPriceCents: toCents(line.amount),
      totalCents: toCents(line.amount),
    });
  }

  for (const motif of detailedQuote.motifs) {
    const motifDetail = motif.colorName
      ? `${motif.detailLabel}: ${motif.colorName}`
      : null;
    const meta = [motif.heightMm ? `${motif.heightMm}mm` : null, motifDetail]
      .filter(Boolean)
      .join(', ');
    items.push({
      description: `Motif: ${motif.name}${meta ? ` (${meta})` : ''}`,
      quantity: 1,
      unitPriceCents: toCents(motif.amount),
      totalCents: toCents(motif.amount),
    });
  }

  for (const addition of detailedQuote.additions) {
    const meta = [
      addition.type,
      addition.variant ? `variant ${addition.variant}` : null,
    ]
      .filter(Boolean)
      .join(', ');
    items.push({
      description: `Addition: ${addition.name}${meta ? ` (${meta})` : ''}`,
      quantity: 1,
      unitPriceCents: toCents(addition.amount),
      totalCents: toCents(addition.amount),
    });
  }

  const imagesLine = detailedQuote.items.find((i) => i.label === 'Images');
  if (imagesLine) {
    items.push({
      description: 'Images',
      quantity: imagesLine.quantity,
      unitPriceCents: toCents(
        imagesLine.amount / Math.max(1, imagesLine.quantity ?? 1),
      ),
      totalCents: toCents(imagesLine.amount),
    });
  }

  // Fall back to aggregate view if nothing was produced (e.g. empty snapshot).
  if (items.length === 0) return breakdownToQuoteItems(breakdown);

  return items;
}

/**
 * Maps a country string (e.g. "Australia") to a 2-letter code for email config.
 * Defaults to 'au' when unknown.
 */
export function countryToCode(country: string | null | undefined): string {
  if (!country) return 'au';
  const lower = country.toLowerCase().trim();
  const map: Record<string, string> = {
    australia: 'au',
    'united states': 'us',
    usa: 'us',
    'united kingdom': 'uk',
    uk: 'uk',
    canada: 'ca',
    'new zealand': 'nz',
    poland: 'pl',
    'papua new guinea': 'pg',
  };
  return map[lower] ?? 'au';
}
