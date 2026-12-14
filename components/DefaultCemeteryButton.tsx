'use client';

import {
  setDefaultCemetery,
  useDefaultCemetery,
} from '#/lib/use-default-cemetery';

const actionClass =
  'day:border-[#b8ad9e] day:text-[#1d1a17] day:hover:bg-[#eee9df] inline-flex min-h-11 items-center rounded-md border border-white/35 px-3 py-1.5 text-sm font-medium text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#cfac6c]';

export default function DefaultCemeteryButton({
  cemeteryId,
}: {
  cemeteryId: string;
}) {
  const isDefault = useDefaultCemetery() === cemeteryId;

  return (
    <button
      type="button"
      aria-pressed={isDefault}
      title={
        isDefault
          ? 'Remove this cemetery from this browser'
          : 'Save this cemetery in this browser for quick access in the designer'
      }
      onClick={() => setDefaultCemetery(isDefault ? '' : cemeteryId)}
      className={actionClass}
    >
      {isDefault ? 'Saved ✓' : '♡ Save cemetery'}
    </button>
  );
}
