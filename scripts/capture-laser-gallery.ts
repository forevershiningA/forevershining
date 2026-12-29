// Run with pnpm exec tsx scripts/capture-laser-gallery.ts against the local dev server.
import { chromium } from 'playwright';
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { laserShapes, miniShapes } from '../lib/laser-template-layouts';

async function main() {
  const browser = await chromium.launch({
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 940 },
    });
    page.setDefaultTimeout(60000);
    const mini = process.env.MINI === '1';
    const traditional = process.env.TRADITIONAL === '1';
    await page.goto(
      (process.env.BASE_URL ?? 'http://localhost:3000') +
        (mini
          ? '/laser-etched-black-granite-mini-headstone'
          : traditional
            ? '/traditional-engraved-headstone'
            : '/laser-etched-black-granite-headstone') +
        '/select-template?captureGallery' +
        (process.env.PORTRAITS_ONLY === '1' ? '&portraits' : ''),
      { waitUntil: 'domcontentloaded' },
    );
    const scene = page.locator('[data-template-scene]');
    await scene.waitFor();
    for (const [file, name] of Object.entries(
      mini ? miniShapes : laserShapes,
    )) {
      if (process.argv.length > 2 && !process.argv.slice(2).includes(name))
        continue;
      const dir =
        'public/images/template-previews/studio/' +
        (mini ? 'mini/' : traditional ? 'traditional/' : '') +
        name.toLowerCase().replaceAll(' ', '-');
      await mkdir(dir, { recursive: true });
      await page.evaluate((file) => {
        const store = (
          window as Window & {
            __headstoneStore?: {
              setState: (value: { shapeUrl: string }) => void;
            };
          }
        ).__headstoneStore;
        if (!store) throw new Error('Use the development server');
        store.setState({ shapeUrl: '/shapes/headstones/' + file });
      }, file);
      await page
        .getByText('· ' + name, { exact: false })
        .first()
        .waitFor();
      await scene.locator('canvas').waitFor();
      const count = Number(await scene.getAttribute('data-count'));
      const seen = new Set<string>();
      for (let i = 0; i < count; i++) {
        const id = await scene.getAttribute('data-template-scene');
        if (!id || seen.has(id))
          throw new Error('Missing or repeated template ' + id);
        seen.add(id);
        await page.waitForTimeout(i === 0 ? 3600 : 950);
        let png = await scene.screenshot();
        for (
          let attempt = 0;
          (await sharp(png).stats()).channels[0].min > 50;
          attempt++
        ) {
          if (attempt === 5) throw new Error('Stone did not render for ' + id);
          await page.waitForTimeout(1000);
          png = await scene.screenshot();
        }
        await sharp(png)
          .webp({ quality: 93 })
          .toFile(dir + '/' + id + '.webp');
        await page.getByRole('button', { name: 'Next template' }).click();
      }
      console.log(name, seen.size);
    }
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
