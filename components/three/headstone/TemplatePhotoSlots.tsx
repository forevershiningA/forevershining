import { Html } from '@react-three/drei';
import { PhotoIcon } from '@heroicons/react/24/outline';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { getAvailableTemplatePhotoSlots } from '#/lib/designer-templates';
import type { HeadstoneAPI } from './SvgHeadstone';

export default function TemplatePhotoSlots({
  headstone,
  onSelect,
}: {
  headstone: HeadstoneAPI;
  onSelect: (index: number) => void;
}) {
  const inscriptions = useHeadstoneStore((state) => state.inscriptions);
  const images = useHeadstoneStore((state) => state.selectedImages);
  const width = useHeadstoneStore((state) => state.widthMm);
  const height = useHeadstoneStore((state) => state.heightMm);
  const catalog = useHeadstoneStore((state) => state.catalog);
  const side = useHeadstoneStore((s) => s.construction?.activeSide);
  const shapeUrl = useHeadstoneStore((state) => state.shapeUrl);
  const slots = getAvailableTemplatePhotoSlots(
    inscriptions,
    catalog,
    images,
    shapeUrl,
    side,
  );
  if (!slots.length) return null;

  const box = headstone.mesh.current?.geometry.boundingBox;
  if (!box) return null;
  const centerX = (box.min.x + box.max.x) / 2;
  const centerY = (box.min.y + box.max.y) / 2;
  const mmToLocal = headstone.unitsPerMeter / 1000;

  return slots.map(({ point: [x, y], index }) => (
    <Html
      key={index}
      center
      occlude={[headstone.mesh]}
      zIndexRange={[8, 0]}
      position={[
        centerX + x * width * mmToLocal,
        centerY + y * height * mmToLocal,
        headstone.frontZ +
          0.01 * (headstone.depthUnitsPerMeter ?? headstone.unitsPerMeter),
      ]}
    >
      <button
        type="button"
        className="flex min-h-9 items-center gap-1.5 rounded-full border border-dashed border-[#cfac6c] bg-[#1d1a17] px-2.5 text-xs whitespace-nowrap text-[#f5f1e8] hover:bg-[#3a332c]"
        aria-label={`Add Photo ${index + 1}`}
        onPointerDown={(event) => event.stopPropagation()}
        onPointerUp={(event) => event.stopPropagation()}
        onClick={(event) => {
          // Keep the canvas from selecting lettering behind the HTML button.
          event.stopPropagation();
          onSelect(index);
        }}
      >
        <PhotoIcon className="size-4" aria-hidden="true" />
        Add Photo
      </button>
    </Html>
  ));
}
