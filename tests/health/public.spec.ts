import sharp from 'sharp';
import type { WebGLRenderer, Scene, Camera } from 'three';
import { test, expect } from '@playwright/test';
import { getDesignerProductSlug } from '../../lib/designer-product-routes';

const ids = [
  '5',
  '1',
  '4',
  '8',
  '9',
  '22',
  '23',
  '30',
  '32',
  '34',
  '52',
  '100',
  '101',
  '124',
  '135',
  '2350',
];

test.beforeEach(async ({ context, page, baseURL }) => {
  const start = Date.now();
  const failures: string[] = [];
  const metrics: Record<string, number> = {};
  await context.route('**/*', (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (!['GET', 'HEAD'].includes(req.method()) || url.origin !== baseURL)
      return route.fulfill({ status: 204 });
    return route.continue();
  });
  await context.routeWebSocket(/.*/, (ws) => ws.close());
  page.on('pageerror', (err) => failures.push(err.message));
  page.on('requestfailed', (req) => {
    if (
      req.failure()?.errorText !== 'net::ERR_ABORTED' &&
      ['script', 'image', 'stylesheet', 'font'].includes(req.resourceType())
    )
      failures.push('Network error: ' + new URL(req.url()).pathname);
  });
  page.on('response', (r) => {
    if (
      r.status() >= 400 &&
      /\.(glb|gltf|hdr|webp|png|jpg|js|wasm)($|\?)|\/_next\/image/.test(r.url())
    )
      failures.push(r.status() + ' ' + new URL(r.url()).pathname);
  });
  await page.addInitScript(() => {
    document.addEventListener(
      'webglcontextlost',
      () => {
        document.documentElement.dataset.contextLost = 'true';
      },
      true,
    );
    for (const type of ['largest-contentful-paint', 'layout-shift']) {
      if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const data = document.documentElement.dataset;
          if (type === 'largest-contentful-paint')
            data.lcp = String(entry.startTime);
          else if (
            'hadRecentInput' in entry &&
            !entry.hadRecentInput &&
            'value' in entry
          )
            data.shifts = String(
              Number(data.shifts || 0) + Number(entry.value),
            );
        }
      }).observe({ type, buffered: true });
    }
  });
  page.on('crash', () => failures.push('Browser crashed'));
  page.on('load', () => {
    metrics.loadMs = Date.now() - start;
  });
  checks.set(page, { failures, metrics });
});

const checks = new WeakMap<
  import('@playwright/test').Page,
  { failures: string[]; metrics: Record<string, number> }
>();
test.afterEach(async ({ page }, info) => {
  const check = checks.get(page);
  if (!check) return;
  const data = await page.evaluate(() => ({
    contextLost: document.documentElement.dataset.contextLost,
    lcpMs: Number(document.documentElement.dataset.lcp || 0),
    layoutShiftSum: Number(document.documentElement.dataset.shifts || 0),
    overflow: document.documentElement.scrollWidth - innerWidth,
  }));
  await info.attach('health.json', {
    contentType: 'application/json',
    body: JSON.stringify({ ...check, ...data }),
  });
  expect.soft(data.overflow).toBeLessThanOrEqual(1);
  if (data.lcpMs > 2500 || (check.metrics.renderMs || 0) > 5000) {
    info.annotations.push({
      type: 'performance',
      description: JSON.stringify({
        lcpMs: data.lcpMs,
        renderMs: check.metrics.renderMs,
      }),
    });
    console.warn(
      'Performance target exceeded',
      info.title,
      data.lcpMs,
      check.metrics.renderMs,
    );
  }
  expect.soft(data.contextLost).toBeUndefined();
  expect.soft(check.failures).toEqual([]);
});

test('@smoke homepage', async ({ page }) => {
  expect((await page.goto('/'))?.ok()).toBe(true);
  await expect(page.locator('h1').first()).toBeVisible();
  await expect(
    page.locator('a[href="/select-product"]:visible').first(),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => Number(document.documentElement.dataset.lcp)),
    )
    .toBeGreaterThan(0);
});

test('@hourly contact validation', async ({ page }) => {
  expect((await page.goto('/contact'))?.ok()).toBe(true);
  const email = page.locator('#email');
  await email.fill('invalid');
  expect(
    await email.evaluate(
      (el) => (el as HTMLInputElement).validity.typeMismatch,
    ),
  ).toBe(true);
  await expect(page.locator('form button[type=submit]').first()).toBeVisible();
  await expect(page.locator('a[href^="tel:"]:visible').first()).toBeVisible();
});

