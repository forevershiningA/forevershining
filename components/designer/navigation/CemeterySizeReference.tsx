'use client';

import { useEffect, useState } from 'react';
import CemeteryDialog from './CemeteryDialog';
import { cemeteryGuideHref, type CemeteryDimensions } from '#/lib/cemetery-requirements';
import { cemeteries, compatible, type Selection } from '#/lib/cemetery-check';
import { getDesignerProductBySlug } from '#/lib/designer-product-routes';
import { useHeadstoneStore as store } from '#/lib/headstone-store';
import { useCemeteryCheck } from './CemeteryStatus';

const action =
  'rounded-md bg-[#ecd39b] px-2.5 py-1.5 font-medium text-neutral-950 day:bg-[#845f20] day:text-white';
const link = 'day:text-[#74551d] text-[#ecd39b] underline underline-offset-2';
function geometry() {
  const {
    widthMm,
    heightMm,
    uprightThickness,
    baseWidthMm,
    kerbWidthMm,
    ledgerWidthMm,
    productId,
    headstoneStyle,
  } = store.getState();
  return {
    widthMm,
    heightMm,
    uprightThickness,
    baseWidthMm,
    kerbWidthMm,
    ledgerWidthMm,
    productId,
    headstoneStyle,
  };
}
function select(cemeterySelection: Selection | null) {
  store.setState({ cemeterySelection });
}

