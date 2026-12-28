import sharp from 'sharp';
import { readdir } from 'node:fs/promises';

const root = 'public/textures/forever/slabs';
const selected = new Set(process.argv.slice(2));
for (const file of await readdir(root)) {
  if (selected.size && !selected.has(file.replace(/-4096.webp$/, ''))) continue;
  if (!file.endsWith('-4096.webp')) continue;
  const size = 1024;
  const pixels = await sharp(root + '/' + file)
    .resize(size)
    .greyscale()
    .raw()
    .toBuffer();
  const mean = pixels.reduce((sum, n) => sum + n, 0) / pixels.length;
  const deviation = Math.sqrt(
    pixels.reduce((sum, n) => sum + (n - mean) ** 2, 0) / pixels.length,
  );
  // One linear, single-channel approximation for both relief and roughness.
  // Keep polished roughness within ~0.25–0.32 before WebP compression.
  for (let i = 0; i < pixels.length; i++)
    pixels[i] = Math.round(
      227 +
        Math.max(
          -27,
          Math.min(27, ((pixels[i] - mean) * 13) / Math.max(1, deviation)),
        ),
    );
  const info = await sharp(pixels, {
    raw: { width: size, height: size, channels: 1 },
  })
    .webp({ quality: 90 })
    .toFile(root + '/' + file.replace('-4096', '-detail'));
  console.log(file, info.size);
}
