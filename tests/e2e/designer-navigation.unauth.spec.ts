import { expect, test } from '@playwright/test';
import type { HeadstoneState } from '#/lib/headstone-store.types';

test.use({ viewport: { width: 1440, height: 1000 } });

test('selected addition editor matches the image editor layout', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/traditional-engraved-headstone/select-additions', {
    waitUntil: 'domcontentloaded',
  });
  const panel = page.getByTestId('designer-additions-panel');
  await expect(panel).toBeVisible({ timeout: 15_000 });
  await page.evaluate(() => {
    const { __headstoneStore: store } = window as unknown as {
      __headstoneStore: { getState: () => HeadstoneState };
    };
    store.getState().addAddition('B2497S');
  });

  const dimensions = panel.getByRole('region', { name: 'Size & Rotation' });
  const rotation = dimensions.getByRole('spinbutton', {
    name: 'Rotation in degrees',
  });
  await expect(rotation).toHaveValue('0');
  await dimensions
    .getByRole('button', { name: 'Increase rotation by 1 degree' })
    .click();
  await expect(rotation).toHaveValue('1');
  await dimensions.getByRole('button', { name: 'Reset 0°' }).click();
  await expect(rotation).toHaveValue('0');
  const position = panel.getByText('Position', { exact: true });
  await expect(position).toBeVisible();

  await panel.getByText(/^View all additions/).click();
  const additions = panel.getByRole('group', { name: 'Select an addition' });
  await panel.getByRole('button', { name: 'Duplicate', exact: true }).click();
  await expect(
    additions.getByRole('button', { name: /^Edit addition 2:/ }),
  ).toHaveAttribute('aria-pressed', 'true');
  await panel.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(additions.getByRole('button')).toHaveCount(1);
  const original = additions.getByRole('button', { name: /^Edit addition 1:/ });
  await original.click();
  await panel.getByRole('button', { name: 'Browse additions' }).click();
  await expect(dimensions).toBeHidden();
  await original.click();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(dimensions).toBeVisible();
  await expect(position).toBeHidden();
});

