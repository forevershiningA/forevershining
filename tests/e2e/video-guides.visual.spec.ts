import { test, expect } from '@playwright/test';

test('video rail loads only posters until playback and releases the player on close', async ({
  page,
}) => {
  const media: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('.mp4')) media.push(req.url());
  });
  await page.goto('/');
  const rail = page.locator('#video-tutorials');
  await rail.scrollIntoViewIfNeeded();
  const play = rail.getByRole('button', {
    name: 'Play Compare granite finishes',
  });
  await expect(play).toBeVisible();
  expect(media).toEqual([]);
  await play.click();
  const player = page.getByRole('dialog');
  await expect(player).toBeVisible();
  await expect
    .poll(() =>
      player
        .locator('video')
        .evaluate((v) => (v as HTMLVideoElement).currentTime),
    )
    .toBeGreaterThan(0);
  await player.getByRole('button', { name: 'Play next guide' }).click();
  await expect(player.getByRole('heading')).toHaveText(
    'Position an inscription',
  );
  await expect(
    player.getByRole('link', { name: /Create an inscription/ }),
  ).toHaveAttribute(
    'href',
    '/laser-etched-black-granite-headstone/inscriptions',
  );
  await page.keyboard.press('Escape');
  await expect(rail.locator('video')).toHaveCount(0);
  await expect(play).toBeFocused();
});

test('filter guides and open a video with its transcript', async ({ page }) => {
  await page.goto('/memorials/video-guides');
  await page.getByRole('button', { name: 'Inscriptions', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Play Compare granite finishes' }),
  ).toHaveCount(0);
  await page.getByRole('link', { name: 'Position an inscription' }).click();
  await page.waitForURL('**/memorials/video-guides/position-inscription');
  await expect(page.locator('main video')).toHaveAttribute(
    'src',
    /social-headstones-designer-inscription-3d-vertical.mp4/,
  );
  await page.getByText('Video transcript', { exact: true }).click();
  await expect(page.getByText(/Type your tribute —/)).toBeVisible();
});
