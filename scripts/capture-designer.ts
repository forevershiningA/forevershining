import { chromium, expect } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

async function main() {
  const origin = process.argv.includes('--live')
    ? 'https://forevershining.org'
    : 'http://localhost:3000';
  const browser = await chromium.launch({
    args: ['--enable-unsafe-swiftshader'],
  });
  const marker = 'FS-3D-' + randomBytes(6).toString('hex');
  const folder = 'test-results/' + marker;
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      serviceWorkers: 'block',
    });
    page.setDefaultTimeout(45000);
    // Capture only the save body. No write request reaches the public site.
    await page.route('**/*', (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.origin !== origin) return route.fulfill({ status: 204 });
      if (url.pathname === '/api/auth/session')
        return route.fulfill({ json: { user: { id: 'preview-test' } } });
      if (req.method() !== 'GET' && req.method() !== 'HEAD')
        return route.fulfill({
          status: 400,
          json: { message: 'Captured for isolated save' },
        });
      return route.continue();
    });
    await page.routeWebSocket(/.*/, (ws) => ws.close());
    console.log('Loading', origin);
    await page.goto(origin + '/traditional-engraved-headstone/inscriptions', {
      waitUntil: 'domcontentloaded',
    });
    console.log('Waiting for catalogue and scene');
    await page.waitForFunction(() => {
      const w = window as unknown as {
        __r3fGL?: { domElement: HTMLCanvasElement };
      };
      return w.__r3fGL?.domElement.checkVisibility({ opacityProperty: true });
    });
    const text = 'ALEX MORGAN';
    const panel = page.getByTestId('designer-inscriptions-panel');
    await panel.getByRole('textbox', { name: 'Inscription text' }).fill(text);
    await panel
      .getByRole('button', { name: 'Add Inscription', exact: true })
      .click();
    await page.getByTitle('Go to Save Design', { exact: true }).click();
    await page.getByLabel('Design Name', { exact: true }).fill(marker);
    console.log('Capturing save');
    const sent = page.waitForRequest(
      (r) => r.url().endsWith('/api/projects') && r.method() === 'POST',
    );
    await page
      .locator('form')
      .getByRole('button', { name: 'Save Design', exact: true })
      .click();
    const payload = (await sent).postDataJSON();
    expect(payload.designState.productId).toBe('124');
    expect(
      payload.designState.inscriptions.map((l: { text: string }) => l.text),
    ).toEqual([text]);
    expect(payload.currency).toBe('AUD');
    expect(payload.totalPriceCents).toBeGreaterThan(0);
    expect(Math.round(payload.pricingBreakdown.total * 100)).toBe(
      payload.totalPriceCents,
    );
    const preview = payload.designState.metadata.screenshot;
    expect(preview.startsWith('data:image/jpeg;base64,')).toBe(true);
    await mkdir(folder, { recursive: true });
    await writeFile(
      folder + '/preview.jpg',
      Buffer.from(preview.split(',')[1], 'base64'),
    );
    await writeFile(folder + '/payload.json', JSON.stringify(payload));
    console.log(
      marker,
      payload.currency,
      payload.totalPriceCents / 100,
      folder,
    );
  } finally {
    await browser.close();
  }
  const result = spawnSync(
    process.execPath,
    [
      'node_modules/vitest/vitest.mjs',
      'run',
      '--config',
      'vitest.delivery.config.ts',
    ],
    { env: { ...process.env, HEALTH_DESIGNER_ID: marker }, stdio: 'inherit' },
  );
  if (result.status !== 0) throw Error('Isolated save failed');
  const dry = spawnSync(
    process.execPath,
    [
      'node_modules/tsx/dist/cli.mjs',
      'scripts/check-inbox.ts',
      '--dry-run',
      marker,
    ],
    { stdio: 'inherit' },
  );
  if (dry.status !== 0) throw Error('Quote verification failed');
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
