import { expect, test } from '@playwright/test';
import type { HeadstoneState } from '#/lib/headstone-store.types';

for (const missing of [false, true]) {
  test(
    missing
      ? 'flags a missing photo price'
      : 'includes the ceramic photo price in the estimate',
    async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 850 });
      await page.addInitScript(() =>
        sessionStorage.setItem('display_currency', 'AUD'),
      );
      if (missing)
        await page.route('**/xml/en_EN/images.xml', (route) =>
          route.fulfill({ status: 503 }),
        );
      await page.goto('/traditional-engraved-headstone/design-menu');
      const price = page.getByRole('link', {
        name: 'Check Price',
        exact: true,
      });
      await price.click({ timeout: 45000 });
      const dialog = page.getByRole('dialog', { name: 'Price Summary' });
      const total = dialog.locator('footer').getByText(/AUD$/);
      await expect(total).toBeVisible();
      const amount = async () =>
        Number((await total.innerText()).replace(/[^0-9.]/g, ''));
      const before = await amount();
      expect(before).toBeGreaterThan(0);
      await dialog.getByRole('button', { name: 'Continue Designing' }).click();
      await expect(dialog).toHaveCount(0);
      await page.evaluate(() => {
        const store = (
          window as unknown as {
            __headstoneStore: { getState: () => HeadstoneState };
          }
        ).__headstoneStore;
        store
          .getState()
          .addImage({
            id: 'ceramic-test',
            typeId: 7,
            typeName: 'Ceramic Photo',
            imageUrl: '/jpg/photos/product-ceramic-image.jpg',
            widthMm: 240,
            heightMm: 300,
            sizeVariant: 10,
            colorMode: 'full',
            xPos: 0,
            yPos: 0,
            rotationZ: 0,
          });
      });
      await price.click();
      const photo = dialog
        .getByRole('row')
        .filter({ hasText: 'Ceramic Photo' });
      await expect(photo).toContainText(
        missing ? 'To be confirmed' : '$816.00',
      );
      await expect(dialog).toContainText(
        missing ? 'Partial estimate' : 'Estimated total',
      );
      await expect(dialog).not.toContainText('Product ID');
      await expect(dialog).not.toContainText('Subtotal');
      await expect(dialog).not.toContainText('Unit price');
      await expect(total).toBeVisible();
      expect(await amount()).toBeCloseTo(before + (missing ? 0 : 816), 2);
    },
  );
}
