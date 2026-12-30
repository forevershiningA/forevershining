import Image from 'next/image';
import { studioShape, studioPath, studioProducts } from '#/lib/studio-products';
const TEMPLATE_PREVIEW_BASE = '/images/template-previews';
const getPreviewSrc = (name: string) => `${TEMPLATE_PREVIEW_BASE}/${name}.webp`;

export default function TemplateArtwork({
  templateId,
  productId,
  shapeName,
  shapeUrl,
}: {
  templateId: string;
  productId: string;
  shapeName?: string;
  shapeUrl?: string | null;
}) {
  const prefix =
    productId === '22'
      ? 'studio/mini/'
      : productId === '124'
        ? 'studio/traditional/'
        : 'studio/';
  const path = studioProducts[productId]
    ? studioPath(productId, studioShape(productId, shapeUrl), templateId)
    : prefix +
      (shapeName ?? 'Serpentine').toLowerCase().replaceAll(' ', '-') +
      '/' +
      templateId;
  return (
    <div className="relative aspect-[4/3] overflow-hidden bg-[#d7c6ae]">
      <Image
        alt=""
        fill
        unoptimized
        className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
        src={getPreviewSrc(path)}
      />
    </div>
  );
}
