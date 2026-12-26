import type { ComponentType, MouseEvent, SVGProps } from 'react';
import Link from 'next/link';

interface DesignerCheckPriceMenuItemProps {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  href: string;
  onClick: (event: MouseEvent<HTMLAnchorElement>) => void | Promise<void>;
}

export default function DesignerCheckPriceMenuItem({
  icon: Icon,
  label,
  href,
  onClick,
}: DesignerCheckPriceMenuItemProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="day:border-[#856325] day:bg-[#856325] day:text-white day:hover:bg-[#74541d] flex min-h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#c49a45] bg-[#c49a45] px-4 py-2 text-sm font-semibold text-[#121110] transition-colors hover:bg-[#d5ad55] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--designer-focus)]"
    >
      <Icon className="size-5" aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}
