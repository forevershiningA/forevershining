// pnpm exec tsx scripts/render-studio-catalog.ts [product IDs...]
// Front elevation illustrations. Run offline using the application's own assets.
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, dirname, sep } from 'node:path';
import {
  getDesignTemplates,
  type DesignTemplate,
} from '../lib/designer-templates';
import { studioProducts, studioPath, isPet } from '../lib/studio-products';

async function main() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const root = resolve('public');
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === '/')
        return route.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><title>Studio</title>',
        });
      const path = resolve(root, '.' + decodeURIComponent(url.pathname));
      return path.startsWith(root + sep)
        ? route.fulfill({ path })
        : route.abort();
    });
    await page.goto('http://studio.local/');
    // tsx preserves names on nested functions. Install its helper in the isolated page.
    await page.addScriptTag({ content: 'window.__name = fn => fn;' });
    await page.evaluate(async () => {
      for (const [name, file] of Object.entries({
        Classic: 'Garamond',
        Script: 'LucidaUnicodeCalligraphy',
        Cut: 'stencil/Garamond_stencil',
        CutScript: 'stencil/LucidaUnicodeCalligraphy_stencil',
      })) {
        const font = await new FontFace(
          name,
          'url(/fonts/' + file + '.ttf)',
        ).load();
        document.fonts.add(font);
      }
    });
    for (const [id, product] of Object.entries(studioProducts)) {
      if (process.argv.length > 2 && !process.argv.slice(2).includes(id))
        continue;
      for (const shape of product.shapes) {
        if (process.env.STUDIO_SHAPE && process.env.STUDIO_SHAPE !== shape)
          continue;
        const plaque = ['5', '9', '30', '32', '34', '52', '135'].includes(id);
        const templates = getDesignTemplates(
          plaque,
          id !== '52',
          id,
          shape + '.svg',
        );
        if (
          templates.length !== 12 ||
          new Set(templates.map((t) => t.id)).size !== 12
        )
          throw Error('Check templates for ' + id);
        const paths = templates.map((t) =>
          resolve(
            root,
            'images/template-previews',
            studioPath(id, shape, t.id) + '.webp',
          ),
        );
        await mkdir(dirname(paths[0]), { recursive: true });
        const images = await page.evaluate(render, {
          id,
          shape,
          plaque,
          pet: isPet(id),
          templates,
        });

        await Promise.all(
          images.map((image, i) =>
            writeFile(paths[i], Buffer.from(image.split(',')[1], 'base64')),
          ),
        );
      }
      console.log(product.prefix, product.shapes.length * 12);
    }
  } finally {
    await browser.close();
  }
}
async function render({
  id,
  shape,
  plaque,
  pet,
  templates,
}: {
  id: string;
  shape: string;
  plaque: boolean;
  pet: boolean;
  templates: DesignTemplate[];
}) {
  const urn = id === '2350',
    monument = ['100', '101', '103'].includes(id),
    steel = id === '1' || id === '23',
    bronze = id === '5',
    light = steel || id === '52',
    blue = ['34', '101', '103'].includes(id),
    upright = !plaque && !urn;
  const oval = shape.startsWith('oval') || shape === 'circle';
  const texture =
    '/textures/forever/l/' +
    (blue ? 'Blue-Pearl' : light ? 'brushed-ss-swatch' : 'Glory-Black-2') +
    '.webp';
  const background = '/visuals/designer-studio-cyclorama-warm-stone.webp';
  const sea = '/images/template-previews/colour-plaque-blank.webp';
  const bowl = shape === 'cat_bowl' || shape === 'pet_bowl_outline';
  const overlay = bowl
    ? '/shapes/headstones/' +
      (shape === 'cat_bowl' ? 'cat' : 'pet') +
      '_bowl_a.svg'
    : '';
  const mask = bowl
    ? '/shapes/headstones/pet_bowl_outline.svg'
    : urn
      ? '/shapes/urns/' + shape + '.svg'
      : upright || shape.startsWith('pet_')
        ? '/shapes/headstones/' + shape + '.svg'
        : '';
  const portraits = [0, 1].map(
    (n) =>
      '/images/template-previews/studio/' +
      (pet ? 'pet-' : 'portrait-') +
      n +
      '.webp',
  );
  const assets: Record<string, HTMLImageElement> = {};
  await Promise.all(
    [
      ...new Set([
        background,
        texture,
        mask,
        overlay,
        ...portraits,
        ...(id === '32' ? [sea] : []),
        ...templates.flatMap((t) => t.artwork?.map((a) => a.path) ?? []),
      ]),
    ]
      .filter(Boolean)
      .map(async (src) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        assets[src] = img;
      }),
  );
  const canvas = document.createElement('canvas');
  const twin = shape === 'twin-gable';
  canvas.width = twin ? 800 : 640;
  canvas.height = twin ? 600 : 480;
  const ctx = canvas.getContext('2d')!;
  if (twin) ctx.scale(1.25, 1.25);
  const ratio = twin
    ? 174 / 172
    : monument
      ? id === '103'
        ? 2
        : 9 / 7
      : id === '8'
        ? 2 / 3
        : upright
          ? 1
          : urn
            ? shape === 'triangle'
              ? 1.15
              : shape === 'heart'
                ? 1
                : 0.74
            : shape === 'pet_bone'
              ? 2.2
              : bowl || shape === 'circle' || shape.startsWith('pet_')
                ? 1
                : shape === 'portrait' || shape === 'oval_vertical'
                  ? 2 / 3
                  : 1.5;
  const h = twin
      ? 412
      : Math.min(monument ? 265 : upright ? 350 : 366, 535 / ratio),
    w = h * ratio,
    m = Math.min(w, h);
  const x = 320 - w / 2,
    y = monument ? 32 : upright ? 38 : (460 - h) / 2;
  const grad = (stops: string[], width = w, height = h) => {
    const fill = ctx.createLinearGradient(0, 0, width, height);
    stops.forEach((s, i) => fill.addColorStop(i / (stops.length - 1), s));
    return fill;
  };
  ctx.drawImage(assets[background], 0, 0, 640, 480);
  ctx.save();
  ctx.translate(x, y);
  ctx.save();
  ctx.filter = 'blur(12px)';
  ctx.fillStyle = '#311f1470';
  ctx.beginPath();
  ctx.ellipse(
    w / 2,
    monument ? 402 : upright ? h + 54 : h + 8,
    Math.min(w * 0.62, 294),
    16,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.restore();
  if (upright && !twin) {
    const baseW = Math.min(570, w * (id === '8' ? 1.4 : 1.25)),
      left = (w - baseW) / 2;
    ctx.fillStyle = steel ? '#74797b' : blue ? '#2a303f' : '#161619';
    ctx.fillRect(left, h + 10, baseW, monument ? 28 : 44);
    ctx.fillStyle = steel ? '#ccd0d1' : blue ? '#505565' : '#38383a';
    ctx.beginPath();
    ctx.moveTo(left, h + 10);
    ctx.lineTo(left + 17, h - 10);
    ctx.lineTo(left + baseW - 17, h - 10);
    ctx.lineTo(left + baseW, h + 10);
    ctx.fill();
    if (monument) {
      const foot = Math.min(590, baseW + 114);
      ctx.fillStyle = blue ? '#222637' : '#111114';
      ctx.fillRect((w - foot) / 2, 371, foot, 34);
      ctx.fillStyle = grad(
        blue
          ? ['#232838', '#768299', '#404555']
          : ['#0b0b0e', '#484a51', '#17171a'],
        0,
        408,
      );
      ctx.beginPath();
      ctx.moveTo(left + 8, h + 26);
      ctx.lineTo(left + baseW - 8, h + 26);
      ctx.lineTo((w + foot) / 2, 372);
      ctx.lineTo((w - foot) / 2, 372);
      ctx.fill();
      ctx.strokeStyle = '#ffffff45';
      ctx.stroke();
      if (id === '103') {
        ctx.beginPath();
        ctx.moveTo(w / 2, h + 26);
        ctx.lineTo(w / 2, 372);
        ctx.strokeStyle = '#16171d';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  }
  const face = document.createElement('canvas');
  face.width = Math.round(w);
  face.height = Math.round(h);
  const c = face.getContext('2d')!;
  if (id === '103') {
    c.fillRect(w * 0.018, h * 0.14, w * 0.36, h * 0.72);
    c.fillRect(w * 0.622, h * 0.14, w * 0.36, h * 0.72);
    c.fillRect(w * 0.39, h * 0.01, w * 0.22, h * 0.85);
  } else if (shape === 'pet_bone') {
    // The wide outline sits in the middle half of a square source image.
    const bone = assets[mask];
    c.drawImage(
      bone,
      0,
      bone.height / 4,
      bone.width,
      bone.height / 2,
      0,
      0,
      w,
      h,
    );
  } else if (mask) c.drawImage(assets[mask], 0, 0, w, h);
  else if (oval) {
    c.beginPath();
    c.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    c.fill();
  } else c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = urn
    ? '#dce0de'
    : bronze
      ? '#38261d'
      : light
        ? '#bac1c4'
        : '#161619';
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-atop';
  if (id === '32') {
    const img = assets[sea];
    c.drawImage(
      img,
      img.width * 0.119,
      img.height * 0.16,
      img.width * 0.76,
      img.height * 0.67,
      0,
      0,
      w,
      h,
    );
    c.fillStyle = '#fff7e6a8';
    c.fillRect(0, 0, w, h);
  } else if (!urn && !bronze) {
    c.globalAlpha = blue ? 0.64 : light ? 0.24 : 0.48;
    c.drawImage(assets[texture], 0, 0, w, h);
    c.globalAlpha = 1;
  }
  c.fillStyle = grad(
    urn
      ? ['#f5f2e6', '#eeeeea', '#bcced4']
      : bronze
        ? ['#765544', '#34241f', '#211615', '#5d4031']
        : id === '1'
          ? ['#c4e6f4a8', '#edf3f6ad', '#91afbd75', '#dbe7efa6']
          : light
            ? ['#57616a66', '#ffffff80', '#52626c66', '#f5fbff66']
            : ['#ffffff2b', '#00000018', '#00000060', '#ffffff12'],
  );
  c.fillRect(0, 0, w, h);
  if (bronze) {
    for (const inset of [6, 12]) {
      c.strokeStyle = inset === 6 ? '#dcba7b' : '#9f7a43';
      c.lineWidth = inset === 6 ? 3 : 1;
      if (oval) {
        c.beginPath();
        c.ellipse(
          w / 2,
          h / 2,
          w / 2 - inset,
          h / 2 - inset,
          0,
          0,
          Math.PI * 2,
        );
        c.stroke();
      } else c.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
    }
  }
  if (id === '103') {
    c.fillStyle = '#17171c';
    c.fillRect(w * 0.39, 0, w * 0.22, h);
    ctx.fillStyle = '#282833';
    ctx.fillRect(-6, h * 0.86, w + 12, h * 0.16);
  }
  ctx.save();
  ctx.shadowOffsetY = 6;
  ctx.shadowOffsetX = 2;
  ctx.shadowColor = light || urn ? '#606567' : '#171313';
  ctx.drawImage(face, 0, 0);
  ctx.restore();
  if (urn || steel) {
    ctx.save();
    ctx.filter = 'brightness(.64)';
    ctx.drawImage(face, -4, -4, w + 8, h + 8);
    ctx.restore();
    ctx.drawImage(face, 0, 0);
  }
  if (overlay) {
    ctx.save();
    if (shape === 'pet_bowl_outline') {
      // The dog SVG uses transparent bone cutouts in a solid disc.
      ctx.fillStyle = '#eee';
      ctx.globalAlpha = 0.18;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.85;
    }
    ctx.globalAlpha = 0.55;
    ctx.drawImage(assets[overlay], 0, 0, w, h);
    ctx.restore();
  }
  if (twin) {
    ctx.scale(w / 174, h / 172);
    ctx.translate(55, 77);
    ctx.scale(44 / w, 58 / h);
    ctx.translate(-w / 2, -h / 2);
  }
  const base = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return templates.map((t) => {
    ctx.putImageData(base, 0, 0);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.shadowColor = light || urn ? '#ffffffcc' : '#00000099';
    ctx.shadowOffsetY = 1;
    ctx.shadowBlur = 1;
    for (const a of t.artwork ?? []) {
      const src = assets[a.path],
        mh = m * a.size,
        mw = Math.min((mh * src.width) / src.height, w * 0.47);
      const ink = document.createElement('canvas');
      ink.height = Math.ceil(mh * 2);
      ink.width = Math.ceil(mw * 2);
      const brush = ink.getContext('2d')!;
      brush.drawImage(src, 0, 0, ink.width, ink.height);
      const data = brush.getImageData(0, 0, ink.width, ink.height);
      for (let i = 0; i < data.data.length; i += 4)
        data.data[i + 3] *= 1 - data.data[i] / 255;
      brush.putImageData(data, 0, 0);
      brush.globalCompositeOperation = 'source-in';
      brush.fillStyle = a.color;
      brush.fillRect(0, 0, ink.width, ink.height);
      ctx.save();
      ctx.translate(a.point[0] * w, -a.point[1] * h);
      ctx.scale(a.flipX ? -1 : 1, 1);
      ctx.drawImage(ink, -mw / 2, -mh / 2, mw, mh);
      ctx.restore();
    }
    t.photos.forEach(([px, py], i) => {
      const r =
        m *
        (t.photos.length > 1 ? 0.066 : 0.079) *
        (shape === 'triangle'
          ? 0.55
          : bowl || shape === 'pet_paw' || shape === 'pet_bone'
            ? 0.57
            : shape.includes('heart')
              ? 0.72
              : oval
                ? 0.85
                : 1);
      ctx.save();
      ctx.translate(w * (twin && i === 1 ? 64 / 44 : px), -h * py);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.84, r, 0, 0, Math.PI * 2);
      ctx.strokeStyle = t.lettering?.color ?? '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.clip();
      ctx.drawImage(
        assets[portraits[(i + (shape === 'cat_bowl' ? 1 : 0)) % 2]],
        -r,
        -r,
        r * 2,
        r * 2,
      );
      ctx.restore();
    });
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [field, px, py, size] of t.lines) {
      const script = t.lettering?.fieldFonts?.[field]?.includes('Calligraphy');
      ctx.font =
        size * m +
        'px ' +
        (steel
          ? script
            ? 'CutScript'
            : 'Cut'
          : script
            ? 'Script'
            : 'Classic');
      ctx.fillStyle = t.lettering?.color ?? '#eee';
      ctx.fillText(
        t.sampleText?.[field] ?? '',
        twin && (field === 'secondName' || field === 'secondDates')
          ? (w * 64) / 44
          : px * w,
        -py * h,
        w * (Math.abs(px) > 0.15 ? 0.43 : 0.88),
      );
    }
    ctx.restore();
    return canvas.toDataURL('image/webp', 0.88);
  });
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
