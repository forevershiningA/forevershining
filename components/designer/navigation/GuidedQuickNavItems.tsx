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
  const isMobile = variant === 'mobile';

  return slugs.map((slug) => {
    const item = menuItems.find((menuItem) => menuItem.slug === slug);
    if (!item) return null;

    const Icon = item.icon;
    const iconColour = slug === 'select-shape' ? 'day:stroke-[#000000]' : '';
    const isCurrent = activeSlug === slug;
    const label =
      slug === 'select-material' && productId === '5'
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
              ? 'day:bg-[#9a742f] day:text-white bg-[#c49a45] text-[#121110] shadow-sm'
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
        className={`group flex h-12 snap-start flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 text-[10px] font-semibold transition-all ${
          isCurrent
            ? 'day:bg-[#9a742f] day:text-white bg-[#c49a45] text-[#121110] shadow-sm'
            : 'day:text-[#6a6156] day:hover:bg-white day:hover:text-[#1a1714] text-white/60 hover:bg-white/10 hover:text-white'
        }`}
      >
        <Icon className={`h-5 w-5 ${iconColour}`} aria-hidden="true" />
        <span className="truncate">{label}</span>
      </button>
    );
  });
}
