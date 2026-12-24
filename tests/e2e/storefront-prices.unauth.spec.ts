import { test, expect } from '@playwright/test';

for (const [width, currency] of [
  [390, 'USD'],
  [1440, 'AUD'],
] as const) {
  test(
    'matching carousel and catalog estimates in ' + currency,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript(
        (code) => sessionStorage.setItem('display_currency', code),
        currency,
      );
      await page.route('**/api/exchange-rates', (route) =>
        route.fulfill({ json: { rates: { AUD: 1, USD: 0.6942 } } }),
      );
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      const carousel = page.locator('section[aria-roledescription="carousel"]');
      for (const [alt, slug] of [
        ['Bronze Plaque', 'bronze-plaque'],
        ['Full-color Plaque', 'full-colour-plaque'],
        [
          'Stainless Steel Inlaid Urn',
          'stainless-steel-vitreous-enamel-inlaid-urn',
        ],
      ]) {
        const slide = carousel
          .locator('div.col-start-1')
          .filter({ has: page.locator('img[alt="' + alt + '"]') });
        const card = page
          .locator('#featured-products article')
          .filter({
            has: page.locator('a[href="/' + slug + '/select-shape"]'),
          });
        const estimate = slide.locator('p').filter({ hasText: 'Estimate ' });
        await expect(estimate).toContainText(currency);
        await expect(
          card.locator('p').filter({ hasText: 'Estimate ' }),
        ).toHaveText((await estimate.textContent()) ?? '');
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    },
  );
}
