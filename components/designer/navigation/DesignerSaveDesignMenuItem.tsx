import type { ComponentType, MouseEvent, SVGProps } from 'react';

interface DesignerSaveDesignMenuItemProps {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void | Promise<void>;
}

export default function DesignerSaveDesignMenuItem({
  icon: Icon,
  label,
  onClick,
}: DesignerSaveDesignMenuItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid="save-design-nav-btn"
      className="day:border-[#c5ac7c] day:bg-white day:text-[#78541c] day:hover:bg-[#f9f4eb] flex min-h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#c49a45]/60 px-4 py-2 text-sm font-semibold text-[#f0d89f] transition-colors hover:bg-[#c49a45]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--designer-focus)]"
    >
      <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
