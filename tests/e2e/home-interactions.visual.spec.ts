import { expect, test } from '@playwright/test';

test('homepage loads one memorial at a time and keeps the slide controls usable', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  const carousel = page.getByRole('region', { name: 'Memorial styles' });
  const next = carousel.getByRole('button', { name: 'Next memorial' });
  const previous = carousel.getByRole('button', { name: 'Previous memorial' });
  const heading = carousel.getByRole('heading');
  await expect(carousel.locator('img')).toHaveCount(1);
  await expect(heading).toHaveText('Twin Chapel');
  await expect(carousel.getByRole('link').first()).toHaveAttribute(
    'href',
    /shapeId=twin-gable/,
  );
  await previous.click();
  await expect(heading).toHaveText('Stainless Steel Cremation Urn');
  await next.click();
  await expect(heading).toHaveText('Twin Chapel');
  await next.click();
  await expect(heading).toHaveText('Heart-Shaped Headstone');
  await next.click();
  await expect(heading).toHaveText('Cast Bronze Memorial Plaque');
  await expect(carousel.getByText(/Estimate/)).toBeVisible();
  await expect(carousel.locator('img')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('reviews can advance after scrolling to the section', async ({ page }) => {
  await page.goto('/');
  const track = page.locator('[aria-label^="Customer review highlights"]');
  await track.scrollIntoViewIfNeeded();
  await expect(
    track.locator('figure[aria-hidden="true"]').first(),
  ).toBeAttached();
  await page.getByRole('button', { name: 'Show next review' }).click();
  await expect
    .poll(() => track.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0);
});
