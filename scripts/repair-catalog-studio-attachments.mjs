import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

const published = 'lib/design-studio-ids.json';
const directory = 'tmp/studio-attachment-audit';
const report = path.join(directory, 'scan.ndjson');
const renderQueue = path.join(directory, 'rerender.json');
const args = process.argv.slice(2);
const scanArgs = args.filter((arg) => /^--(?:workers|base|ids)=/.test(arg));
if (scanArgs.length !== args.length)
  throw new Error('Unsupported repair option');
const baseArgs = scanArgs.filter((arg) => arg.startsWith('--base='));
const ids = scanArgs
  .find((arg) => arg.startsWith('--ids='))
  ?.slice(6)
  .split(',');
const publishedIds = JSON.parse(await fs.readFile(published, 'utf8'));
const selected = new Set(ids ?? publishedIds);

function runRenderer(options) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      ['scripts/render-design-preview-candidates.mjs', ...options],
      { stdio: 'inherit' },
    );
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error('Studio renderer exited with ' + (signal ?? code)));
    });
  });
}

await fs.mkdir(directory, { recursive: true });
await runRenderer([
  '--catalog-studio=' + published,
  '--scan-attachments=' + report,
  ...scanArgs,
]);

const latest = new Map(
  (
    await fs.readFile(report, 'utf8').catch((error) => {
      if (error.code === 'ENOENT') return '';
      throw error;
    })
  )
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
    .filter((record) => selected.has(record.id))
    .map((record) => [record.id, record]),
);
const failed = [...latest.values()].filter((record) => record.errors.length);
const flagged = [...latest.values()]
  .filter((record) => !record.errors.length && record.hiddenAttachments > 0)
  .map((record) => record.id);
await fs.writeFile(renderQueue, JSON.stringify(flagged, null, 2) + '\n');
console.log(
  `Scanned ${latest.size}/${selected.size}. Flagged ${flagged.length}. Scan errors ${failed.length}.`,
);
if (flagged.length) {
  await runRenderer([
    '--catalog-studio=' + renderQueue,
    '--retry-errors',
    ...baseArgs,
  ]);
  const { records } = JSON.parse(
    await fs.readFile('tmp/catalog-studio-candidates/manifest.json', 'utf8'),
  );
  const candidates = new Map(records.map((record) => [record.id, record]));
  const incomplete = flagged.filter((id) => {
    const record = candidates.get(id);
    return !record || record.errors.length || record.images.length !== 4;
  });
  console.log(
    `Rendered ${flagged.length - incomplete.length}/${flagged.length} flagged designs.`,
  );
  if (incomplete.length) {
    console.error('Incomplete renders: ' + incomplete.join(', '));
    process.exitCode = 1;
  }
}
