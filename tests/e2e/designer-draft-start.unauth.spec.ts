import { expect, test, type Page } from '@playwright/test';
import type { HeadstoneState } from '#/lib/headstone-store.types';

const route = '/traditional-engraved-headstone/inscriptions';
const dedication = 'A previous locally saved design';

test('fresh product picker starts with headstones and hides design actions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/select-product');
  await expect(page.getByRole('button', { name: '1 Setup' })).toBeVisible();
  await expect(
    page.locator('button[aria-describedby^="product-price-"]').first(),
  ).toHaveAccessibleName('Select Laser-etched Granite');
  await expect(page.getByRole('group', { name: 'Design actions' })).toHaveCount(
    0,
  );
  await page.getByRole('button', { name: /^Plaques/ }).click();
  await expect(page.getByRole('group', { name: 'Design actions' })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole('button', { name: 'Select Bronze Plaque', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', {
      name: 'Select Traditional Engraved',
      exact: true,
    }),
  ).toHaveCount(0);
});

test.beforeEach(async ({ page }) => {
  page.on('dialog', (dialog) => dialog.accept());
});

async function seedPreviousDraft(page: Page) {
  await page.goto(route);
  await page
    .getByRole('textbox', { name: 'Inscription text' })
    .fill(dedication);
  await page
    .getByRole('button', { name: 'Add Inscription', exact: true })
    .click();
  // Seed the historical record independently of autosave and scene updates.
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const state = (
          window as unknown as {
            __headstoneStore: { getState: () => HeadstoneState };
          }
        ).__headstoneStore.getState();
        const request = indexedDB.open('forever-shining-designer', 1);
        request.onupgradeneeded = () =>
          request.result.createObjectStore('drafts');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction('drafts', 'readwrite');
          transaction
            .objectStore('drafts')
            .put(
              {
                version: 1,
                productId: state.productId,
                shapeUrl: state.shapeUrl,
                inscriptions: state.inscriptions.map(
                  ({ ref: _ref, ...line }) => line,
                ),
              },
              'active-design',
            );
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
          transaction.onerror = () => reject(transaction.error);
        };
      }),
  );
}

async function currentTexts(page: Page) {
  return page.evaluate(() =>
    (
      window as unknown as {
        __headstoneStore: { getState: () => HeadstoneState };
      }
    ).__headstoneStore
      .getState()
      .inscriptions.map((line) => line.text),
  );
}

test('normal reload never reads the previous IndexedDB draft', async ({
  page,
}) => {
  await seedPreviousDraft(page);
  await page.addInitScript(() => {
    const original = IDBObjectStore.prototype.get;
    (window as unknown as { draftReads: number }).draftReads = 0;
    IDBObjectStore.prototype.get = function (key) {
      if (key === 'active-design')
        (window as unknown as { draftReads: number }).draftReads++;
      return original.call(this, key);
    };
  });
  await page.reload();
  await expect(
    page.getByRole('textbox', { name: 'Inscription text' }),
  ).toBeVisible();
  expect(await currentTexts(page)).toEqual([]);
  expect(
    await page.evaluate(
      () => (window as unknown as { draftReads: number }).draftReads,
    ),
  ).toBe(0);
});

test('returning to save after login still restores the working design', async ({
  page,
}) => {
  await seedPreviousDraft(page);
  await page.route('**/api/auth/session', (route) =>
    route.fulfill({ status: 401, body: '{}' }),
  );
  await page.goto(`${route}?action=save-design`);
  await expect.poll(() => currentTexts(page)).toEqual([dedication]);
});

test('choosing a product through Select Product starts without the previous photo', async ({
  page,
}) => {
  await page.goto(route, { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('designer-inscriptions-panel')).toBeVisible({
    timeout: 20_000,
  });
  await page.evaluate(() => {
    const { __headstoneStore: store } = window as unknown as {
      __headstoneStore: { getState: () => HeadstoneState };
    };
    const state = store.getState();
    state.addImage({
      id: 'previous-photo',
      typeId: 7,
      typeName: 'Ceramic Photo',
      imageUrl: '/jpg/photos/product-ceramic-image.jpg',
      widthMm: 60,
      heightMm: 80,
      xPos: 0,
      yPos: 0,
      rotationZ: 0,
    });
    state.setSelectedImageId(null);
  });
  const imageIds = () =>
    page.evaluate(() =>
      (
        window as unknown as {
          __headstoneStore: { getState: () => HeadstoneState };
        }
      ).__headstoneStore
        .getState()
        .selectedImages.map(({ id }) => id),
    );
  expect(await imageIds()).toEqual(['previous-photo']);

  await expect(
    page.getByTitle('Go to Save Design', { exact: true }),
  ).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Steps', exact: true }).click();
  await page.getByTitle('Go to Product', { exact: true }).click();
  const actions = page.getByRole('group', { name: 'Design actions' });
  await expect(page).toHaveURL(/\/select-product$/, { timeout: 30_000 });
  await expect(actions).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Select Traditional Engraved', exact: true })
    .click();
  await expect(page).toHaveURL(
    /\/traditional-engraved-headstone\/select-template\?setup=1$/,
    { timeout: 15_000 },
  );
  await expect(actions).toHaveCount(0);
  await page
    .getByRole('region', { name: 'One person templates' })
    .getByRole('button', { name: 'Use template: Classic Cross', exact: true })
    .click();
  await expect(page).toHaveURL(/\/select-shape\?template=/, {
    timeout: 30_000,
  });
  await expect(actions).toHaveCount(0);
  await page
    .getByRole('button', { name: /Serpentine/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/select-material$/, { timeout: 15_000 });
  expect(await imageIds()).toEqual([]);
  await expect.poll(() => currentTexts(page)).toContain('Alex Morgan');
});
