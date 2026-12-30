import { test, expect } from '@playwright/test';

for (const [style, label, width] of [
  ['traditional-engraved', 'Traditional', 1440],
  ['laser-etched-black-granite', 'Laser-Etched', 390],
] as const) {
  for (const [name, folder, items] of [
    [
      'Pediment & Twin Pillars',
      'pediment-single',
      ['Left pillar', 'Right pillar'],
    ],
    [
      'Twin Gable',
      'twin-gable',
      [
        'Right tablet',
        'Right ledger',
        'Posts and columns',
        'Cornice, gables, roof and cross',
      ],
    ],
  ] as const)
    test(
      'Architectural monument · ' + label + ' · ' + name,
      async ({ page }) => {
        test.setTimeout(180000);
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/select-product');
        await page
          .getByRole('button', { name: /^Architectural Monuments/ })
          .click();
        const title = folder === 'twin-gable' ? 'Twin Chapel' : name;
        await page
          .getByRole('button', { name: 'Select ' + title, exact: true })
          .click();
        await expect(
          page.getByRole('heading', { name: 'Select Finish' }),
        ).toBeVisible({ timeout: 30000 });
        await page
          .getByRole('button', {
            name:
              'Select ' +
              (style === 'traditional-engraved'
                ? 'Traditional Engraved'
                : 'Laser-Etched Black Granite'),
            exact: true,
          })
          .click();
        await expect(page).toHaveURL(
          new RegExp(
            '/' +
              style +
              '-full-monument/select-template\\?construction=' +
              folder,
          ),
          { timeout: 60000 },
        );
        const previews = page
          .getByRole('region', { name: /^(One person|Two people) templates$/ })
          .locator('article img[src*="/' + folder + '/"]');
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
        if (style === 'traditional-engraved') {
          await expect(page).toHaveURL(/\/select-material$/, {
            timeout: 60000,
          });
          await page
            .getByRole('button', { name: 'Steps', exact: true })
            .click();
          await page.getByRole('button', { name: 'Size', exact: true }).click();
        }
        await expect(page).toHaveURL(/\/select-size$/, { timeout: 60000 });
        await expect(page.getByText('Overall monument dimensions')).toBeVisible(
          { timeout: 60000 },
        );
        await expect(page.locator('canvas')).toHaveCount(1, { timeout: 60000 });
        await expect(page.locator('.opacity-100 canvas')).toBeVisible({
          timeout: 60000,
        });
        if (folder === 'twin-gable') {
          await expect(
            page.getByRole('button', { name: /^(left|right) side$/i }),
          ).toHaveCount(0);
        }
        await page
          .getByRole('button', {
            name:
              width === 390
                ? /Open price details/
                : 'Open check price breakdown',
          })
          .click();
        const dialog = page.getByTestId('designer-check-price-panel');
        for (const part of [name, ...items, 'Tax (10%)'])
          await expect(dialog).toContainText(part);
      },
    );
}
