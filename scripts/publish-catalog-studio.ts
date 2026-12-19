import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { getPublishedDesigns } from '../lib/design-publication';
import studioIds from '../lib/design-studio-ids.json';

async function main() {
  const staging = 'tmp/catalog-studio-candidates';
  const destination = 'public/screenshots/studio';
  const manifestPath = 'lib/design-studio-ids.json';
  const args = process.argv.slice(2);
  const allComplete = args.length === 1 && args[0] === '--all-complete';
  if (!allComplete && (!args.length || args.some((id) => !/^\d+$/.test(id)))) {
    throw new Error('Pass candidate IDs or --all-complete');
  }

  const published = new Set(getPublishedDesigns().map(({ id }) => id));
  const manifest: {
    records: Array<{
      id: string;
      errors: string[];
      images: { filename: string }[];
    }>;
  } = JSON.parse(
    await fs.readFile(path.join(staging, 'manifest.json'), 'utf8'),
  );
  const records = new Map(
    manifest.records.map((record) => [record.id, record]),
  );
  const existing = new Set(studioIds);
  const ids = allComplete
    ? [...records.values()]
        .filter(
          ({ id, errors, images }) =>
            published.has(id) &&
            !existing.has(id) &&
            !errors.length &&
            images.length === 4,
        )
        .map(({ id }) => id)
    : [...new Set(args)];

  const files = [];
  for (const id of ids) {
    const record = records.get(id);
    if (!published.has(id) || !record || record.errors.length) {
      throw new Error(`Design ${id} is not eligible for a studio preview`);
    }
    for (const [suffix, width, height, format] of [
      ['.webp', 1200, 900, 'webp'],
      ['-front.webp', null, null, 'webp'],
      ['-small.webp', 480, 360, 'webp'],
      ['-social.jpg', 1200, 630, 'jpeg'],
    ] as const) {
      const filename = id + suffix;
      if (!record.images.some((image) => image.filename === filename)) {
        throw new Error(`Incomplete studio preview for ${id}`);
      }
      const image = await sharp(path.join(staging, filename)).metadata();
      if (
        image.format !== format ||
        (width && image.width !== width) ||
        (height && image.height !== height)
      ) {
        throw new Error(`Unexpected dimensions or format for ${filename}`);
      }
      files.push(filename);
    }
  }

  await fs.mkdir(destination, { recursive: true });
  for (const filename of files) {
    await fs.copyFile(
      path.join(staging, filename),
      path.join(destination, filename),
    );
  }
  const updated = [...new Set([...studioIds, ...ids])];
  await fs.writeFile(
    manifestPath + '.tmp',
    JSON.stringify(updated, null, 2) + '\n',
  );
  await fs.rename(manifestPath + '.tmp', manifestPath);
  console.log(`Published local studio assets for ${ids.length} design(s)`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