test('selected image editor keeps sizing, actions and image selection together', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/traditional-engraved-headstone/select-images', {
    waitUntil: 'domcontentloaded',
  });
  const panel = page.getByTestId('designer-images-panel');
  await expect(panel).toBeVisible({ timeout: 15_000 });
  await page.evaluate(() => {
    const { __headstoneStore: store } = window as unknown as {
      __headstoneStore: { getState: () => HeadstoneState };
    };
    store
      .getState()
      .addImage({
        id: 'editor-test-photo',
        typeId: 7,
        typeName: 'Ceramic Photo',
        imageUrl: '/jpg/photos/product-ceramic-image.jpg',
        widthMm: 60,
        heightMm: 80,
        xPos: 0,
        yPos: 0,
        rotationZ: 0,
      });
  });

  const sizeAndRotation = panel.getByRole('region', {
    name: 'Size & Rotation',
  });
  await expect(
    sizeAndRotation.getByText('Size', { exact: true }),
  ).toBeVisible();
  const rotationLabel = sizeAndRotation.getByText('Rotation', { exact: true });
  const rotationInput = sizeAndRotation.getByRole('spinbutton', {
    name: 'Rotation in degrees',
  });
  await expect(rotationLabel).toBeVisible();
  const labelBox = await rotationLabel.boundingBox();
  const rotationBox = await rotationInput.boundingBox();
  expect(labelBox!.y + labelBox!.height / 2).toBeCloseTo(
    rotationBox!.y + rotationBox!.height / 2,
    0,
  );
  await sizeAndRotation
    .getByRole('button', { name: 'Increase rotation by 1 degree' })
    .click();
  await expect(rotationInput).toHaveValue('1');
  await sizeAndRotation.getByRole('button', { name: 'Reset 0°' }).click();
  await expect(rotationInput).toHaveValue('0');
  const position = panel.getByText('Position', { exact: true });
  await expect(position).toBeVisible();
  const duplicate = panel.getByRole('button', {
    name: 'Duplicate',
    exact: true,
  });
  await panel.getByText(/^View all images/).click();
  const images = panel.getByRole('group', { name: 'Select an image' });
  const sizeBox = await sizeAndRotation.boundingBox();
  const duplicateBox = await duplicate.boundingBox();
  const imagesBox = await images.boundingBox();
  expect(sizeBox!.y + sizeBox!.height).toBeLessThan(duplicateBox!.y);
  expect(duplicateBox!.y).toBeLessThan(imagesBox!.y);

  await duplicate.click();
  await expect(
    images.getByRole('button', { name: 'Edit image 2: Ceramic Photo' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await panel.getByRole('button', { name: 'Delete', exact: true }).click();
  const original = images.getByRole('button', {
    name: 'Edit image 1: Ceramic Photo',
  });
  await expect(images.getByRole('button')).toHaveCount(1);
  await original.click();
  const fileChooser = page.waitForEvent('filechooser');
  await panel.getByRole('button', { name: 'Update image' }).click();
  await fileChooser;
  await panel.getByRole('button', { name: 'Browse images' }).click();
  await expect(sizeAndRotation).toBeHidden();
  await original.click();
  await expect(sizeAndRotation).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(sizeAndRotation).toBeVisible();
  await expect(position).toBeHidden();
});

test('mobile motif editor groups size and rotation above the actions and motif list', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/traditional-engraved-headstone/select-template', {
    waitUntil: 'domcontentloaded',
  });
  await page
    .getByRole('region', { name: 'One person templates' })
    .getByRole('button', { name: 'Use template: Classic Cross', exact: true })
    .click();
  await expect(page).toHaveURL(/\/select-material$/, { timeout: 15_000 });
  await page.getByRole('button', { name: 'Show design sections' }).click();
  await page.getByRole('button', { name: 'Go to Motifs', exact: true }).click();
  const panel = page.getByTestId('designer-motifs-panel');
  await panel.getByText(/^View all motifs/).click();
  const motifs = panel.getByRole('group', { name: 'Select a motif' });
  await motifs.getByRole('button', { name: 'Edit motif 1' }).click();
  const dimensions = panel.getByRole('region', { name: 'Size & Rotation' });
  await expect(dimensions.getByRole('slider')).toHaveCount(2);
  const position = panel.getByText('Position', { exact: true });
  await expect(position).toBeVisible();
  const duplicate = panel.getByRole('button', {
    name: 'Duplicate',
    exact: true,
  });
  const dimensionsBox = await dimensions.boundingBox();
  const duplicateBox = await duplicate.boundingBox();
  const motifsBox = await motifs.boundingBox();
  expect(dimensionsBox!.y + dimensionsBox!.height).toBeLessThan(
    duplicateBox!.y,
  );
  expect(duplicateBox!.y).toBeLessThan(motifsBox!.y);

  const initialMotifCount = await motifs.getByRole('button').count();
  await duplicate.click();
  await expect(
    motifs.getByRole('button', { name: `Edit motif ${initialMotifCount + 1}` }),
  ).toHaveAttribute('aria-pressed', 'true');
  await panel.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(motifs.getByRole('button')).toHaveCount(initialMotifCount);
  await motifs.getByRole('button', { name: 'Edit motif 1' }).click();
  await panel.getByRole('button', { name: 'Browse motifs' }).click();
  await expect(dimensions).toBeHidden();
  await expect(
    motifs.getByRole('button', { name: 'Edit motif 1' }),
  ).toBeVisible();
  await motifs.getByRole('button', { name: 'Edit motif 1' }).click();
  await expect(position).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(dimensions).toBeVisible();
  await expect(position).toBeHidden();
});

