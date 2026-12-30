import { expect as baseExpect, test, type Page } from '@playwright/test';

const expect = baseExpect.configure({ timeout: 15_000 });

// Each template occurs once across the people rows, plus any matching themes.
function peopleRows(page: Page) {
  return page.getByRole('region', {
    name: /^(One person|Two people) templates$/,
  });
}

async function returnToDesignMenu(page: Page) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page).toHaveURL(/\/design-menu$/);
}

test('template carousels scroll independently and respect the category filter', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(
    '/laser-etched-black-granite-headstone/select-template?setup=1',
  );
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 2 })).toHaveText([
    'One person',
    'Two people',
    'With photo',
    'Floral',
    'Faith',
    'Laser art',
    'Looking for more inspiration?',
  ]);
  const row = main.getByRole('region', { name: 'One person templates' });
  await main
    .getByRole('button', { name: 'Next templates in One person' })
    .click();
  await expect
    .poll(() => row.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(100);
  expect(
    await main
      .getByRole('region', { name: 'Floral templates' })
      .evaluate((el) => el.scrollLeft),
  ).toBe(0);
  await main.getByRole('button', { name: /^Floral/ }).click();
  await expect(main.getByRole('region')).toHaveCount(1);
  await expect(
    main.getByRole('region', { name: 'Floral templates' }),
  ).toBeVisible();
  await main.getByRole('button', { name: /^All/ }).click();
  await expect(peopleRows(page)).toHaveCount(2);
});

test('shows twelve YAG steel plaque renders and applies the dedication template', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/yag-lasered-stainless-steel-plaque/select-template');

  const gallery = peopleRows(page);
  await expect(gallery.locator('article:nth-child(-n+3) h3')).toHaveText([
    /Memorial Plaque/,
    /Dedication Plaque/,
    /Dove & Floral/,
    /Companion Plaque/,
  ]);
  const previews = gallery.locator('img[src*="yag-plaque-"]');
  await expect(previews).toHaveCount(12);
  await expect(page.getByRole('button', { name: 'With photo' })).toHaveCount(0);
  for (const preview of await previews.all()) {
    await preview.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        preview.evaluate((image: HTMLImageElement) => image.naturalWidth),
      )
      .toBeGreaterThan(0);
  }

  await gallery
    .getByRole('button', {
      name: 'Use template: Dedication Plaque',
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(
    /\/yag-lasered-stainless-steel-plaque\/select-material$/,
  );
  await expect(page.getByRole('button', { name: /Add Photo/ })).toHaveCount(0);
});

async function openSection(page: Page, name: string) {
  const section = page.getByRole('button', {
    name: new RegExp(`^\\d+ ${name}$`),
  });
  if ((await section.getAttribute('aria-expanded')) === 'false')
    await section.click();
}

test('applies a template, opens its photo slot and starts a blank design', async ({
  page,
}) => {
  await page.goto('/traditional-engraved-headstone/design-menu');
  await openSection(page, 'Setup');
  await page.getByRole('link', { name: 'Template', exact: true }).click();

  const templates = page.getByRole('main');
  await expect(page).toHaveURL(/\/select-template$/, { timeout: 15_000 });
  await expect(
    page.getByRole('heading', { name: 'Select Template' }),
  ).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(
    templates.getByRole('button', { name: /Start from scratch/ }),
  ).toBeVisible();
  await expect(
    templates.getByRole('button', { name: 'With photo' }),
  ).toContainText('4');
  const previews = peopleRows(page).locator('img[src*="/studio/traditional/"]');
  await expect(previews).toHaveCount(12);
  for (const image of await previews.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  }
  await templates.getByRole('button', { name: 'With photo' }).click();
  await expect(templates.locator('article')).toHaveCount(4);
  await templates
    .getByRole('button', { name: 'Use template: Companion Rose', exact: true })
    .click();
  await expect(page).toHaveURL(/\/select-material$/);
  await returnToDesignMenu(page);

  await page.getByRole('button', { name: 'Add Photo 2', exact: true }).click();
  await expect(page.getByTestId('designer-images-panel')).toBeVisible();
  await expect(page.getByLabel('Photo placement')).toHaveValue('1');

  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page).toHaveURL(/\/design-menu$/);
  await openSection(page, 'Design');
  await page.getByRole('button', { name: 'Inscriptions', exact: true }).click();
  await page.getByText(/^View all inscriptions/).click();

  const inscriptions = page.getByTestId('designer-inscriptions-panel');
  await inscriptions
    .getByRole('button', {
      name: 'Edit inscription 1: Alex Morgan',
      exact: true,
    })
    .click();
  await inscriptions
    .getByRole('textbox', { name: 'Inscription text' })
    .fill('Taylor Morgan');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page).toHaveURL(/\/design-menu$/);

  await openSection(page, 'Setup');
  await page.getByRole('link', { name: 'Template', exact: true }).click();
  await peopleRows(page)
    .getByRole('button', { name: 'Use template: Family Memorial', exact: true })
    .click();
  await expect(page).toHaveURL(/\/select-material$/);
  await returnToDesignMenu(page);
  await openSection(page, 'Design');
  await page.getByRole('button', { name: 'Inscriptions', exact: true }).click();
  await page.getByText(/^View all inscriptions/).click();

  await expect(
    inscriptions.getByRole('button', {
      name: /Edit inscription .*Taylor Morgan/,
    }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page).toHaveURL(/\/design-menu$/);

  await openSection(page, 'Setup');
  await page.getByRole('button', { name: 'New Design', exact: true }).click();
  await page
    .getByRole('main')
    .getByRole('button', { name: /Start from scratch/ })
    .click();
  await page.getByRole('button', { name: 'Clear and continue' }).click();
  await expect(page).toHaveURL(/\/select-material$/);
  await returnToDesignMenu(page);

  await expect(page.getByRole('button', { name: /Add Photo/ })).toHaveCount(0);
});

