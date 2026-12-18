import { describe, expect, it } from 'vitest';
import { appendDesignName, savedQuoteTotals } from '#/lib/email/helpers';

describe('email helpers', () => {
  it('adds a space between a saved-design label and design name', () => {
    expect(appendDesignName('Your Design has been Saved -', 'test X')).toBe(
      'Your Design has been Saved - test X',
    );
  });

  it('normalizes existing trailing whitespace before the design name', () => {
    expect(appendDesignName('Your Design has been Saved - ', 'test X')).toBe(
      'Your Design has been Saved - test X',
    );
  });
});

it('shows reconciled quote totals and omits missing or stale amounts', () => {
  expect(
    savedQuoteTotals({ subtotal: 2392.201, tax: 239.2201 }, 263142),
  ).toEqual({ subtotalCents: 239220, taxCents: 23922 });
  expect(savedQuoteTotals({ subtotal: 100, tax: 10 }, 9000)).toEqual({});
  expect(savedQuoteTotals(null, 9000)).toEqual({});
});