test('@hourly catalogue', async ({ page }) => {
  expect((await page.goto('/select-product'))?.ok()).toBe(true);
  const cards = page.locator('button[aria-label^="Select "][aria-pressed]');
  const monuments = ['Pediment & Twin Pillars', 'Twin Chapel'];
  await expect(cards).toHaveCount(ids.length + monuments.length);
  for (const name of monuments) {
    await expect(
      page.getByRole('button', { name: `Select ${name}`, exact: true }),
    ).toBeVisible();
  }
  for (const card of await cards.all()) {
    const img = card.locator('img').first();
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((i) => (i as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    const onDemand = /Pet (Plaque|Rock)$/i.test(
      (await card.getAttribute('aria-label')) || '',
    );
    await expect(card).toContainText(
      onDemand ? /configure size and live pricing|\$\s*[0-9]/i : /\$\s*[0-9]/,
    );
  }
});

for (const id of ids) {
  const slug = getDesignerProductSlug(id);
  test(
    (id === '5' ? '@hourly' : '@nightly') + ' 3D ' + slug,
    async ({ page }) => {
      const start = Date.now();
      expect(
        (
          await page.goto('/' + slug + '/inscriptions', {
            waitUntil: 'domcontentloaded',
          })
        )?.ok(),
      ).toBe(true);
      const canvas = page.locator('canvas:visible').first();
      await expect(canvas).toBeVisible({ timeout: 40000 });
      // The designer renders on demand with preserveDrawingBuffer=false.
      // Read the renderer immediately after drawing, before the compositor discards it.
      await expect(async () => {
        const frame = await page.evaluate(() => {
          const view = window as unknown as {
            __r3fGL?: WebGLRenderer;
            __r3fCamera?: Camera;
            __r3fScene?: Scene;
          };
          const { __r3fGL: gl, __r3fCamera: camera, __r3fScene: scene } = view;
          if (!gl || !scene || !camera || gl.getContext().isContextLost())
            return null;
          if (!gl.domElement.checkVisibility({ opacityProperty: true }))
            return null;
          gl.render(scene, camera);
          if (!gl.info.render.triangles) return null;
          return gl.domElement.toDataURL('image/png').split(',')[1];
        });
        expect(frame).toBeTruthy();
        const png = Buffer.from(frame!, 'base64');
        // Dark polished granite can be almost uniform against transparent pixels.
        // Combine colour contrast with the silhouette in the alpha channel.
        const stats = await sharp(png).stats();
        expect(Math.max(...stats.channels.map((c) => c.stdev))).toBeGreaterThan(
          12,
        );
        await test
          .info()
          .attach('preview', { body: png, contentType: 'image/png' });
      }).toPass({ timeout: 35000 });
      checks.get(page)!.metrics.renderMs = Date.now() - start;
    },
  );
}

test('@journey personalise, check quote and reach sign-in to save', async ({
  page,
  isMobile,
}) => {
  await page.goto('/traditional-engraved-headstone/inscriptions', {
    waitUntil: 'domcontentloaded',
  });
  const field = page.getByRole('textbox', { name: 'Inscription text' });
  await field.fill('In memory of Alex');
  await page
    .getByRole('button', { name: 'Add Inscription', exact: true })
    .click();
  const shortcut = async (name: string) => {
    if (isMobile) {
      await page.getByRole('button', { name: 'Show design sections' }).click();
      await page.getByRole('button', { name, exact: true }).click();
    } else {
      await page.getByTitle(name, { exact: true }).click();
    }
  };
  await shortcut('Go to Check Price');
  const dialog = page.getByRole('dialog', { name: 'Price Summary' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(/\$\s*[1-9]/);
  await dialog.getByRole('button', { name: 'Close dialog' }).click();
  await shortcut('Go to Save Design');
  await expect(
    page.getByText(/Sign in or create an account to save your project/),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Contact support' }),
  ).toHaveAttribute('href', /^(mailto:|\/contact)/);
});

test('@journey material and size', async ({ page, isMobile }) => {
  await page.goto('/traditional-engraved-headstone/select-material');
  // Wait for the default material and the initial preview before changing the swatch.
  await expect(page.getByLabel('Selected material').first()).toBeVisible();
  await page.waitForFunction(() => {
    const view = window as unknown as { __r3fGL?: WebGLRenderer };
    return view.__r3fGL?.domElement.checkVisibility({ opacityProperty: true });
  });
  const material = page.getByRole('button', { name: /African Red/i });
  await material.click();
  await expect(material.getByLabel('Selected material')).toBeVisible();
  if (isMobile)
    await page.getByRole('button', { name: 'Show design sections' }).click();
  else await page.getByRole('button', { name: 'Steps', exact: true }).click();
  await page
    .getByRole('button', {
      name: isMobile ? 'Go to Size' : 'Size',
      exact: true,
    })
    .click();
  await expect(page.getByTestId('designer-size-panel')).toBeVisible();
});

test('@journey open guest checkout without submitting', async ({
  page,
  isMobile,
}) => {
  await page.goto('/traditional-engraved-headstone/inscriptions');
  await expect(
    page.getByRole('textbox', { name: 'Inscription text' }),
  ).toBeVisible();
  if (isMobile) {
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.getByRole('button', { name: /^\d+\s*Account$/ }).click();
  }
  await page
    .getByRole('button', { name: 'Proceed to Purchase', exact: true })
    .click({ timeout: 10000 });
  await expect(page.getByTestId('guest-checkout-modal')).toBeVisible();
});

test('@journey shape, template and motif editor', async ({
  page,
  isMobile,
}) => {
  await page.goto('/traditional-engraved-headstone/select-shape');
  await page
    .getByRole('button', { name: /Serpentine/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/select-template$/);
  await page
    .getByRole('button', { name: 'Use template: Classic Cross', exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/select-material$/, { timeout: 15_000 });
  await page
    .getByRole('button', {
      name: isMobile ? 'Show design sections' : 'Steps',
      exact: true,
    })
    .click();
  await page
    .getByRole('button', {
      name: isMobile ? 'Go to Motifs' : 'Motifs',
      exact: true,
    })
    .click();
  const panel = page.getByTestId('designer-motifs-panel');
  await panel.getByText(/^View all motifs/).click();
  const motifs = panel.getByRole('group', { name: 'Select a motif' });
  await motifs
    .getByRole('button', { name: 'Edit motif 1', exact: true })
    .click();
  const count = await motifs.getByRole('button').count();
  await panel.getByRole('button', { name: 'Duplicate', exact: true }).click();
  await expect(motifs.getByRole('button')).toHaveCount(count + 1);
});
