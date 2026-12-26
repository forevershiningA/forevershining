import type { Construction } from './monument-construction';

export const monumentFinishes = [
  {
    id: '100',
    name: 'Laser-Etched Black Granite',
    prefix: 'laser-monument',
    description:
      'Fine portraits and detailed artwork on polished black granite.',
  },
  {
    id: '101',
    name: 'Traditional Engraved',
    prefix: 'traditional-monument',
    description: 'Engraved lettering and carved motifs on natural stone.',
  },
] as const;

export function monumentPreview(id: Construction['id'], prefix: string) {
  const template = id === 'twin-gable' ? 'two-people' : 'one-person';
  return `/images/template-previews/studio/${prefix}/${id}/${prefix}-${template}.webp`;
}

export const architecturalMonuments = [
  {
    id: 'pediment-single',
    name: 'Pediment & Twin Pillars',
    href: '/pediment-twin-pillars',
    category: 'architectural',
    tag: 'Single monument',
    description:
      'A single tablet framed by two pillars and a sculpted pediment.',
    image: monumentPreview('pediment-single', 'laser-monument'),
  },
  {
    id: 'twin-gable',
    name: 'Twin Chapel',
    href: '/twin-chapel',
    category: 'architectural',
    tag: 'Companion monument',
    description:
      'Two individually editable tablets and ledgers beneath a shared roof.',
    image: '/visuals/home-carousel/twin-gable.webp',
  },
] as const;

export type ArchitecturalMonument = (typeof architecturalMonuments)[number];
export function architecturalMonument(id?: string | null) {
  return architecturalMonuments.find((model) => model.id === id);
}
export function isMonumentFinishPage(pathname?: string | null) {
  return architecturalMonuments.some((model) => model.href === pathname);
}
