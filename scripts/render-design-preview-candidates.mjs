/** Local 3D renders for editorial review. Never replaces approved gallery assets. */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { chromium } from 'playwright';
import sharp from 'sharp';
import fixtures from './utils/design-preview-fixtures.cjs';
import sanitizer from './utils/inscription-sanitizer.js';
import { writeStudioAssets } from './utils/studio-preview-assets.mjs';
const { PORTRAIT_PATH, PORTRAIT_SVG, preparePreviewContent } = fixtures;
const demoPortrait = await sharp(Buffer.from(PORTRAIT_SVG)).png().toBuffer();

const root = process.cwd();
const catalog = JSON.parse(
  await fs.readFile(path.join(root, 'lib/saved-designs-data.json'), 'utf8'),
);
const sources = JSON.parse(
  await fs.readFile(path.join(root, 'lib/design-source-manifest.json'), 'utf8'),
);
const pilot = JSON.parse(
  await fs.readFile(
    path.join(root, 'docs/audits/2026-10-16-designs/pilot.json'),
    'utf8',
  ),
).projects;
const arg = (key) =>
  process.argv
    .find((value) => value.startsWith('--' + key + '='))
    ?.split('=')
    .slice(1)
    .join('=');
const studioQueue = arg('catalog-studio');
const scanReport = arg('scan-attachments');
const retryErrors = process.argv.includes('--retry-errors');
if (scanReport && !studioQueue)
  throw new Error('Attachment scans require --catalog-studio');
const workers = Number(arg('workers') ?? 1);
if (
  !Number.isSafeInteger(workers) ||
  workers < 1 ||
  (!scanReport && workers !== 1)
)
  throw new Error(
    '--workers must be a positive integer and requires --scan-attachments',
  );
const contentPolicy = studioQueue
  ? 'catalog-example-inscriptions-and-demo-portrait-v1'
  : 'synthetic-word-length-and-demo-portrait-v2';
const hidden = new Set(
  JSON.parse(
    await fs.readFile(
      path.join(root, 'lib/design-hidden-manifest.json'),
      'utf8',
    ),
  ).map(({ id }) => id),
);
const queue = studioQueue
  ? JSON.parse(await fs.readFile(studioQueue, 'utf8'))
  : pilot.map((design) => design.id);
const requested = arg('ids')?.split(',') ?? queue;
if (requested.some((id) => !queue.includes(id) || !catalog[id]))
  throw new Error('Unknown ID or design missing from the render queue');
const base = arg('base') ?? 'http://localhost:3002';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname))
  throw new Error('Candidate rendering requires a local development server');
const destination = path.join(
  root,
  studioQueue
    ? 'tmp/catalog-studio-candidates'
    : 'docs/audits/2026-10-16-designs/preview-candidates',
);
const previousManifest = await fs
  .readFile(path.join(destination, 'manifest.json'), 'utf8')
  .then(JSON.parse)
  .catch((error) => {
    if (error.code === 'ENOENT') return { records: [] };
    throw error;
  });
const cameraPolicy = studioQueue
  ? 'studio-and-front-bounds-v1'
  : 'product-front-bounds-v2';
const attachmentPolicy = studioQueue ? 'supported-surface-v1' : undefined;
const scanRecords = scanReport
  ? await fs
      .readFile(scanReport, 'utf8')
      .then((contents) =>
        contents
          .trim()
          .split('\n')
          .filter(Boolean)
          .map((line) => JSON.parse(line)),
      )
      .catch((error) => {
        if (error.code === 'ENOENT') return [];
        throw error;
      })
  : [];
const scanned = new Set(
  scanRecords
    .filter(
      (record) =>
        record.attachmentPolicy === attachmentPolicy &&
        record.configurationVersion === sources[record.id]?.version &&
        !record.errors.length,
    )
    .map(({ id }) => id),
);
const currentRecords = previousManifest.records.filter(
  (record) =>
    record.contentPolicy === contentPolicy &&
    record.attachmentPolicy === attachmentPolicy,
);
const completed = new Set(
  currentRecords
    .filter(
      (record) => record.errors.length === 0 && record.images.length === 4,
    )
    .map(({ id }) => id),
);
const attempted = new Set(currentRecords.map(({ id }) => id));
const limit = arg('limit') === undefined ? Infinity : Number(arg('limit'));
if (limit !== Infinity && (!Number.isSafeInteger(limit) || limit < 1))
  throw new Error('Limit must be a positive integer');
