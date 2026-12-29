import { useHeadstoneStore } from '#/lib/headstone-store';
import {
  guidedQuickNavLabels,
  menuItems,
} from '#/components/designer/navigation/designer-navigation-config';

interface GuidedQuickNavItemsProps {
  slugs: string[];
  activeSlug: string | null;
  productId: string | null;
  variant: 'desktop' | 'mobile';
  onNavigate: (slug: string) => void;
  onBeforeNavigate?: (slug: string) => void;
}

export function GuidedQuickNavItems({
  slugs,
  activeSlug,
  productId,
  variant,
  onNavigate,
  onBeforeNavigate,
}: GuidedQuickNavItemsProps) {
  const hasConstruction = useHeadstoneStore((s) => !!s.construction);
  const isMobile = variant === 'mobile';

  return slugs.map((slug) => {
    const item = menuItems.find((menuItem) => menuItem.slug === slug);
    if (!item) return null;

    const Icon = item.icon;
    const iconColour = slug === 'select-shape' ? 'day:stroke-[#000000]' : '';
    const isAction = slug === 'check-price' || slug === 'save-design';
    const isCurrent = activeSlug === slug;
    const label =
      hasConstruction && slug === 'select-shape'
        ? 'Finish'
        : slug === 'select-material' && productId === '5'
          ? 'Background'
          : isMobile
            ? guidedQuickNavLabels[slug]
            : (guidedQuickNavLabels[slug] ?? item.name);
    const handleClick = () => {
      onBeforeNavigate?.(slug);
      onNavigate(slug);
    };

    if (isMobile) {
      return (
        <button
          key={slug}
          type="button"
          onClick={handleClick}
          aria-label={`Go to ${label}`}
          aria-current={isCurrent ? 'step' : undefined}
          className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 transition-all ${
            isCurrent
              ? 'day:bg-[#eadfc7] day:text-[#674914] bg-[#c49a45]/20 text-[#f2d58b] ring-1 ring-[#b99049]/50 ring-inset'
              : 'day:text-[#6a6156] day:hover:bg-white day:hover:text-[#1a1714] text-white/70 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Icon
            className={`h-4 w-4 shrink-0 ${iconColour}`}
            aria-hidden="true"
          />
          <span className="w-full truncate text-[9px] leading-none font-semibold">
            {label}
          </span>
        </button>
      );
    }

    return (
      <button
        key={slug}
        type="button"
        onClick={handleClick}
        data-quick-nav-slug={slug}
        aria-current={isCurrent ? 'step' : undefined}
        title={`Go to ${label}`}
        className={`flex min-w-0 items-center justify-center rounded-lg text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[var(--designer-focus)] ${isAction ? 'day:border-[#dfd7ca] day:bg-white h-8 gap-2 border border-white/15 bg-white/5' : 'h-12 flex-col gap-1'} ${
          isCurrent
            ? 'day:bg-[#906922] day:text-white bg-[#c49a45] text-[#121110] shadow-sm'
            : 'day:text-[#6a6156] day:hover:bg-white day:hover:text-[#1a1714] text-white/60 hover:bg-white/10 hover:text-white'
        }`}
      >
        <Icon
          className={isAction ? 'size-4' : 'size-[18px]'}
          aria-hidden="true"
        />
        <span className="leading-tight">{label}</span>
      </button>
    );
  });
}
