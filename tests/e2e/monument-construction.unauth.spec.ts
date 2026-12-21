import { test, expect } from '@playwright/test';

// Run with the local dev server, or a preview built with NEXT_PUBLIC_MONUMENT_PILOT=1.
for (const [style, label, width] of [
  ['traditional-engraved', 'Traditional', 1440],
  ['laser-etched-black-granite', 'Laser-Etched', 390],
] as const) {
  test('Custom Projects full monument · ' + label, async ({ page }) => {
    test.skip(
      !!process.env.CI && process.env.NEXT_PUBLIC_MONUMENT_PILOT !== '1',
      'Internal pilot',
    );
    test.setTimeout(180000);
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/' + style + '-full-monument/select-shape');
    await page.getByRole('button', { name: /Custom Projects/ }).click();
    await page.getByRole('button', { name: /Pediment & Twin Pillars/ }).click();
    const previews = page.locator('article img[src*="/pediment-single/"]');
    await expect(previews).toHaveCount(12, { timeout: 60000 });
    await expect
      .poll(() =>
        previews
          .first()
          .evaluate((image: HTMLImageElement) => image.naturalWidth),
      )
      .toBe(800);
    await page
      .getByRole('button', { name: /Use template:/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/select-size$/, { timeout: 60000 });
    await expect(page.getByText('Overall monument dimensions')).toBeVisible({
      timeout: 60000,
    });
    await expect(page.locator('canvas')).toHaveCount(1, { timeout: 60000 });
    await expect(page.locator('.opacity-100 canvas')).toBeVisible({
      timeout: 60000,
    });
    await page
      .getByRole('button', {
        name:
          width === 390 ? /Open price details/ : 'Open check price breakdown',
      })
      .click();
    const dialog = page.getByTestId('designer-check-price-panel');
    for (const part of [
      'Pediment & Twin Pillars',
      'Left pillar',
      'Right pillar',
      'Tax (10%)',
    ])
      await expect(dialog).toContainText(part);
  });
}
