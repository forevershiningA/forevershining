import sharp from 'sharp';
import { mkdir, readFile } from 'node:fs/promises';

const root = 'public/textures/forever';
const output = root + '/slabs';
await mkdir(output, { recursive: true });
await mkdir('tmp', { recursive: true });

// 8 x 350 mm. Overlap patches on a torus so both slab edges wrap seamlessly.
// Rotate by quarter turns only for isotropic stones. Normalise the variance
// across transitions to avoid a grid of low-contrast seams.
const directional = new Set([
  'Darwin-Brown',
  'Multicolour-red',
  'Noble-Red',
  'Paradiso',
  'Sandstone',
  'Vizage-Blue',
  'White-Carrara',
]);

// The laser swatch is solid black. Bake the studio's grain distribution at
// 512 pixels per 350 mm, drawing fresh noise across the entire slab.
function laserGrain() {
  const pixels = Buffer.alloc(4096 * 4096 * 3);
  let seed = 73;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < pixels.length; i += 3) {
    pixels[i] =
      pixels[i + 1] =
      pixels[i + 2] =
        5 + random() * 14 + 50 * random() ** 18;
  }
  return pixels;
}

function synthesize(data, mean, seed, oriented) {
  const size = 4096,
    step = oriented ? 256 : 128,
    blend = oriented ? 192 : 32,
    span = step + blend,
    source = 512;
  const pixels = new Float32Array(size * size * 3);
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const weight = Array.from({ length: span }, (_, i) =>
    Math.sin(
      (Math.PI / 2) * Math.min(1, (Math.min(i, span - 1 - i) + 0.5) / blend),
    ),
  );
  for (let y = 0; y < size; y += step)
    for (let x = 0; x < size; x += step) {
      const ox = Math.floor(random() * (source - span + 1)),
        oy = Math.floor(random() * (source - span + 1));
      // Only half turns preserve the slope of a vein.
      const rotate = !oriented && random() < 0.5,
        flipX = random() < 0.5,
        flipY = oriented ? flipX : random() < 0.5;
      for (let j = 0; j < span; j++)
        for (let i = 0; i < span; i++) {
          const u = flipX ? span - 1 - i : i,
            v = flipY ? span - 1 - j : j;
          const from =
            ((oy + (rotate ? u : v)) * source + ox + (rotate ? v : u)) * 3;
          const to = (((y + j) % size) * size + ((x + i) % size)) * 3;
          const w = weight[i] * weight[j];
          for (let k = 0; k < 3; k++)
            pixels[to + k] += (data[from + k] - mean[k]) * w;
        }
    }
  const result = Buffer.alloc(pixels.length);
  for (let i = 0; i < pixels.length; i++)
    result[i] = Math.max(0, Math.min(255, Math.round(pixels[i] + mean[i % 3])));
  return result;
}
const rows = [];
// Keep the order stable: the original four stones use seeds 73 to 76.
const names = JSON.parse(await readFile('lib/granite-slab-names.json', 'utf8'));
const selected = new Set(process.argv.slice(2));
for (const name of selected)
  if (!names.includes(name)) throw new Error('Unknown stone ' + name);
for (const [index, name] of names.entries()) {
  if (selected.size && !selected.has(name)) continue;
  const source = sharp(root + '/l/' + name + '.webp')
    .removeAlpha()
    .toColourspace('srgb');
  const mean = (await source.stats()).channels.map((c) => c.mean);
  const sample = await source.resize(512, 512).raw().toBuffer();
  const slab = sharp(
    name === 'Glory-Black-2'
      ? laserGrain()
      : synthesize(sample, mean, index + 73, directional.has(name)),
    { raw: { width: 4096, height: 4096, channels: 3 } },
  );
  for (const size of [4096, 2048]) {
    const file = output + '/' + name + '-' + size + '.webp';
    const info = await slab
      .clone()
      .resize(size)
      .webp({ quality: name.startsWith('Glory-') ? 94 : 82, effort: 4 })
      .toFile(file);
    console.log(file, info.size);
  }
  const tile = await source.clone().resize(128, 128).png().toBuffer();
  const old = await sharp({
    create: { width: 512, height: 320, channels: 3, background: 'white' },
  })
    .composite([{ input: tile, tile: true, gravity: 'northwest' }])
    .png()
    .toBuffer();
  const next = await sharp(output + '/' + name + '-4096.webp')
    .extract({ left: 0, top: 0, width: 2048, height: 1280 })
    .resize(512)
    .png()
    .toBuffer();
  const top = (rows.length / 3) * 364;
  const label = Buffer.from(
    '<svg width="1040" height="44"><text x="0" y="30" font-family="Arial" font-size="19">' +
      name +
      ' / 350 mm</text><text x="528" y="30" font-family="Arial" font-size="19">' +
      name +
      ' / 2800 mm</text></svg>',
  );
  rows.push(
    { input: label, top, left: 0 },
    { input: old, top: top + 44, left: 0 },
    { input: next, top: top + 44, left: 528 },
  );
}
await sharp({
  create: {
    width: 1040,
    height: (rows.length / 3) * 364,
    channels: 3,
    background: '#f6f4f0',
  },
})
  .composite(rows)
  .png()
  .toFile(
    selected.size ? 'tmp/granite-batch.png' : 'tmp/granite-comparison.png',
  );
