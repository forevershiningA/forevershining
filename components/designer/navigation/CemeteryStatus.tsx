'use client';
import Link from 'next/link';
import { useHeadstoneStore as useStore } from '#/lib/headstone-store';
import { checkSelection } from '#/lib/cemetery-check';
import { getDesignerProductStepHref } from '#/lib/designer-product-routes';

export function useCemeteryCheck() {
  return checkSelection(
    useStore((s) => s.cemeterySelection),
    useStore((s) => s.catalog?.product?.id),
    useStore((s) => s.headstoneStyle === 'upright'),
    useStore((s) => s.widthMm),
    useStore((s) => s.heightMm),
    useStore((s) => s.uprightThickness),
  );
}

export default function CemeteryStatus() {
  const { cemetery, status, mismatch } = useCemeteryCheck();
  const id = useStore((s) => s.productId);
  if (!cemetery) return null;
  return (
    <div className="day:text-neutral-900 flex shrink-0 items-center gap-2 border-b border-neutral-500/30 px-4 py-1 text-xs text-white">
      <Link
        className="min-w-0 flex-1 truncate underline underline-offset-2"
        href={getDesignerProductStepHref('select-size', id)}
      >
        {cemetery.name}
      </Link>
      <span
        role="status"
        className={mismatch ? 'day:text-amber-900 text-amber-300' : ''}
      >
        {status}
      </span>
      <button
        type="button"
        className="p-2"
        aria-label="Design without a cemetery"
        title="Design without a cemetery"
        onClick={() => useStore.setState({ cemeterySelection: null })}
      >
        ×
      </button>
    </div>
  );
}