const ids = [...new Set(requested)]
  .filter(
    (id) =>
      !studioQueue ||
      (!hidden.has(id) &&
        !(
          scanReport
            ? scanned
            : retryErrors || arg('ids')
              ? completed
              : attempted
        ).has(id)),
  )
  .slice(0, limit);
const retainedRecords = previousManifest.records.filter(
  (record) => !ids.includes(record.id),
);
const manifest = (records) =>
  JSON.stringify(
    {
      status: 'candidates-not-approved',
      records: [...retainedRecords, ...records],
    },
    null,
    2,
  ) + '\n';
// Writing assets into the watched repo during capture can trigger Fast Refresh
// between HTML and chunk requests. Stage the whole batch outside the repo.
const output = scanReport
  ? undefined
  : await fs.mkdtemp(path.join(os.tmpdir(), 'fs-design-previews-'));
await fs.mkdir(scanReport ? path.dirname(scanReport) : destination, {
  recursive: true,
});
const launchBrowser = () =>
  chromium.launch({
    headless: true,
    args: [
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--disable-gpu-sandbox',
    ],
  });
let browser = await launchBrowser();
const records = [];
const runtimeSha256 = crypto
  .createHash('sha256')
  .update(
    (
      await Promise.all(
        [
          'lib/saved-design-loader-utils.ts',
          'lib/canonical-design-source.ts',
          'lib/design-layout-contracts.ts',
          'lib/legacy-photo-size.js',
          'lib/image-size-options.json',
          'lib/headstone-store/project-slice.ts',
          'lib/headstone-store/product-appearance-slice.ts',
          'lib/headstone-store/product-configuration-slice.ts',
          'components/three/ImageModel.tsx',
          'components/three/headstone/ShapeSwapper.tsx',
          'scripts/utils/design-preview-fixtures.cjs',
        ].map((filename) => fs.readFile(path.join(root, filename))),
      )
    )
      .map((buffer) => buffer.toString('utf8'))
      .join('\n'),
  )
  .digest('hex');
async function bounded(promise, milliseconds = 60000) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Preview operation timed out')),
          milliseconds,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