export default function CemeterySizeReference({
  canApply,
  apply,
}: {
  canApply: (d: CemeteryDimensions) => boolean;
  apply: (d: CemeteryDimensions) => void;
}) {
  const { cemetery, size, fit, status, maximum, mismatch } = useCemeteryCheck();
  const selection = store((s) => s.cemeterySelection);
  const product = store((s) => s.catalog?.product?.id);
  const upright = store((s) => s.headstoneStyle === 'upright');
  const target = store((s) => s.editingObject);
  const loading = store((s) => s.loading || s.baseSwapping);
  const width = store((s) => s.widthMm);
  const height = store((s) => s.heightMm);
  const depth = store((s) => s.uprightThickness);
  const [dialog, setDialog] = useState<'list' | 'sizes' | null>(null);
  const [undo, setUndo] = useState<{
    before: ReturnType<typeof geometry>;
    after: string;
    selection: typeof selection;
    active: Selection;
  }>();
  function resize(d: CemeteryDimensions, active: Selection) {
    const before = geometry();
    select(active);
    apply(d);
    setUndo({ before, after: JSON.stringify(geometry()), selection, active });
  }
  useEffect(() => {
    const url = new URL(window.location.href);
    const id = url.searchParams.get('cemetery');
    const preset = url.searchParams.get('cemeterySize');
    if (!id || loading || !product) return;
    // A client-side navigation may still expose the previous product catalog.
    const expected = getDesignerProductBySlug(url.pathname.split('/')[1]);
    if (expected && expected.id !== product) return;
    const entry = cemeteries.find((c) => c.id === id);
    const rule = preset ? entry?.sizes.find((s) => s.presetId === preset) : undefined;
    url.searchParams.delete('cemetery');
    url.searchParams.delete('cemeterySize');
    window.history.replaceState(window.history.state, '', url);
    if (preset && rule?.dimensions && canApply(rule.dimensions))
      resize(rule.dimensions, { id, preset });
    else if (entry) select({ id, preset: rule?.presetId });
  });
  const review = new URLSearchParams({
    product: product ?? '',
    width: String(width),
    height: String(height),
  });
  if (product === '124' && upright) review.set('depth', String(depth));
  if (cemetery) review.set('cemetery', cemetery.id);
  if (size?.presetId) review.set('preset', size.presetId);
  const canUndo =
    undo &&
    selection === undo.active &&
    undo.after === JSON.stringify(geometry()) &&
    !loading;

  const variants =
    cemetery?.sizes.filter((entry) => entry.presetId && entry.dimensions) ?? [];
  const dimensions = size?.dimensions;
  const nextSize = mismatch ? fit : dimensions;
  const unchanged =
    dimensions &&
    width === dimensions.widthMm &&
    height === dimensions.heightMm &&
    (dimensions.thicknessMm === undefined || depth === dimensions.thicknessMm);
  const canResize = selection && nextSize && !unchanged && canApply(nextSize);

  const available = variants.filter(
    (v) => v.dimensions && compatible(v.dimensions.product, product, upright),
  );
  const variantCaption =
    size && dimensions
      ? [
          size.shortLabel ?? size.label,
          [dimensions.widthMm, dimensions.heightMm, dimensions.thicknessMm]
            .filter(Boolean)
            .join(' × ') + ' mm',
        ].join(' · ')
      : 'Select size limits';

  return (
    <section
      aria-label="Cemetery requirements"
      className="day:text-neutral-900 shrink-0 space-y-1.5 border-t border-neutral-500/25 pt-2 font-sans text-xs text-white antialiased"
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-haspopup="dialog"
          className="flex min-h-9 min-w-0 flex-1 items-center justify-between gap-2 text-left"
          onClick={() => setDialog('list')}
        >
          <span className="font-medium">
            {cemetery?.name ?? 'Cemetery (optional)'}
          </span>
          <span className={link}>{cemetery ? 'Change' : 'Choose'}</span>
        </button>
        {canUndo && (
          <button type="button" className={link + ' py-2'} onClick={undoResize}>
            Undo
          </button>
        )}
        {cemetery && (
          <button
            type="button"
            className="size-8 shrink-0 rounded-md text-base hover:bg-neutral-500/10"
            aria-label="Design without a cemetery"
            title="Remove cemetery"
            onClick={() => select(null)}
          >
            ×
          </button>
        )}
      </div>
      {cemetery && (
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          <button
            type="button"
            aria-haspopup="dialog"
            className={link + ' py-1.5'}
            onClick={() => setDialog('sizes')}
          >
            {size || available.length ? variantCaption : 'Cemetery details'}
          </button>
          <span
            role="status"
            className={
              mismatch
                ? 'day:text-amber-900 text-amber-300'
                : 'day:text-[#655c50] text-white/75'
            }
          >
            {loading
              ? 'Loading sizes…'
              : !variants.length
                ? 'Reference only'
                : !available.length
                  ? 'Different memorial type'
                  : size
                    ? status
                    : ''}
          </span>
        </div>
      )}
      {cemetery && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="day:text-[#655c50] text-white/75">{cemetery.location}</span>
          <a className={link} href={cemeteryGuideHref(cemetery.id, size?.presetId)} target="_blank" rel="noopener noreferrer">
            View requirements ↗
          </a>
        </div>
      )}
      {canResize && (
        <div className="flex justify-end">
          <button
            type="button"
            className={action}
            onClick={() => resize(nextSize, selection)}
          >
            {mismatch && maximum ? 'Fit to limits' : 'Use size'} ·{' '}
            {[nextSize.widthMm, nextSize.heightMm, nextSize.thicknessMm]
              .filter(Boolean)
              .join(' × ')}{' '}
            mm
          </button>
        </div>
      )}
      {dimensions && mismatch && !canResize && !loading && (
        <p>
          {target !== 'headstone'
            ? 'Select the headstone to adjust size.'
            : 'Outside the available size range.'}
        </p>
      )}
      {dialog && (
        <CemeteryDialog
          initialId={dialog === 'sizes' ? cemetery?.id : undefined}
          selection={selection}
          product={product}
          upright={upright}
          review={review.toString()}
          onSelect={select}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  );

  function undoResize() {
    if (!undo || selection !== undo.active) return;
    if (undo.after !== JSON.stringify(geometry())) return;
    const {
      widthMm,
      heightMm,
      uprightThickness,
      baseWidthMm,
      kerbWidthMm,
      ledgerWidthMm,
    } = undo.before;
    store.setState({
      widthMm,
      heightMm,
      uprightThickness,
      baseWidthMm,
      kerbWidthMm,
      ledgerWidthMm,
      cemeterySelection: undo.selection ?? null,
    });
    setUndo(undefined);
  }
}
