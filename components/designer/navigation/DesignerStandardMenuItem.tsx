import type { ComponentType, MouseEvent, SVGProps } from 'react';
import Link from 'next/link';
import { CheckIcon } from '@heroicons/react/24/solid';
import { useId } from 'react';
import DesignerMenuItemIndicators from '#/components/designer/navigation/DesignerMenuItemIndicators';

interface DesignerStandardMenuItemProps {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  slug: string;
  href?: string;
  label: string;
  selection?: string;
  isActive: boolean;
  isDisabled: boolean;
  count: number | null | undefined;
  isExpanded: boolean;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void | Promise<void>;
}

export default function DesignerStandardMenuItem({
  icon: Icon,
  slug,
  href = `/${slug}`,
  label,
  selection,
  isActive,
  isDisabled,
  count,
  isExpanded,
  onClick,
}: DesignerStandardMenuItemProps) {
  const selectionId = useId();
  if (isDisabled) {
    return (
      <div
        className="flex cursor-not-allowed items-center gap-2 rounded-lg border border-white/5 px-3 py-2.5 text-sm font-light opacity-40"
        title="Please select a product first"
      >
        <Icon
          className="h-5 w-5 flex-shrink-0 text-gray-500"
          aria-hidden="true"
        />
        <span className="text-gray-500">{label}</span>
      </div>
    );
  }

  return (
    <Link
      aria-label={selection ? label : undefined}
      aria-describedby={selection ? selectionId : undefined}
      href={href}
      onClick={onClick}
      className={`flex cursor-pointer items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-sm font-normal transition-all duration-200 ${
        isActive
          ? 'day:border-[#9a742f]/40 day:bg-[#9a742f]/10 day:text-[#78541c] border border-[#c49a45]/40 bg-[#c49a45]/15 text-[#f0d89f] shadow-sm'
          : 'day:border-transparent day:text-[#5a5248] day:hover:border-[#dfd7ca] day:hover:bg-[#f0ebe1] day:hover:text-[#1a1714] border border-transparent text-white/70 hover:border-white/15 hover:bg-white/[0.06] hover:text-white'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
        <DesignerStepLabel
          label={label}
          selection={selection}
          selectionId={selectionId}
          isActive={isActive}
        />
      </div>
      <DesignerMenuItemIndicators
        slug={slug}
        count={count}
        isExpanded={isExpanded}
      />
    </Link>
  );
}

export function DesignerStepLabel({
  label,
  selection,
  selectionId,
  isActive,
}: Pick<DesignerStandardMenuItemProps, 'label' | 'selection' | 'isActive'> & {
  selectionId: string;
}) {
  return (
    <>
      <span className="min-w-0 flex-1 text-left">
        <span>{label}</span>
        {selection && (
          <span
            id={selectionId}
            title={selection}
            className="day:text-[#6a6156] mt-0.5 block truncate text-xs leading-4 text-white/65"
          >
            {selection}
          </span>
        )}
      </span>
      {selection && !isActive && (
        <CheckIcon
          aria-hidden="true"
          className="day:text-[#906923] size-4 shrink-0 text-[#d6b36c]"
        />
      )}
    </>
  );
}