async function processDesign(id, record) {
  const metadata = catalog[id],
    source = sources[id];
  if (source?.status !== 'source-ready') {
    record.errors.push('Source requires review');
    return;
  }
  if (source.elementCounts.logos) {
    record.errors.push('Demonstration photo/logo required before rendering');
    return;
  }
  const context = await browser.newContext({
    viewport: { width: 1600, height: 1200 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const evaluate = (callback, argument) =>
    bounded(page.evaluate(callback, argument));
  page.on('pageerror', (error) => record.errors.push(error.message));
  console.log(id + ': opening local designer');
  try {
    // Exact local paths preserve the runtime fallback order. A missing p3d
    // candidate gets 404; it must not be fulfilled with an unrelated version.
    await page.route(
      /\/(?:designs|canonical-designs)\/[^/]+\/\d+\.json(?:\?.*)?$/,
      async (route) => {
        const pathname = new URL(route.request().url()).pathname;
        const requestedId = pathname.match(/\/(\d+)\.json$/)?.[1];
        if (requestedId !== id) {
          await route.fulfill({ status: 404, body: '' });
          return;
        }
        try {
          const payload = JSON.parse(
            await fs.readFile(
              path.join(root, 'public', pathname.replace(/^\/+/, '')),
              'utf8',
            ),
          );
          if (
            String(payload.source?.id) !== id ||
            String(payload.product?.id) !== source.productId
          )
            throw new Error('Source mismatch');
          preparePreviewContent(
            payload,
            studioQueue
              ? (text) => sanitizer.sanitizeInscription(text, metadata.category)
              : undefined,
          );
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(payload),
          });
        } catch {
          await route.fulfill({ status: 404, body: '' });
        }
      },
    );
    // Avoid telemetry and external media in isolated asset generation.
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith(PORTRAIT_PATH)) {
        await route.fulfill({
          status: 200,
          contentType: 'image/png',
          body: demoPortrait,
        });
        return;
      }
      if (
        url.origin !== new URL(base).origin ||
        /\/api\/(?:analytics|client-webgl-report)/.test(url.pathname) ||
        (url.pathname.startsWith('/api/') && route.request().method() !== 'GET')
      )
        await route.abort();
      else await route.fallback();
    });
    await page.goto(base + '/select-size', {
      waitUntil: 'domcontentloaded',
      timeout: 90000,
    });
    await page.waitForFunction(
      () => typeof window.__loadDesignById === 'function' && !!window.__r3fGL,
      undefined,
      { timeout: 90000 },
    );
    console.log(id + ': loading canonical source');
    const loaded = await evaluate(
      (designId) => window.__loadDesignById(designId),
      id,
    );
    if (!loaded.success) throw new Error(loaded.message);
    await evaluate(() => {
      const state = window.__headstoneStore.getState();
      state.setScreenshotMode(true);
      for (const setter of [
        'setSelected',
        'setSelectedInscriptionId',
        'setSelectedAdditionId',
        'setSelectedMotifId',
        'setSelectedImageId',
        'setSelectedEmblemId',
      ])
        state[setter]?.(null);
    });
    await page.waitForFunction(
      () => {
        const state = window.__headstoneStore?.getState();
        const headstone = window.__r3fScene?.getObjectByName('headstone');
        return (
          state &&
          !state.loading &&
          !state.baseSwapping &&
          headstone?.geometry?.attributes?.position?.count > 0
        );
      },
      undefined,
      { timeout: 60000 },
    );
    // Observe a stable scene rather than clearing flags or accepting a fixed delay.
    await evaluate(async () => {
      let signature = '',
        stable = 0;
      const deadline = performance.now() + 30000;
      while (stable < 12 && performance.now() < deadline) {
        await new Promise(requestAnimationFrame);
        const scene = window.__r3fScene;
        let next = '';
        scene.traverse((object) => {
          if (object.isMesh)
            next +=
              object.uuid +
              ':' +
              object.geometry?.attributes?.position?.count +
              ':' +
              object.material?.map?.version +
              ';';
        });
        stable = next === signature ? stable + 1 : 0;
        signature = next;
      }
      if (stable < 12) throw new Error('Scene did not settle');
    });
    if (scanReport) {
      record.hiddenAttachments = await evaluate(() =>
        window.__countUnsupportedStudioAttachments(),
      );
      console.log(
        id + ': ' + record.hiddenAttachments + ' unsupported attachment(s)',
      );
      return;
    }
    record.layout = await evaluate(() => {
      const state = window.__headstoneStore.getState();
      const scene = window.__r3fScene;
      scene.updateMatrixWorld(true);
      const body = scene.getObjectByName('headstone');
      body.geometry.computeBoundingBox();
      const boundsOf = (object) => {
        const box = body.geometry.boundingBox.clone().makeEmpty();
        object.traverse((mesh) => {
          if (!mesh.isMesh || !mesh.visible || !mesh.geometry) return;
          mesh.geometry.computeBoundingBox();
          box.union(
            mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld),
          );
        });
        return { min: box.min.toArray(), max: box.max.toArray() };
      };
      const imageBounds = [];
      scene.traverse((object) => {
        if (object.name.startsWith('image-') && object.isGroup)
          imageBounds.push({ name: object.name, bounds: boundsOf(object) });
      });
      return {
        productMm: { width: state.widthMm, height: state.heightMm },
        inscriptions: state.inscriptions.map(
          ({ xPos, yPos, sizeMm, target, coordinateSpace }) => ({
            xPos,
            yPos,
            sizeMm,
            target,
            coordinateSpace: coordinateSpace ?? 'surface-local',
          }),
        ),
        images: state.selectedImages.map(
          ({ widthMm, heightMm, xPos, yPos, target }) => ({
            widthMm,
            heightMm,
            xPos,
            yPos,
            target,
          }),
        ),
        bodyBounds: boundsOf(body),
        imageBounds,
      };
    });
    for (const axis of ['width', 'height']) {
      const expected = source.dimensionsMm[axis];
      if (
        expected > 0 &&
        Math.abs(record.layout.productMm[axis] - expected) > 1
      ) {
        throw new Error(
          'Rendered product dimensions differ from the source: ' + axis,
        );
      }
    }
    const sourceBytes = await fs.readFile(
      path.join(root, 'public', source.path.replace(/^\/+/, '')),
    );
    record.sourceSha256 = crypto
      .createHash('sha256')
      .update(sourceBytes)
      .digest('hex');
    record.configurationVersion = source.version;
    for (const role of studioQueue
      ? ['front', 'studio']
      : ['overview', 'detail']) {
      const render = await evaluate(
        ({ role }) => {
          const scene = window.__r3fScene,
            renderer = window.__r3fGL;
          const headstone = scene.getObjectByName('headstone');
          if (!headstone?.geometry) throw new Error('Product geometry missing');
          scene.updateMatrixWorld(true);
          const box = headstone.geometry.boundingBox?.clone();
          if (!box) {
            headstone.geometry.computeBoundingBox();
          }
          const bounds = (
            box ?? headstone.geometry.boundingBox.clone()
          ).makeEmpty();
          for (const name of ['headstone', 'base', 'ledger', 'kerbset']) {
            const object = scene.getObjectByName(name);
            if (!object) continue;
            object.traverse((mesh) => {
              if (!mesh.isMesh || !mesh.visible || !mesh.geometry) return;
              mesh.geometry.computeBoundingBox();
              bounds.union(
                mesh.geometry.boundingBox
                  .clone()
                  .applyMatrix4(mesh.matrixWorld),
              );
            });
          }
          if (bounds.isEmpty()) throw new Error('Product bounds empty');
          const camera = window.__r3fCamera.clone();
          if (!camera.isPerspectiveCamera)
            throw new Error('Expected perspective camera');
          const center = bounds.getCenter(camera.position.clone());
          const size = bounds.getSize(camera.position.clone());
          camera.aspect = 4 / 3;
          const vertical = (camera.fov * Math.PI) / 360;
          const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
          const radius = size.length() / 2;
          const distance =
            (radius / Math.sin(Math.min(vertical, horizontal))) * 1.12;
          const direction = camera.position
            .clone()
            .set(
              role === 'studio' ? 0.34 : role === 'front' ? 0 : 0.08,
              role === 'studio' ? 0.14 : role === 'front' ? 0 : 0.12,
              1,
            );
          const studio = role === 'front' || role === 'studio';
          const rotation = studio
            ? headstone.getWorldQuaternion(camera.quaternion.clone())
            : null;
          if (rotation) direction.applyQuaternion(rotation);
          else direction.transformDirection(headstone.matrixWorld);
          camera.up.copy(camera.position.clone().set(0, 1, 0));
          if (rotation) camera.up.applyQuaternion(rotation);
          else camera.up.transformDirection(headstone.matrixWorld);
          if (role === 'detail') {
            headstone.geometry.computeBoundingBox();
            headstone.geometry.boundingBox
              .clone()
              .applyMatrix4(headstone.matrixWorld)
              .getCenter(center);
          }
          camera.position
            .copy(center)
            .addScaledVector(
              direction,
              role === 'detail' ? distance * 0.55 : distance,
            );
          camera.lookAt(center);
          camera.near = Math.max(0.0001, distance / 1000);
          camera.far = Math.max(100, distance * 20);
          camera.updateProjectionMatrix();
          camera.updateMatrixWorld(true);
          const projected = [];
          for (const x of [bounds.min.x, bounds.max.x])
            for (const y of [bounds.min.y, bounds.max.y])
              for (const z of [bounds.min.z, bounds.max.z])
                projected.push(center.clone().set(x, y, z).project(camera));
          const clipped = projected.some(
            (point) =>
              !Number.isFinite(point.x) ||
              Math.abs(point.x) > 0.94 ||
              Math.abs(point.y) > 0.94 ||
              Math.abs(point.z) > 1,
          );
          if ((studio || role === 'overview') && clipped)
            throw new Error('Product is clipped by the overview camera');
          scene.traverse((object) => {
            if (
              object.userData?.selectionGeometry ||
              object.userData?.outlineGeometry ||
              object.isLineSegments ||
              (studio &&
                ['concrete-foundation', 'foundation-contact-shadow'].includes(
                  object.name,
                ))
            )
              object.visible = false;
          });
          scene.background = null;
          scene.fog = null;
          renderer.setPixelRatio(1);
          renderer.setSize(1600, 1200, false);
          renderer.setClearColor(0, 0);
          const restoreAttachments = studio
            ? window.__hideUnsupportedStudioAttachments()
            : undefined;
          try {
            renderer.render(scene, camera);
            return {
              png: renderer.domElement.toDataURL('image/png').split(',')[1],
              bounds: { min: bounds.min.toArray(), max: bounds.max.toArray() },
              projected: projected.map((p) => p.toArray()),
            };
          } finally {
            restoreAttachments?.();
          }
        },
        { role },
      );
      const png = Buffer.from(render.png, 'base64');
      const stats = await sharp(png)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      let opaque = 0,
        touchesEdge = false;
      for (let y = 0; y < stats.info.height; y++)
        for (let x = 0; x < stats.info.width; x++) {
          if (stats.data[(y * stats.info.width + x) * 4 + 3] > 10) {
            opaque++;
            if (
              x < 4 ||
              y < 4 ||
              x >= stats.info.width - 4 ||
              y >= stats.info.height - 4
            )
              touchesEdge = true;
          }
        }
      if (opaque < 1600 * 1200 * 0.01)
        throw new Error('Empty or microscopic render');
      if (studioQueue) {
        if (touchesEdge) throw new Error('Rendered project touches the edge');
        record.images.push(
          ...(await writeStudioAssets({ id, role, png, output })),
        );
        continue;
      }
      for (const width of [480, 960, 1600]) {
        const filename = id + '-' + role + '-' + width + '.webp';
        const budget = { 480: 50000, 960: 150000, 1600: 300000 }[width];
        let buffer, quality;
        for (quality of [86, 82, 78, 74]) {
          buffer = await sharp(png)
            .resize(width, (width * 3) / 4)
            .webp({ quality })
            .toBuffer();
          if (buffer.length <= budget) break;
        }
        if (buffer.length > budget)
          record.errors.push('Image exceeds byte budget: ' + filename);
        await fs.writeFile(path.join(output, filename), buffer);
        record.images.push({
          role,
          filename,
          width,
          height: (width * 3) / 4,
          bytes: buffer.length,
          quality,
          contentTouchesEdge: touchesEdge,
          alt: `${metadata.productSlug.replaceAll('-', ' ')} template, ${role === 'overview' ? 'full product view' : 'layout detail'}`,
          generatedAt: new Date().toISOString(),
        });
      }
      if (role === 'overview' && touchesEdge)
        record.errors.push(
          'Rendered content reaches the overview edge; inspect layout overflow',
        );
    }
    console.log(id + ': candidate images saved, review pending');
  } catch (error) {
    record.errors.push(error.message);
    record.readiness = await evaluate(() => ({
      loader: typeof window.__loadDesignById,
      scene: !!window.__r3fScene,
      canvas: !!document.querySelector('canvas'),
      loading: window.__headstoneStore?.getState()?.loading,
      baseSwapping: window.__headstoneStore?.getState()?.baseSwapping,
    })).catch(() => null);
    console.log(id + ': ' + error.message);
  } finally {
    await bounded(context.close(), 15000);
    if (!studioQueue) {
      await bounded(browser.close(), 15000);
      browser = await launchBrowser();
    }
  }
  if (studioQueue && !scanReport) {
    for (const { filename } of record.images)
      await fs
        .rename(path.join(output, filename), path.join(destination, filename))
        .catch(async (error) => {
          if (error.code !== 'EXDEV') throw error;
          await fs.copyFile(
            path.join(output, filename),
            path.join(destination, filename),
          );
          await fs.unlink(path.join(output, filename));
        });
  }
}

