'use client';

import { useId, useState } from 'react';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { useShallow } from 'zustand/react/shallow';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { useCurrency } from '#/lib/use-currency';
import {
  formatDimensionPair,
  resolveUnitSystemFromCurrency,
} from '#/lib/unit-system';
import {
  STANDARD_MEMORIAL_SIZES,
  isStandardSizeAvailable,
  getMatchingBaseSize,
  type StandardSizeTarget,
} from '#/lib/standard-memorial-sizes';
import { DesignerOptionButton } from '#/components/designer/ui/DesignerControl';

export default function StandardSizePresets({
  target,
}: {
  target: StandardSizeTarget;
}) {
  const [expanded, setExpanded] = useState(false);
  const presetsId = useId();
  const { currency } = useCurrency();
  const unitSystem = resolveUnitSystemFromCurrency(currency);
  const marketSizes = STANDARD_MEMORIAL_SIZES[currency];
  const {
    widthMm,
    heightMm,
    minWidthMm,
    maxWidthMm,
    minHeightMm,
    maxHeightMm,
    setWidthMm,
    setHeightMm,
    disabled,
  } = useHeadstoneStore(
    useShallow((state) => {
      const isBase = target === 'base';
      return {
        widthMm: isBase ? state.baseWidthMm : state.widthMm,
        heightMm: isBase ? state.baseHeightMm : state.heightMm,
        minWidthMm: isBase
          ? Math.max(state.minBaseWidthMm, state.widthMm)
          : state.minWidthMm,
        maxWidthMm: isBase ? state.maxBaseWidthMm : state.maxWidthMm,
        minHeightMm: isBase ? state.minBaseHeightMm : state.minHeightMm,
        maxHeightMm: isBase ? state.maxBaseHeightMm : state.maxHeightMm,
        setWidthMm: isBase ? state.setBaseWidthMm : state.setWidthMm,
        setHeightMm: isBase ? state.setBaseHeightMm : state.setHeightMm,
        disabled: isBase && !state.showBase,
      };
    }),
  );
  const limits = { minWidthMm, maxWidthMm, minHeightMm, maxHeightMm };

  return (
    <div
      role="group"
      aria-label={`Standard ${target} sizes`}
      className="space-y-2.5 px-1 py-1 md:[@media(max-height:740px)]:space-y-1"
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={presetsId}
        onClick={() => setExpanded((open) => !open)}
        className="day:text-[#1a1714] flex min-h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left font-sans text-sm font-medium text-white antialiased focus-visible:outline-2 focus-visible:outline-[var(--designer-focus)]"
      >
        <span>
          Standard sizes ·{' '}
          <span className="day:text-[#9a742f] text-[#c49a45]">
            {marketSizes.market}
          </span>
        </span>
        <ChevronDownIcon
          aria-hidden="true"
          className={expanded ? 'size-4 rotate-180' : 'size-4'}
        />
      </button>
      <div id={presetsId} hidden={!expanded}>
        <p className="day:text-[#786e61] mb-1.5 text-[11px] font-semibold tracking-wider text-white/50 uppercase">
          Width &times; height
        </p>
        <div className="flex w-full touch-pan-x snap-x snap-mandatory flex-nowrap gap-1.5 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--designer-focus)] md:grid md:grid-cols-2 md:overflow-visible md:pb-0">
          {marketSizes[target].map((size) => {
            const available =
              !disabled && isStandardSizeAvailable(size, limits);
            const label = formatDimensionPair(
              size.widthMm,
              size.heightMm,
              unitSystem,
            );
            return (
              <DesignerOptionButton
                key={`${size.widthMm}-${size.heightMm}`}
                selected={
                  widthMm === size.widthMm && heightMm === size.heightMm
                }
                variant="solid"
                disabled={!available}
                title={
                  available
                    ? label
                    : `${label} — outside the available size range`
                }
                onClick={() => {
                  setWidthMm(size.widthMm);
                  setHeightMm(size.heightMm);
                  if (target === 'headstone') {
                    const state = useHeadstoneStore.getState();
                    if (!state.showBase) return;
                    const stand = state.catalog?.product.shapes[0]?.stand;
                    const base = getMatchingBaseSize(
                      currency,
                      state.widthMm,
                      state.headstoneStyle === 'slant'
                        ? state.slantThickness
                        : state.uprightThickness,
                      {
                        minWidthMm: state.minBaseWidthMm,
                        maxWidthMm: state.maxBaseWidthMm,
                        minHeightMm: state.minBaseHeightMm,
                        maxHeightMm: state.maxBaseHeightMm,
                        minDepthMm: stand?.minDepth ?? state.minThicknessMm,
                        maxDepthMm: stand?.maxDepth ?? state.maxThicknessMm,
                      },
                    );
                    state.setBaseWidthMm(base.widthMm);
                    state.setBaseHeightMm(base.heightMm);
                    state.setBaseThickness(base.depthMm);
                  }
                }}
                className="shrink-0 snap-start rounded-lg px-2.5 py-1.5 text-center text-xs font-semibold tabular-nums disabled:cursor-not-allowed disabled:opacity-40 md:w-full"
              >
                {label}
              </DesignerOptionButton>
            );
          })}
        </div>
      </div>
    </div>
  );
}