for (const viewport of ['desktop', 'mobile'] as const) {
  test(`main menu keeps price and save visible on ${viewport}`, async ({
    page,
  }) => {
    const mobile = viewport === 'mobile';
    await page.setViewportSize(
      mobile ? { width: 375, height: 667 } : { width: 1440, height: 765 },
    );
    await page.route('**/api/auth/session', (route) =>
      route.fulfill({ json: {} }),
    );
    await page.goto('/laser-etched-black-granite-headstone/design-menu');
    if (mobile)
      await page.getByRole('button', { name: 'Open navigation' }).click();
    const actions = page.getByRole('group', { name: 'Design actions' });
    const price = actions.getByRole('link', {
      name: 'Check Price',
      exact: true,
    });
    const save = actions.getByRole('button', {
      name: 'Save Design',
      exact: true,
    });
    await expect(price).toBeInViewport({ ratio: 1, timeout: 15000 });
    for (const name of ['Design', 'Account', 'Setup']) {
      await page
        .getByRole('button', { name: new RegExp(`^\\d+ ${name}$`) })
        .click();
      await expect(save).toBeInViewport({ ratio: 1 });
      await expect(price).toBeInViewport({ ratio: 1 });
    }
    await price.click();
    const quote = page.getByRole('dialog', { name: 'Price Summary' });
    await expect(quote).toBeVisible();
    await quote.getByRole('button', { name: 'Save Design' }).click();
    await expect(
      page.getByRole('heading', { name: 'Save Design', exact: true }),
    ).toBeVisible();
  });

  test(`price and save shortcuts work on ${viewport}`, async ({ page }) => {
    const isMobile = viewport === 'mobile';
    if (isMobile) await page.setViewportSize({ width: 390, height: 844 });
    await page.route('**/api/auth/session', (route) =>
      route.fulfill({ json: {} }),
    );
    await page.goto('/traditional-engraved-headstone/inscriptions', {
      waitUntil: 'domcontentloaded',
    });

    const openShortcuts = page.getByRole('button', {
      name: 'Show design sections',
    });
    const price = isMobile
      ? page.getByRole('button', { name: 'Go to Check Price', exact: true })
      : page.getByTitle('Go to Check Price', { exact: true });
    const save = isMobile
      ? page.getByRole('button', { name: 'Go to Save Design', exact: true })
      : page.getByTitle('Go to Save Design', { exact: true });

    if (isMobile) await openShortcuts.click();
    else {
      await expect(price).toBeVisible();
      await expect(save).toBeVisible();
      await expect(page.getByTitle('Go to Size')).toBeHidden();
      await page.getByRole('button', { name: 'Steps', exact: true }).click();
    }
    for (const label of ['Size', 'Inscriptions', 'Motifs', 'Images']) {
      const shortcut = isMobile
        ? page.getByRole('button', { name: `Go to ${label}`, exact: true })
        : page.getByTitle(`Go to ${label}`, { exact: true });
      await expect(shortcut).toBeVisible();
    }
    await price.click();
    const quote = page.getByRole('dialog', { name: 'Price Summary' });
    await expect(quote).toBeVisible();
    await quote.getByRole('button', { name: 'Close dialog' }).click();

    if (isMobile) await openShortcuts.click();
    await save.click();
    await expect(
      page.getByRole('heading', { name: 'Save Design', exact: true }),
    ).toBeVisible();
  });
}

