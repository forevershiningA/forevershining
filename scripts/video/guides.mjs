import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dir = path.join(root, 'public/videos/social');
const target = path.join(root, 'app/_internal/video-guides.json');

// Entries are ordered for the homepage (first 8 with featured=true). Unlisted renders stay in draft.
const published = [
  [
    'headstones-designer-granite-poll',
    'compare-granite',
    'Compare granite finishes',
    'Granite & Materials',
    'See African Red, Blue Pearl and Emerald Pearl on the same headstone.',
    'Choose your granite',
    true,
  ],
  [
    'headstones-designer-inscription-3d',
    'position-inscription',
    'Position an inscription',
    'Inscriptions',
    'Place a name, dates and a short tribute on black granite.',
    'Create an inscription',
    true,
  ],
  [
    'forever-shining-bronze-plaque-3d',
    'cast-bronze-plaque',
    'Design a cast bronze plaque',
    'Bronze Plaques',
    'Write and arrange raised lettering on a custom cast bronze memorial plaque.',
    'Design a bronze plaque',
    true,
  ],
  [
    'peter-higgs-memorial',
    'portrait-tribute',
    'Frame a portrait',
    'Design Inspiration',
    'Follow a concept tribute to Peter Higgs, from portrait cropping to the inscription.',
    'Add a portrait',
    true,
  ],
  [
    'forever-shining-religious-motif-3d',
    'gold-cross',
    'Add a gold cross',
    'Motifs & Decorations',
    'Place a bold gold-gilded cross emblem and adjust its size on polished granite.',
    'Explore faith motifs',
    true,
  ],
  [
    'forever-shining-granite-poll-3',
    'rare-granite-finishes',
    'Compare rare granite finishes',
    'Granite & Materials',
    'See Balmoral Green, Glory Gold Spots and Sapphire Brown in live 3D lighting.',
    'Choose your granite',
    true,
  ],
  [
    'forever-shining-nature-motif-3d',
    'botanical-motif',
    'Add a nature motif',
    'Motifs & Decorations',
    'Personalise a granite headstone with delicate engraved botanical artwork.',
    'Explore nature motifs',
    true,
  ],
  [
    'headstones-designer-hearts-motif-3d',
    'gold-heart',
    'Add a gold heart',
    'Motifs & Decorations',
    'Choose a heart emblem and preview gold gilding on granite.',
    'Explore heart motifs',
    true,
  ],
  [
    'forever-shining-granite-poll-2',
    'black-paradiso-red',
    'Compare black, violet and red granite',
    'Granite & Materials',
    'Compare African Black, Paradiso and Imperial Red on a traditional headstone.',
    'Choose your granite',
    false,
  ],
  [
    'forever-shining-butterflies-motif-3d',
    'gold-butterfly',
    'Add a gold butterfly',
    'Motifs & Decorations',
    'Choose a butterfly emblem and preview its gold finish on granite.',
    'Explore butterfly motifs',
    false,
  ],
  [
    'headstones-designer-motif-3d',
    'place-motif',
    'Place a decorative motif',
    'Motifs & Decorations',
    'Browse symbols and check their placement from different angles.',
    'Choose a motif',
    false,
  ],
];

export async function syncGuides(check = false) {
  const scenarios = new Map();
  for (const name of readdirSync(
    new URL('./scenarios/', import.meta.url),
  ).filter((n) => n.endsWith('.mjs'))) {
    const mod = await import(new URL('./scenarios/' + name, import.meta.url));
    for (const s of Object.values(mod))
      if (s?.outputBaseName) scenarios.set(s.id, s);
  }
  const files = new Set(
    readdirSync(dir).filter((n) => n.endsWith('-vertical.mp4')),
  );
  const guides = published.map(
    ([id, slug, title, category, description, action, featured = true]) => {
      const s = scenarios.get(id);
      if (!s) throw Error('Missing scenario ' + id);
      const base = s.outputBaseName + '-vertical';
      const poster = base + '-poster.webp';
      if (!files.delete(base + '.mp4') || !existsSync(path.join(dir, poster)))
        throw Error('Missing video or poster for ' + id);
      const result = spawnSync(
        ffmpeg,
        ['-hide_banner', '-i', path.join(dir, base + '.mp4')],
        { encoding: 'utf8' },
      );
      if (result.error) throw result.error;
      const match = result.stderr.match(/Duration: (\d+):(\d+):([\d.]+)/);
      if (!match) throw Error('Cannot read duration for ' + id);
      const duration = Math.round(
        Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]),
      );
      const transcript = s.steps
        .filter((step) => step.action === 'caption')
        .map((step) => [step.title, step.body].filter(Boolean).join(' — '));
      return {
        slug,
        title,
        category,
        description,
        action,
        featured,
        href: s.route.split('?')[0],
        src: '/videos/social/' + base + '.mp4',
        poster: '/videos/social/' + poster,
        duration,
        transcript,
      };
    },
  );
  if (new Set(guides.map((g) => g.slug)).size !== guides.length)
    throw Error('Duplicate guide slug');
  for (const file of files) console.log('Draft:', file);
  const json = JSON.stringify(guides, null, 2) + '\n';
  if (
    !existsSync(target) ||
    readFileSync(target, 'utf8').replaceAll('\r', '') !== json
  ) {
    if (check)
      throw Error('Run pnpm video:guides to refresh the video catalog');
    writeFileSync(target, json);
  }
  console.log(guides.length, 'video guides');
}
if (path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await syncGuides(process.argv.includes('--check'));
