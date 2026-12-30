import UnitCurrencySelects from './navigation/UnitCurrencySelects';
export default function DesignerGalleryHeader({
  title,
  productName,
  description,
}: {
  title: string;
  productName: string;
  description: string;
}) {
  return (
    <header className="day:text-[#1a1714] day:border-[#dfd7ca] day:bg-[#f1ece2] border-b border-white/10 bg-[#161412] text-white">
      <div className="mx-auto max-w-7xl px-4 py-4 md:px-6 lg:px-8">
        <div className="flex items-start justify-between gap-2 pl-12 lg:pl-0">
          <div>
            <p className="day:text-[#78541c] text-xs font-semibold tracking-widest text-[#ecd39b] uppercase">
              {productName}
            </p>
            <h1 className="mt-1 font-serif text-2xl sm:text-3xl lg:text-[34px]">
              {title}
            </h1>
          </div>
          <UnitCurrencySelects className="max-sm:[&_label_span]:sr-only" />
        </div>
        <p className="day:text-neutral-700 mt-1 text-sm text-stone-300">
          {description}
        </p>
      </div>
    </header>
  );
}
export const galleryGrid = 'grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-3';
export function galleryCard(selected: boolean) {
  return (
    'day:bg-white group day:hover:border-[#ac8034] relative flex min-w-0 flex-col overflow-hidden rounded-xl border bg-[#1a1815] shadow-sm transition-colors hover:border-[#ac8034] ' +
    (selected
      ? 'border-[#ac8034] ring-1 ring-[#ac8034]'
      : 'day:border-[#dfd7ca] border-white/15')
  );
}