test('mobile design shortcuts navigate to their corresponding panels', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/traditional-engraved-headstone/inscriptions', {
    waitUntil: 'domcontentloaded',
  });
  for (const [label, slug] of [
    ['Size', 'select-size'],
    ['Motifs', 'select-motifs'],
    ['Images', 'select-images'],
    ['Inscriptions', 'inscriptions'],
  ]) {
    await page.getByRole('button', { name: 'Show design sections' }).click();
    await page
      .getByRole('button', { name: `Go to ${label}`, exact: true })
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/traditional-engraved-headstone/${slug}$`),
      { timeout: 15_000 },
    );
  }
  await expect(page.getByTestId('designer-inscriptions-panel')).toBeVisible();
});

test('Bronze Plaque uses black shape outlines and previews in day mode', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('fs_ui_theme', 'day'));
  await page.goto('/bronze-plaque/inscriptions', {
    waitUntil: 'domcontentloaded',
  });
  await page.getByRole('button', { name: 'Show design sections' }).click();
  const shape = page.getByRole('button', { name: 'Go to Shape', exact: true });
  await expect(shape.locator('svg')).toHaveCSS('stroke', 'rgb(0, 0, 0)', {
    timeout: 15_000,
  });

  await shape.click();
  await expect(page).toHaveURL(/\/bronze-plaque\/select-shape$/, {
    timeout: 15_000,
  });
  await expect(
    page.getByRole('heading', { name: 'Select Shape' }),
  ).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  const previews = page.locator('button img[src*="/shapes/"]');
  await expect(previews.first()).toBeVisible({ timeout: 15_000 });
  for (const preview of await previews.all()) {
    await expect(preview).toHaveCSS('opacity', '1');
    await expect(preview).toHaveCSS('filter', /brightness\(0\).*invert\(0\)/);
  }
});

test('selecting a material updates the preview before opening Size', async ({
  page,
}) => {
  await page.goto('/traditional-engraved-headstone/select-material');
  await expect(
    page.getByRole('heading', { name: 'Material', exact: true }),
  ).toBeVisible({ timeout: 45_000 });
  const material = page.getByRole('button', { name: /African Red/i });
  await material.click();
  await expect(material.getByLabel('Selected material')).toBeVisible();
  await page.getByRole('button', { name: 'Steps', exact: true }).click();
  await page.getByRole('button', { name: 'Size', exact: true }).click();
  await expect(page).toHaveURL(
    /\/traditional-engraved-headstone\/select-size$/,
  );
  await expect(page.getByTestId('designer-size-panel')).toBeVisible();
});

test('desktop Shape shortcut replaces the canvas with the gallery and opens templates', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.stack ?? error.message));

  await page.goto('/traditional-engraved-headstone/select-size');
  await expect(page.getByTestId('designer-size-panel')).toBeVisible();

  await page.getByRole('button', { name: 'Steps', exact: true }).click();
  const shape = page.getByRole('button', { name: 'Shape', exact: true });
  await shape.click();
  await expect(page).toHaveURL(
    /\/traditional-engraved-headstone\/select-shape$/,
    { timeout: 15_000 },
  );
  await expect(
    page.getByRole('heading', { name: 'Select Shape' }),
  ).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);

  await page.goBack();
  await expect(page.getByTestId('designer-size-panel')).toBeVisible();

  await page.getByRole('button', { name: 'Steps', exact: true }).click();
  await page.getByRole('button', { name: 'Material', exact: true }).click();
  await expect(page).toHaveURL(/\/select-material$/, { timeout: 15_000 });
  await expect(
    page.getByRole('heading', { name: 'Material', exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/Showing \d+ options?/)).toBeVisible();

  await page.getByRole('button', { name: 'Steps', exact: true }).click();
  await shape.click();
  await page
    .getByRole('button', { name: /Serpentine/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/select-template$/);
  await expect(
    page.getByRole('heading', { name: 'Select Template' }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to Design' }).click();
  await expect(page).toHaveURL(/\/design-menu$/);
  await expect(page.getByRole('navigation').getByLabel('Complete')).toHaveCount(
    0,
  );
  await page.getByRole('button', { name: 'Size' }).click();
  await expect(page).toHaveURL(/\/select-size$/);
  await expect(page.getByTestId('designer-size-panel')).toBeVisible();
  expect(errors).toEqual([]);
});

test('selecting a shape in the gallery opens templates', async ({ page }) => {
  await page.goto('/traditional-engraved-headstone/select-shape');
  await page
    .getByRole('button', { name: /Serpentine/ })
    .first()
    .click();
  await expect(
    page.getByRole('heading', { name: 'Select Template' }),
  ).toBeVisible({ timeout: 15_000 });
});