async function processQueue(queue) {
  for (const id of queue) {
    const record = scanReport
      ? {
          id,
          attachmentPolicy,
          configurationVersion: sources[id]?.version,
          errors: [],
        }
      : {
          id,
          approval: 'pending',
          contentPolicy,
          cameraPolicy,
          attachmentPolicy,
          source: sources[id]?.path,
          runtimeSha256,
          images: [],
          errors: [],
        };
    try {
      await processDesign(id, record);
    } catch (error) {
      if (!scanReport) throw error;
      record.errors.push(error.message);
      console.error(id + ': ' + error.message);
    }
    if (scanReport) {
      const line = JSON.stringify(record) + '\n';
      scanWrite = scanWrite.then(() => scanLog.appendFile(line));
      await scanWrite;
    } else {
      records.push(record);
      await fs.writeFile(
        path.join(studioQueue ? destination : output, 'manifest.json'),
        manifest(records),
      );
    }
  }
}

const scanLog = scanReport ? await fs.open(scanReport, 'a') : undefined;
let scanWrite = Promise.resolve();
try {
  const queue = ids.values();
  const results = await Promise.allSettled(
    Array.from({ length: Math.min(workers, ids.length) }, () =>
      processQueue(queue),
    ),
  );
  const failure = results.find((result) => result.status === 'rejected');
  if (failure) throw failure.reason;
} finally {
  await bounded(browser.close(), 15000);
  if (scanLog) await scanLog.close();
  if (output) {
    await fs.writeFile(path.join(output, 'manifest.json'), manifest(records));
    await fs.cp(output, destination, { recursive: true });
    for (const filename of await fs.readdir(output))
      await fs.unlink(path.join(output, filename));
    await fs.rmdir(output);
  }
}