for (const [product, previewName] of [
  ['laser-etched-black-granite-headstone', /studio\/serpentine\//],
  ['laser-etched-black-granite-mini-headstone', /studio\/mini\/serpentine\//],
  ['laser-etched-black-granite-full-monument', /laser-monument-/],
  ['traditional-engraved-full-monument', /traditional-monument-/],
  ['stainless-steel-light-transmitting-headstone', /light-transmitting-/],
  ['stainless-steel-light-reflective-headstone', /light-reflective-/],
] as const) {
  test(`shows ${product} renders and applies the Classic Cross template`, async ({
    page,
  }) => {
    await page.goto(`/${product}/select-template`, {
      waitUntil: 'domcontentloaded',
    });

    const gallery = peopleRows(page);
    const cards = gallery.locator('article');
    const isLaser = product.startsWith('laser-');
    const isLaserHeadstone = product === 'laser-etched-black-granite-headstone';
    await expect(cards).toHaveCount(isLaserHeadstone ? 14 : 12);
    await expect(
      gallery.locator(
        isLaserHeadstone
          ? 'article:nth-child(-n+5) h3'
          : 'article:nth-child(-n+3) h3',
      ),
    ).toHaveText([
      ...(isLaserHeadstone ? [/Still Waters/, /Wings of Peace/] : []),
      /Classic Cross/,
      /Photo Tribute/,
      isLaser ? /Dove & Botanical/ : /Dove & Roses/,
      isLaser ? /Botanical Companions/ : /Companion Rose/,
      /Family Memorial/,
    ]);
    for (const card of await cards.all()) {
      const preview = card.locator('img');
      await preview.scrollIntoViewIfNeeded();
      await expect(preview).toHaveAttribute('src', previewName);
      await expect
        .poll(() =>
          preview.evaluate((image: HTMLImageElement) => image.naturalWidth),
        )
        .toBeGreaterThan(0);
    }

    await gallery
      .getByRole('button', { name: 'Use template: Classic Cross', exact: true })
      .click();
    await expect(page).toHaveURL(
      product === 'traditional-engraved-full-monument'
        ? /\/select-material$/
        : /\/select-size$/,
    );
    await returnToDesignMenu(page);
    await openSection(page, 'Design');
    await page
      .getByRole('button', { name: 'Inscriptions', exact: true })
      .click();
    await page.getByText(/^View all inscriptions/).click();

    await expect(
      page.getByRole('button', { name: /Edit inscription \d+: Alex Morgan/ }),
    ).toBeVisible();
  });
}

for (const [product, previewPrefix] of [
  ['bronze-plaque', 'bronze-'],
  ['laser-etched-black-granite-plaque', 'granite-plaque-'],
  ['full-colour-plaque', 'colour-plaque-'],
  ['traditional-engraved-plaque', 'traditional-plaque-'],
]) {
  test(`shows ${product} cards on mobile and opens the photo slot`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/${product}/design-menu`);
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await openSection(page, 'Setup');
    await page.getByRole('link', { name: 'Template', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/${product}/select-template$`), {
      timeout: 15_000,
    });
    await expect(
      page.getByRole('heading', { name: 'Select Template' }),
    ).toBeVisible();
    const gallery = peopleRows(page);
    await expect(gallery.locator('article:nth-child(-n+4) h3')).toHaveText([
      /Memorial Plaque/,
      /Dedication Plaque/,
      /Photo Plaque/,
      /Dove & Floral/,
      /Companion Plaque/,
    ]);
    await expect(gallery.locator(`img[src*="${previewPrefix}"]`)).toHaveCount(
      12,
    );
    const photoPlaque = gallery.getByRole('button', {
      name: 'Use template: Photo Plaque',
      exact: true,
    });
    await photoPlaque.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        gallery
          .locator('article')
          .filter({ hasText: 'Photo Plaque' })
          .locator('img')
          .evaluate((image: HTMLImageElement) => image.naturalWidth),
      )
      .toBeGreaterThan(0);
    await photoPlaque.click();

    await expect(page).toHaveURL(
      product === 'laser-etched-black-granite-plaque'
        ? /\/select-size$/
        : /\/select-material$/,
    );
    await returnToDesignMenu(page);
    await page
      .getByRole('button', { name: 'Add Photo 1', exact: true })
      .click();
    const images = page.getByTestId('designer-images-panel');
    await expect(images).toBeVisible();
    if (product === 'full-colour-plaque') {
      await expect(images.getByText('Click to upload photo')).toBeVisible();
    } else {
      await expect(images.getByLabel('Photo placement')).toHaveValue('0');
    }
  });
}

