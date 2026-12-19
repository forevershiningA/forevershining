import { expect, test } from '@playwright/test';
import type { useHeadstoneStore } from '#/lib/headstone-store';

type CanvasTestWindow = Window & { __headstoneStore: typeof useHeadstoneStore };

test('canvas loader uses the backdrop colour in either UI theme', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('fs_ui_theme', 'day'));
  await page.goto('/traditional-engraved-headstone/inscriptions', {
    waitUntil: 'domcontentloaded',
  });
  await expect(page.locator('#scene-root canvas')).toBeVisible({
    timeout: 20_000,
  });
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as unknown as CanvasTestWindow).__headstoneStore.getState()
            .loading,
      ),
    )
    .toBe(false);

  const label = page.getByText('Loading Headstone…', { exact: true });
  for (const [backdrop, foreground] of [
    ['#f8f8f8', 'rgb(0, 0, 0)'],
    ['#2c2c2c', 'rgb(255, 255, 255)'],
    ['#d4c5a9', 'rgb(0, 0, 0)'],
    ['#0d1b2a', 'rgb(255, 255, 255)'],
  ]) {
    await page.evaluate((solidBgColor) => {
      (window as unknown as CanvasTestWindow).__headstoneStore.setState({
        hideScenery: true,
        solidBgColor,
        loading: true,
      });
    }, backdrop);
    await expect(label).toHaveCSS('color', foreground);
  }
});
