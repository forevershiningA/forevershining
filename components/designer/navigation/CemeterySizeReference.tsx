'use client';

import styles from './SelectSizePanel.module.css';
import { useEffect, useRef, useState } from 'react';
import CemeteryDialog, { cemeteryProducts } from './CemeteryDialog';
import {
  cemeteryGuideHref,
  type CemeteryDimensions,
} from '#/lib/cemetery-requirements';
import { cemeteries, compatible, type Selection } from '#/lib/cemetery-check';
import { getDesignerProductBySlug } from '#/lib/designer-product-routes';
import { useHeadstoneStore as store } from '#/lib/headstone-store';
import { useUnitSystem } from '#/lib/use-unit-system';
import {
  formatDimensionPair,
  formatDimensionTriplet,
  type UnitSystem,
} from '#/lib/unit-system';
import { useCemeteryCheck } from './CemeteryStatus';

function formatDimensions(
  d: Pick<CemeteryDimensions, 'widthMm' | 'heightMm' | 'thicknessMm'>,
  unitSystem: UnitSystem,
) {
  return d.thicknessMm !== undefined
    ? formatDimensionTriplet(d.widthMm, d.heightMm, d.thicknessMm, unitSystem)
    : formatDimensionPair(d.widthMm, d.heightMm, unitSystem);
}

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
  const { cemetery, size, limits, fit, status, maximum, mismatch } =
    useCemeteryCheck();
  const unitSystem = useUnitSystem();
  const selection = store((s) => s.cemeterySelection);
  const product = store((s) => s.catalog?.product?.id);
  const readyProduct = store((s) => s.productConfigurationReadyId);
  const fixedSizes = store((s) => s.fixedSizes);
  function supportsSize(d: CemeteryDimensions) {
    return (
      product !== '32' ||
      fixedSizes.some(
        (s) =>
          s.width === Math.min(d.widthMm, d.heightMm) &&
          s.height === Math.max(d.widthMm, d.heightMm),
      )
    );
  }
  const upright = store((s) => s.headstoneStyle === 'upright');
  const target = store((s) => s.editingObject);
  const loading = store((s) => s.loading || s.baseSwapping);
  const width = store((s) => s.widthMm);
  const height = store((s) => s.heightMm);
  const depth = store((s) => s.uprightThickness);
  const [dialog, setDialog] = useState<'list' | 'sizes' | 'products' | null>(
    null,
  );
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
  const resizeRef = useRef({ canApply, resize, supportsSize });
  resizeRef.current = { canApply, resize, supportsSize };
  useEffect(() => {
    const url = new URL(window.location.href);
    const id = url.searchParams.get('cemetery');
    const preset = url.searchParams.get('cemeterySize');
    if (!id || loading || !product || readyProduct !== product) return;
    // A client-side navigation may still expose the previous product catalog.
    const expected = getDesignerProductBySlug(url.pathname.split('/')[1]);
    if (expected && expected.id !== product) return;
    const entry = cemeteries.find((c) => c.id === id);
    const rule = preset
      ? entry?.sizes.find((s) => s.presetId === preset)
      : undefined;
    url.searchParams.delete('cemetery');
    url.searchParams.delete('cemeterySize');
    window.history.replaceState(window.history.state, '', url);
    if (
      preset &&
      rule?.dimensions &&
      resizeRef.current.supportsSize(rule.dimensions) &&
      resizeRef.current.canApply(rule.dimensions)
    )
      resizeRef.current.resize(rule.dimensions, { id, preset });
    else if (entry) select({ id, preset: rule?.presetId });
  }, [loading, product, readyProduct]);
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
  const unavailable = nextSize && !supportsSize(nextSize);
  const canResize =
    selection && nextSize && !unavailable && !unchanged && canApply(nextSize);

  const available = variants.filter(
    (v) => v.dimensions && compatible(v.dimensions.product, product, upright),
  );
  const variantCaption =
    size && dimensions
      ? [
          size.shortLabel ?? size.label,
          formatDimensions(dimensions, unitSystem),
        ].join(' · ')
      : 'Select size limits';

  const incompatible =
    variants.length > 0 && (!available.length || (size && !limits));
  const referenceOnly = !variants.length;
  const muted = 'day:text-[#655c50] text-white/75';
  const warning = mismatch || incompatible || unavailable;

  return (
    <section
      aria-label="Cemetery requirements"
      className={`${cemetery ? '' : styles.emptyCemetery} day:border-[#dfd6c6] day:bg-white day:text-neutral-900 shrink-0 rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-sans text-xs text-white antialiased md:p-3`}
    >
      <div className="flex items-center gap-2">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          className="day:text-[#946922] size-5 shrink-0 text-[#ecd39b]"
        >
          <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">
            {cemetery?.name ?? 'Cemetery (optional)'}
          </h3>
          {cemetery && <p className={muted}>{cemetery.location}</p>}
        </div>
        {cemetery && (
          <>
            <button
              type="button"
              aria-haspopup="dialog"
              className={link + ' min-h-9'}
              onClick={() => setDialog('list')}
            >
              Change
            </button>
            <button
              type="button"
              className="size-9 shrink-0 rounded-md text-lg hover:bg-neutral-500/10"
              aria-label="Design without a cemetery"
              title="Remove cemetery"
              onClick={() => select(null)}
            >
              ×
            </button>
          </>
        )}
      </div>
      {!cemetery ? (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className={`${muted} md:[@media(max-height:840px)]:sr-only`}>
            Check size requirements for your cemetery.
          </p>
          <button
            type="button"
            aria-haspopup="dialog"
            className="day:border-[#d5c6ab] day:text-[#74551d] day:hover:bg-[#f8f5ef] min-h-9 rounded-md border border-white/30 px-3 font-medium text-[#ecd39b] hover:bg-white/10"
            onClick={() => setDialog('list')}
          >
            <span aria-hidden="true">+ </span>Choose cemetery
          </button>
        </div>
      ) : (
        <div className="mt-2 space-y-2 border-t border-neutral-500/20 pt-2 md:mt-3 md:pt-3">
          {available.length > 0 && (
            <div>
              <p className={'mb-1 ' + muted}>
                {maximum ? 'Maximum dimensions' : 'Cemetery size'}
              </p>
              <button
                type="button"
                aria-haspopup="dialog"
                className="day:border-[#dfd6c6] day:hover:bg-[#f8f5ef] flex min-h-10 w-full items-center justify-between gap-2 rounded-md border border-white/25 px-3 text-left text-[13px] font-medium hover:bg-white/10"
                onClick={() => setDialog('sizes')}
              >
                {limits ? variantCaption : 'Select a size'}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="size-4 shrink-0"
                >
                  <path d="m3 6 5 5 5-5" />
                </svg>
              </button>
            </div>
          )}
          <div
            role="status"
            className={
              loading || referenceOnly
                ? muted
                : warning
                  ? 'day:text-amber-900 font-medium text-amber-300'
                  : limits
                    ? 'day:text-emerald-800 font-medium text-emerald-300'
                    : 'day:text-[#74551d] text-[#ecd39b]'
            }
          >
            {loading
              ? 'Loading sizes…'
              : referenceOnly
                ? 'ⓘ Published guidelines'
                : incompatible
                  ? 'Different memorial type'
                  : unavailable
                    ? 'This size is unavailable for this plaque. Choose another size or request a plot check.'
                    : limits
                      ? mismatch
                        ? status
                        : '✓ ' + status
                      : 'No size limits selected'}
          </div>
          {(referenceOnly || incompatible) && (
            <>
              {cemetery.sizes.map((entry) => (
                <div key={entry.label} className="leading-relaxed">
                  <p>{entry.label}</p>
                  <p className="text-[13px] font-semibold tabular-nums">
                    {entry.value}
                  </p>
                </div>
              ))}
              <p className={muted}>
                Cemetery size limits aren’t applied to this design.
              </p>
            </>
          )}
          {cemeteryProducts(cemetery).length > 0 && (
            <button
              type="button"
              aria-haspopup="dialog"
              disabled={loading}
              className="day:border-[#d5c6ab] day:text-[#74551d] day:hover:bg-[#f8f5ef] flex min-h-10 w-full items-center justify-between rounded-md border border-white/30 px-3 font-medium text-[#ecd39b] hover:bg-white/10 disabled:opacity-50"
              onClick={() => setDialog('products')}
            >
              Change product <span aria-hidden="true">→</span>
            </button>
          )}
          {(canResize || canUndo) && (
            <div className="flex flex-wrap items-center gap-2">
              {canResize && (
                <button
                  type="button"
                  className={action + ' min-h-10 flex-1'}
                  onClick={() => resize(nextSize, selection)}
                >
                  {mismatch && maximum ? 'Fit to limits' : 'Use size'} ·{' '}
                  {formatDimensions(nextSize, unitSystem)}
                </button>
              )}
              {canUndo && (
                <button
                  type="button"
                  className={link + ' min-h-9'}
                  onClick={undoResize}
                >
                  Undo
                </button>
              )}
            </div>
          )}
          {dimensions && mismatch && !canResize && !unavailable && !loading && (
            <p>
              {target !== 'headstone'
                ? 'Select the headstone to adjust size.'
                : 'Outside the available size range.'}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-x-2 border-t border-neutral-500/20 pt-1">
            <a
              className={link + ' py-2.5'}
              href={cemeteryGuideHref(cemetery.id, size?.presetId)}
              target="_blank"
              rel="noopener noreferrer"
            >
              View requirements ↗
            </a>
            <a
              className={link + ' py-2.5'}
              href={'/contact?' + review.toString() + '#cemetery-review'}
              target="_blank"
              rel="noopener noreferrer"
            >
              Check my plot ↗
            </a>
          </div>
        </div>
      )}
      {dialog && (
        <CemeteryDialog
          initialId={dialog === 'list' ? undefined : cemetery?.id}
          showProducts={dialog === 'products'}
          appliedPreset={
            unchanged && limits && !unavailable ? size?.presetId : undefined
          }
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
