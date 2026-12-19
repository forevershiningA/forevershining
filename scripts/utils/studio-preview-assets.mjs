import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const backdrop = 'public/visuals/designer-studio-cyclorama-warm-stone.webp';

export async function writeStudioAssets({ id, role, png, output }) {
  const cutout = await sharp(png)
    .trim({ background: '#00000000', threshold: 9 })
    .png()
    .toBuffer();
  if (role === 'front') {
    const filename = id + '-front.webp';
    await sharp(cutout)
      .resize({ width: 1050, height: 1050, fit: 'inside' })
      .extend({
        top: 35,
        bottom: 35,
        left: 35,
        right: 35,
        background: '#f4f0e9',
      })
      .flatten({ background: '#f4f0e9' })
      .webp({ quality: 92 })
      .toFile(path.join(output, filename));
    return [{ role, filename }];
  }

  const images = [];
  for (const [suffix, width, height] of [
    ['.webp', 1200, 900],
    ['-small.webp', 480, 360],
    ['-social.jpg', 1200, 630],
  ]) {
    const stone = await sharp(cutout)
      .resize({
        width: Math.round(width * 0.81),
        height: Math.round(height * 0.76),
        fit: 'inside',
      })
      .png()
      .toBuffer({ resolveWithObject: true });
    const left = Math.round((width - stone.info.width) / 2);
    const top = Math.round(height * 0.865) - stone.info.height;
    const { data, info } = await sharp(stone.data)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const edge = [];
    for (
      let x = 0;
      x < info.width;
      x += Math.max(1, Math.floor(info.width / 60))
    ) {
      for (let y = info.height - 1; y >= Math.floor(info.height * 0.8); y--) {
        if (data[(y * info.width + x) * 4 + 3] <= 120) continue;
        edge.push([left + x, top + y]);
        break;
      }
    }
    const contact = edge.map(([x, y]) => [x, y - 2]);
    const outer = edge
      .reverse()
      .map(([x, y]) => [x + width * 0.013, y + height * 0.018]);
    const points = [...contact, ...outer]
      .map((pair) => pair.join(','))
      .join(' ');
    const shadow = await sharp(
      Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><polygon points="${points}" fill="#473524" fill-opacity="0.62"/></svg>`,
      ),
    )
      .blur(Math.max(2, height * 0.009))
      .png()
      .toBuffer();
    const background = await sharp(backdrop)
      .resize(width, height, { fit: 'fill' })
      .toBuffer();
    const composed = sharp(background).composite([
      { input: shadow },
      { input: stone.data, left, top },
    ]);
    const filename = id + suffix;
    const encoded = suffix.endsWith('.jpg')
      ? composed.jpeg({ quality: 89, mozjpeg: true })
      : composed.webp({ quality: 88 });
    await fs.writeFile(path.join(output, filename), await encoded.toBuffer());
    images.push({ role, filename, width, height });
  }
  return images;
}
