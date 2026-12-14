// Run with pnpm exec tsx scripts/capture-laser-gallery.ts against the local dev server.
import { chromium } from 'playwright';
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { laserShapes } from '../lib/laser-template-layouts';

async function main() {
  const browser = await chromium.launch({
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 940 },
    });
    page.setDefaultTimeout(60000);
    const traditional = process.env.TRADITIONAL === '1';
    await page.goto(
      (process.env.BASE_URL ?? 'http://localhost:3000') +
        (traditional
          ? '/traditional-engraved-headstone'
          : '/laser-etched-black-granite-headstone') +
        '/select-template?captureGallery' +
        (process.env.PORTRAITS_ONLY === '1' ? '&portraits' : ''),
      { waitUntil: 'domcontentloaded' },
    );
    const scene = page.locator('[data-template-scene]');
    await scene.waitFor();
    const count = Number(await scene.getAttribute('data-count'));
    for (const [file, name] of Object.entries(laserShapes)) {
      if (process.argv.length > 2 && !process.argv.slice(2).includes(name))
        continue;
      const dir =
        'public/images/template-previews/studio/' +
        (traditional ? 'traditional/' : '') +
        name.toLowerCase();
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
      const seen = new Set<string>();
      for (let i = 0; i < count; i++) {
        const id = await scene.getAttribute('data-template-scene');
        if (!id || seen.has(id))
          throw new Error('Missing or repeated template ' + id);
        seen.add(id);
        await page.waitForTimeout(i === 0 ? 3600 : 950);
        const png = await scene.screenshot();
        const { channels } = await sharp(png).stats();
        if (channels[0].min > 50)
          throw new Error('Stone did not render for ' + id);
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