test('heart gallery applies on image click and lets the user cancel clearing', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(
    '/laser-etched-black-granite-headstone/select-shape?shapeId=38',
  );
  const main = page.getByRole('main');
  await expect(
    peopleRows(page).locator('article img[src*="/studio/heart/"]'),
  ).toHaveCount(14, { timeout: 20000 });
  await main.getByRole('button', { name: 'With photo' }).click();
  await expect(main.locator('article')).toHaveCount(4);
  await main
    .locator('article')
    .filter({ hasText: 'Botanical Companions' })
    .click({ position: { x: 60, y: 50 } });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/\/select-size$/);
  await page.goBack();
  await expect(
    peopleRows(page).getByRole('button', {
      name: 'Use template: Botanical Companions',
      pressed: true,
    }),
  ).toBeVisible();
  await main.getByRole('button', { name: /Start from scratch/ }).click();
  await main.getByRole('button', { name: 'Cancel' }).click();
  await expect(
    peopleRows(page).getByRole('button', {
      name: 'Use template: Botanical Companions',
      pressed: true,
    }),
  ).toBeVisible();
});

test('traditional heart applies Portrait & Doves directly with one photo slot', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/traditional-engraved-headstone/select-shape?shapeId=38');
  const main = page.getByRole('main');
  await expect(
    peopleRows(page).locator('article img[src*="/studio/traditional/heart/"]'),
  ).toHaveCount(12, { timeout: 20000 });
  await main.getByRole('button', { name: 'With photo' }).click();
  await main
    .locator('article')
    .filter({ hasText: 'Portrait & Doves' })
    .click({ position: { x: 60, y: 50 } });
  await expect(page).toHaveURL(
    /traditional-engraved-headstone\/select-material$/,
  );
  await returnToDesignMenu(page);
  await expect(page.getByRole('button', { name: /Add Photo/ })).toHaveCount(1);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('mini gallery follows the selected shape and applies the portrait directly', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/laser-etched-black-granite-mini-headstone/select-shape');
  await expect(page.getByText(/11 shapes available/i)).toBeVisible();
  await page
    .getByRole('button', { name: /Half Round/ })
    .first()
    .click();
  const main = page.getByRole('main');
  await expect(
    peopleRows(page).locator('article img[src*="/studio/mini/half-round/"]'),
  ).toHaveCount(12);
  await main.getByRole('button', { name: 'With photo' }).click();
  await expect(main.locator('article')).toHaveCount(4);
  await main
    .getByRole('button', { name: 'Use template: Guardian Angel' })
    .click();
  await expect(page).toHaveURL(/mini-headstone\/select-size$/);
  await returnToDesignMenu(page);
  await expect(page.getByRole('button', { name: /Add Photo/ })).toHaveCount(1);
});

for (const [product, folder] of [
  ['polish-traditional-full-monument', 'polish-monument'],
  ['stainless-steel-vitreous-enamel-inlaid-urn', 'urn'],
  ['laser-etched-pet-mini-headstone', 'pet-mini'],
  ['laser-etched-pet-plaque', 'pet-plaque'],
  ['laser-etched-pet-rock', 'pet-rock'],
]) {
  test(
    product + ' applies a portrait without an intermediate dialog',
    async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/' + product + '/select-template', {
        waitUntil: 'domcontentloaded',
      });
      const main = page.getByRole('main');
      await expect(
        peopleRows(page).locator('article img[src*="/studio/' + folder + '/"]'),
      ).toHaveCount(12);
      await main.getByRole('button', { name: 'With photo' }).click();
      const cards = main.locator('article');
      await expect(cards).toHaveCount(4);
      for (const img of await cards.locator('img').all()) {
        await img.scrollIntoViewIfNeeded();
        await expect
          .poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth))
          .toBeGreaterThan(0);
      }
      await main
        .getByRole('button', { name: 'Use template: Guardian Angel' })
        .click();
      await expect(page).toHaveURL(
        product.startsWith('laser-') ? /\/select-size$/ : /\/select-material$/,
      );
      await returnToDesignMenu(page);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Add Photo/ })).toHaveCount(
        1,
      );
    },
  );
}
