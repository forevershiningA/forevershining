import type { ReactNode } from 'react';
import { DocumentDuplicateIcon, TrashIcon } from '@heroicons/react/24/outline';

export function ItemActions({
  onDuplicate,
  onDelete,
  disabled = false,
}: {
  onDuplicate: () => void;
  onDelete: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 px-1 [&>button]:flex [&>button]:items-center [&>button]:justify-center [&>button]:gap-2">
      <button
        type="button"
        disabled={disabled}
        onClick={onDuplicate}
        className="day:border-[#c5ac7c] day:bg-white day:text-[#78541c] day:enabled:hover:bg-[#f9f4eb] rounded-lg border border-[#c49a45]/60 px-3 py-2 text-sm font-semibold text-[#f0d89f] enabled:hover:bg-[#c49a45]/15 disabled:opacity-40"
      >
        <DocumentDuplicateIcon aria-hidden="true" className="size-4" />{' '}
        Duplicate
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onDelete}
        className="day:border-red-200 day:bg-white day:text-red-700 day:enabled:hover:bg-red-50 rounded-lg border border-red-400/40 px-3 py-2 text-sm font-semibold text-red-300 enabled:hover:bg-red-500/15 disabled:opacity-40"
      >
        <TrashIcon aria-hidden="true" className="size-4" /> Delete
      </button>
    </div>
  );
}

export function ItemList({
  label,
  count,
  children,
  open,
  onOpenChange,
}: {
  label: string;
  count: number;
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <details
      open={open}
      onToggle={(event) => onOpenChange?.(event.currentTarget.open)}
      className="day:border-[#dfd7ca] mx-1 border-t border-white/10"
    >
      <summary className="day:text-[#674914] cursor-pointer py-3 text-sm font-medium text-[#f2d58b]">
        View all {label} ({count})
      </summary>
      {children}
    </details>
  );
}
