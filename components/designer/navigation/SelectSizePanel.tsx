'use client';

import { twinLimits } from '#/lib/monument-twin';
import { limits as singleLimits } from '#/lib/monument-lp';
import React from 'react';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { useMobileNavStore } from '#/lib/mobile-nav-store';
import { useUnitSystem } from '#/lib/use-unit-system';
import { useCurrency } from '#/lib/use-currency';
import {
  displayLengthValueFromMm,
  getLengthUnitLabel,
  lengthValueToMm,
} from '#/lib/unit-system';
import { DesignerTabButton } from '#/components/designer/ui/DesignerControl';
import { DimensionRangeCard } from '#/components/designer/navigation/DimensionRangeCard';
import { FixedPlaqueSizeControl } from '#/components/designer/navigation/FixedPlaqueSizeControl';
import { SizeTargetSelector } from '#/components/designer/navigation/SizeTargetSelector';
import { useSizeAdjustmentControls } from '#/components/designer/navigation/useSizeAdjustmentControls';
import StandardSizePresets from '#/components/designer/navigation/StandardSizePresets';
import CemeterySizeReference from '#/components/designer/navigation/CemeterySizeReference';
import { cemeteryRange, compatible } from '#/lib/cemetery-check';
import { useCemeteryCheck } from './CemeteryStatus';
import type { CemeteryDimensions } from '#/lib/cemetery-requirements';

type SelectSizePanelProps = {
  isPlaque: boolean;
  isStainlessSteelHeadstone: boolean;
  supportsFlowerPots: boolean;
  extraClassName?: string;
};

export default function SelectSizePanel({
  isPlaque,
  isStainlessSteelHeadstone,
  supportsFlowerPots,
  extraClassName = '',
}: SelectSizePanelProps) {
  const unitSystem = useUnitSystem();
  const { currency, rates } = useCurrency();
  const displayLength = React.useCallback(
    (valueMm: number) => displayLengthValueFromMm(valueMm, unitSystem),
    [unitSystem],
  );
  const displayLengthToMm = React.useCallback(
    (value: number) => lengthValueToMm(value, unitSystem),
    [unitSystem],
  );
  const lengthUnit = getLengthUnitLabel(unitSystem);
  const catalog = useHeadstoneStore((s) => s.catalog);
  const isLoading = useHeadstoneStore((s) => s.loading || s.baseSwapping);
  const editingObject = useHeadstoneStore((s) => s.editingObject);
  const setEditingObject = useHeadstoneStore((s) => s.setEditingObject);
  const setSelected = useHeadstoneStore((s) => s.setSelected);
  const showBase = useHeadstoneStore((s) => s.showBase);
  const setShowBase = useHeadstoneStore((s) => s.setShowBase);
  const widthMm = useHeadstoneStore((s) => s.widthMm);
  const heightMm = useHeadstoneStore((s) => s.heightMm);
  const setWidthMm = useHeadstoneStore((s) => s.setWidthMm);
  const setHeightMm = useHeadstoneStore((s) => s.setHeightMm);
  const baseWidthMm = useHeadstoneStore((s) => s.baseWidthMm);
  const baseHeightMm = useHeadstoneStore((s) => s.baseHeightMm);
  const setBaseWidthMm = useHeadstoneStore((s) => s.setBaseWidthMm);
  const setBaseHeightMm = useHeadstoneStore((s) => s.setBaseHeightMm);
  const ledgerWidthMm = useHeadstoneStore((s) => s.ledgerWidthMm);
  const ledgerHeightMm = useHeadstoneStore((s) => s.ledgerHeightMm);
  const ledgerDepthMm = useHeadstoneStore((s) => s.ledgerDepthMm);
  const setLedgerWidthMm = useHeadstoneStore((s) => s.setLedgerWidthMm);
  const setLedgerHeightMm = useHeadstoneStore((s) => s.setLedgerHeightMm);
  const setLedgerDepthMm = useHeadstoneStore((s) => s.setLedgerDepthMm);
  const kerbWidthMm = useHeadstoneStore((s) => s.kerbWidthMm);
  const kerbHeightMm = useHeadstoneStore((s) => s.kerbHeightMm);
  const kerbDepthMm = useHeadstoneStore((s) => s.kerbDepthMm);
  const setKerbWidthMm = useHeadstoneStore((s) => s.setKerbWidthMm);
  const setKerbHeightMm = useHeadstoneStore((s) => s.setKerbHeightMm);
  const setKerbDepthMm = useHeadstoneStore((s) => s.setKerbDepthMm);
  const headstoneStyle = useHeadstoneStore((s) => s.headstoneStyle);
  const setHeadstoneStyle = useHeadstoneStore((s) => s.setHeadstoneStyle);
  const uprightThickness = useHeadstoneStore((s) => s.uprightThickness);
  const setUprightThickness = useHeadstoneStore((s) => s.setUprightThickness);
  const slantThickness = useHeadstoneStore((s) => s.slantThickness);
  const setSlantThickness = useHeadstoneStore((s) => s.setSlantThickness);
  const baseThickness = useHeadstoneStore((s) => s.baseThickness);
  const setBaseThickness = useHeadstoneStore((s) => s.setBaseThickness);
  const fixedSizes = useHeadstoneStore((s) => s.fixedSizes);
  const isSizeAdjustmentCompact = useMobileNavStore(
    (s) => s.isSizeAdjustmentCompact,
  );
  const setSizeAdjustmentCompact = useMobileNavStore(
    (s) => s.setSizeAdjustmentCompact,
  );
  const setSizeAdjustmentActive = useMobileNavStore(
    (s) => s.setSizeAdjustmentActive,
  );
  const { activeSizeControl, setActiveSizeControl, compactSizeRangeProps } =
    useSizeAdjustmentControls({
      isPlaque,
      setSizeAdjustmentCompact,
      setSizeAdjustmentActive,
    });
  const firstShape = catalog?.product?.shapes?.[0];
  const isFullMonument = catalog?.product?.type === 'full-monument';

  const currentWidthMm =
    editingObject === 'base'
      ? baseWidthMm
      : editingObject === 'ledger'
        ? ledgerWidthMm
        : editingObject === 'kerbset'
          ? kerbWidthMm
          : widthMm;
  const currentHeightMm =
    editingObject === 'base'
      ? baseHeightMm
      : editingObject === 'ledger'
        ? ledgerHeightMm
        : editingObject === 'kerbset'
          ? kerbHeightMm
          : heightMm;
  const setCurrentWidthMm =
    editingObject === 'base'
      ? setBaseWidthMm
      : editingObject === 'ledger'
        ? setLedgerWidthMm
        : editingObject === 'kerbset'
          ? setKerbWidthMm
          : setWidthMm;
  const setCurrentHeightMm =
    editingObject === 'base'
      ? setBaseHeightMm
      : editingObject === 'ledger'
        ? setLedgerHeightMm
        : editingObject === 'kerbset'
          ? setKerbHeightMm
          : setHeightMm;

  const minWidth =
    editingObject === 'base'
      ? widthMm
      : editingObject === 'ledger' || editingObject === 'kerbset'
        ? 300
        : (firstShape?.table?.minWidth ?? 40);
  const maxWidth =
    editingObject === 'base'
      ? 2000
      : editingObject === 'ledger' || editingObject === 'kerbset'
        ? 2000
        : (firstShape?.table?.maxWidth ?? 1200);
  const minHeight =
    editingObject === 'base'
      ? 50
      : editingObject === 'ledger'
        ? 30
        : editingObject === 'kerbset'
          ? 100
          : (firstShape?.table?.minHeight ?? 40);
  const maxHeight =
    editingObject === 'base'
      ? 200
      : editingObject === 'ledger'
        ? 150
        : editingObject === 'kerbset'
          ? 500
          : (firstShape?.table?.maxHeight ?? 1200);

  const minThickness =
    editingObject === 'base'
      ? (firstShape?.stand?.minDepth ?? 100)
      : editingObject === 'ledger'
        ? 400
        : editingObject === 'kerbset'
          ? 500
          : (firstShape?.table?.minDepth ?? 100);
  const maxThickness =
    editingObject === 'base'
      ? (firstShape?.stand?.maxDepth ?? 300)
      : editingObject === 'ledger'
        ? 2900
        : editingObject === 'kerbset'
          ? 3000
          : (firstShape?.table?.maxDepth ?? 300);

  const currentDepthMm =
    editingObject === 'ledger'
      ? ledgerDepthMm
      : editingObject === 'kerbset'
        ? kerbDepthMm
        : null;
  const setCurrentDepthMm =
    editingObject === 'ledger'
      ? setLedgerDepthMm
      : editingObject === 'kerbset'
        ? setKerbDepthMm
        : null;
  const currentHeadstoneThickness =
    headstoneStyle === 'upright' ? uprightThickness : slantThickness;
  const setCurrentHeadstoneThickness = (value: number) => {
    if (headstoneStyle === 'upright') {
      setUprightThickness(value);
    } else {
      setSlantThickness(value);
    }
  };

  const { limits, maximum } = useCemeteryCheck();
  const activeLimits = editingObject === 'headstone' ? limits : undefined;
  const widthMmBounds = cemeteryRange(
    activeLimits?.widthMm,
    maximum,
    minWidth,
    maxWidth,
    useHeadstoneStore((s) => s.minWidthMm),
    useHeadstoneStore((s) => s.maxWidthMm),
  );
  const heightMmBounds = cemeteryRange(
    activeLimits?.heightMm,
    maximum,
    minHeight,
    maxHeight,
    useHeadstoneStore((s) => s.minHeightMm),
    useHeadstoneStore((s) => s.maxHeightMm),
  );
  const thicknessMmBounds = cemeteryRange(
    activeLimits?.thicknessMm,
    maximum,
    minThickness,
    maxThickness,
    useHeadstoneStore((s) => s.minThicknessMm),
    useHeadstoneStore((s) => s.maxThicknessMm),
  );
  const canApplyCemeteryDimensions = ({
    widthMm,
    heightMm,
    thicknessMm,
    product,
  }: CemeteryDimensions) => {
    const state = useHeadstoneStore.getState();
    const productId = catalog?.product?.id;
    const matchesProduct = compatible(
      product,
      productId,
      headstoneStyle === 'upright',
    );
    return (
      !isLoading &&
      editingObject === 'headstone' &&
      matchesProduct &&
      widthMm >= Math.max(minWidth, state.minWidthMm) &&
      widthMm <= Math.min(maxWidth, state.maxWidthMm) &&
      heightMm >= Math.max(minHeight, state.minHeightMm) &&
      heightMm <= Math.min(maxHeight, state.maxHeightMm) &&
      (thicknessMm === undefined ||
        (thicknessMm >= Math.max(minThickness, state.minThicknessMm) &&
          thicknessMm <= Math.min(maxThickness, state.maxThicknessMm)))
    );
  };

  const applyCemeteryDimensions = (dimensions: CemeteryDimensions) => {
    setWidthMm(dimensions.widthMm);
    setHeightMm(dimensions.heightMm);
    if (dimensions.thicknessMm !== undefined) {
      setCurrentHeadstoneThickness(dimensions.thicknessMm);
    }
  };

  const dimensionCardClass = 'p-2.5 transition-colors md:min-h-0 md:p-3';
  const dimensionHeaderClass =
    'flex min-h-8 items-center justify-between gap-2';
  const dimensionLabelClass =
    'font-sans text-sm font-medium antialiased text-white day:text-[#1a1714]';
  const controlButtonClass =
    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-white transition-all hover:border-[#c49a45] hover:bg-[#c49a45]/15 hover:text-[#f0d89f] disabled:cursor-not-allowed disabled:opacity-30 day:border-[#dfd7ca] day:bg-white day:text-[#1a1714] day:hover:border-[#9a742f] day:hover:bg-[#9a742f]/10 day:hover:text-[#9a742f] day:shadow-sm';
  const numberInputBaseClass =
    'h-8 w-18 rounded-lg border bg-white/[0.04] px-2 text-right font-sans text-sm font-semibold tabular-nums text-white transition-colors focus:ring-2 focus:ring-[#c49a45]/20 focus:outline-none day:bg-white day:text-[#1a1714] day:border-[#dfd7ca] day:focus:border-[#9a742f] day:focus:ring-[#9a742f]/20 day:shadow-sm';
  const rangeInputClass =
    'fs-range block h-1.5 w-full cursor-pointer appearance-none rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--designer-focus)] [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#161412] [&::-moz-range-thumb]:bg-[#c49a45] [&::-moz-range-thumb]:shadow-md [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#161412] [&::-webkit-slider-thumb]:bg-[#c49a45] [&::-webkit-slider-thumb]:shadow-md day:[&::-webkit-slider-thumb]:border-white day:[&::-webkit-slider-thumb]:bg-[#9a742f] day:[&::-moz-range-thumb]:border-white day:[&::-moz-range-thumb]:bg-[#9a742f]';
  const rangeBlockClass = 'relative mt-3';
  const rangeBoundsClass =
    'mt-3 flex w-full justify-between pb-1 font-sans text-xs leading-4 font-medium tabular-nums antialiased text-white/70 day:text-[#655c50]';
  // Which dimension controls exist for the current editing target. Width and
  // Height always exist; the third (depth) is Thickness or Length depending on
  // the target.
  const depthControlLabel =
    editingObject === 'headstone' && !isPlaque
      ? 'Thickness'
      : editingObject === 'base'
        ? showBase
          ? 'Thickness'
          : null
        : (editingObject === 'ledger' || editingObject === 'kerbset') &&
            currentDepthMm !== null
          ? 'Length'
          : null;
  const effectiveSizeControl =
    activeSizeControl === 'depth' && !depthControlLabel
      ? 'width'
      : activeSizeControl;
  // On mobile only the selected dimension card is shown; desktop shows all.
  const sizeCardVisibility = (control: 'width' | 'height' | 'depth') =>
    `${effectiveSizeControl === control ? '' : 'hidden'} md:block`;
  const sizeControlOptions = [
    { label: 'Width', value: 'width' },
    { label: 'Height', value: 'height' },
    ...(depthControlLabel
      ? [{ label: depthControlLabel, value: 'depth' }]
      : []),
  ];

  const construction = useHeadstoneStore((s) => s.construction);
  const setConstruction = useHeadstoneStore((s) => s.setConstruction);
  const constructionLimits =
    construction?.id === 'twin-gable' ? twinLimits : singleLimits;
  if (construction)
    return (
      <div
        data-testid="designer-size-panel"
        className={'fs-size-panel flex flex-col gap-2 p-2 ' + extraClassName}
      >
        <p className={dimensionLabelClass}>Overall monument dimensions</p>
        {(['width', 'length', 'height'] as const).map((key) => (
          <DimensionRangeCard
            key={key}
            label={key[0].toUpperCase() + key.slice(1)}
            valueMm={construction.dimensionsMm[key]}
            minMm={constructionLimits[key][0]}
            maxMm={constructionLimits[key][1]}
            setValueMm={(v) =>
              setConstruction({
                ...construction,
                dimensionsMm: {
                  ...construction.dimensionsMm,
                  [key]: Math.max(
                    constructionLimits[key][0],
                    Math.min(constructionLimits[key][1], Math.round(v)),
                  ),
                },
              })
            }
            displayLength={displayLength}
            displayLengthToMm={displayLengthToMm}
            step={unitSystem === 'imperial' ? 0.1 : 5}
            lengthUnit={lengthUnit}
            cardClass={dimensionCardClass}
            headerClass={dimensionHeaderClass}
            labelClass={dimensionLabelClass}
            controlButtonClass={controlButtonClass}
            numberInputBaseClass={numberInputBaseClass}
            rangeInputClass={rangeInputClass}
            rangeBlockClass={rangeBlockClass}
            rangeBoundsClass={rangeBoundsClass}
            compactSizeRangeProps={compactSizeRangeProps}
          />
        ))}
        {!isSizeAdjustmentCompact && (
          <CemeterySizeReference canApply={() => false} apply={() => {}} />
        )}
      </div>
    );
  return (
    <div
      data-testid="designer-size-panel"
      className={`fs-size-panel flex flex-col rounded-xl p-2.5 md:gap-2.5 md:p-2.5 ${isSizeAdjustmentCompact ? 'gap-1.5' : 'gap-2'} ${extraClassName}`}
    >
      <SizeTargetSelector
        isFullMonument={isFullMonument}
        isPlaque={isPlaque}
        isSizeAdjustmentCompact={isSizeAdjustmentCompact}
        isStainlessSteelHeadstone={isStainlessSteelHeadstone}
        supportsFlowerPots={supportsFlowerPots}
        editingObject={editingObject}
        setEditingObject={setEditingObject}
        setSelected={setSelected}
        setShowBase={setShowBase}
        headstoneStyle={headstoneStyle}
        setHeadstoneStyle={setHeadstoneStyle}
        setSizeAdjustmentCompact={setSizeAdjustmentCompact}
      />

      {!isSizeAdjustmentCompact &&
        !isPlaque &&
        !activeLimits &&
        (catalog?.product?.type === 'headstone' || isFullMonument) &&
        (editingObject === 'headstone' || editingObject === 'base') && (
          <StandardSizePresets target={editingObject} />
        )}

      {/* Fixed size slider for Full Colour Plaque (product 32) */}
      {catalog?.product?.id === '32' &&
      editingObject === 'headstone' &&
      fixedSizes.length > 0 ? (
        <div className="day:border-[#dfd7ca] day:bg-white day:shadow-[0_2px_8px_rgba(40,30,20,0.04)] rounded-xl border border-white/10 bg-[#161412] shadow-sm">
          <FixedPlaqueSizeControl
            sizes={fixedSizes}
            widthMm={widthMm}
            heightMm={heightMm}
            setWidthMm={setWidthMm}
            setHeightMm={setHeightMm}
            currency={currency}
            rates={rates}
            isCompact={isSizeAdjustmentCompact}
            controlButtonClass={controlButtonClass}
            dimensionCardClass={dimensionCardClass}
            dimensionHeaderClass={dimensionHeaderClass}
            dimensionLabelClass={dimensionLabelClass}
            rangeBlockClass={rangeBlockClass}
            rangeInputClass={rangeInputClass}
            rangeBoundsClass={rangeBoundsClass}
            compactSizeRangeProps={compactSizeRangeProps}
          />
        </div>
      ) : (
        <div className="day:border-[#dfd7ca] day:bg-white day:shadow-[0_2px_8px_rgba(40,30,20,0.04)] rounded-xl border border-white/10 bg-[#161412] shadow-sm">
          {/* Mobile: pick a single dimension to edit (keeps the sheet short so
                the product stays visible). Desktop shows all cards at once. */}
          {!isSizeAdjustmentCompact && (
            <div className="md:hidden">
              <div
                role="group"
                aria-label="Dimension"
                className="flex border-b border-[var(--designer-border)]"
              >
                {sizeControlOptions.map((option) => {
                  const isActive = effectiveSizeControl === option.value;
                  return (
                    <DesignerTabButton
                      key={option.value}
                      selected={isActive}
                      onClick={() => {
                        setSizeAdjustmentCompact(false);
                        setActiveSizeControl(
                          option.value as 'width' | 'height' | 'depth',
                        );
                      }}
                    >
                      {option.label}
                    </DesignerTabButton>
                  );
                })}
              </div>
            </div>
          )}
          <div className="day:divide-[#eee7da] divide-y divide-white/10">
            <DimensionRangeCard
              label="Width"
              cemeteryBounds={widthMmBounds}
              valueMm={currentWidthMm}
              minMm={minWidth}
              maxMm={maxWidth}
              setValueMm={setCurrentWidthMm}
              displayLength={displayLength}
              displayLengthToMm={displayLengthToMm}
              step={unitSystem === 'imperial' ? 1 : 10}
              lengthUnit={lengthUnit}
              cardClass={`${dimensionCardClass} ${sizeCardVisibility('width')} ${editingObject === 'base' && !showBase ? 'pointer-events-none opacity-50' : ''}`}
              headerClass={dimensionHeaderClass}
              labelClass={dimensionLabelClass}
              controlButtonClass={controlButtonClass}
              numberInputBaseClass={numberInputBaseClass}
              rangeInputClass={rangeInputClass}
              rangeBlockClass={rangeBlockClass}
              rangeBoundsClass={rangeBoundsClass}
              compactSizeRangeProps={compactSizeRangeProps}
              disabled={editingObject === 'base' && !showBase}
            />
            <DimensionRangeCard
              label="Height"
              cemeteryBounds={heightMmBounds}
              valueMm={currentHeightMm}
              minMm={minHeight}
              maxMm={maxHeight}
              setValueMm={setCurrentHeightMm}
              displayLength={displayLength}
              displayLengthToMm={displayLengthToMm}
              step={unitSystem === 'imperial' ? 1 : 10}
              lengthUnit={lengthUnit}
              cardClass={`${dimensionCardClass} ${sizeCardVisibility('height')} ${editingObject === 'base' && !showBase ? 'pointer-events-none opacity-50' : ''}`}
              headerClass={dimensionHeaderClass}
              labelClass={dimensionLabelClass}
              controlButtonClass={controlButtonClass}
              numberInputBaseClass={numberInputBaseClass}
              rangeInputClass={rangeInputClass}
              rangeBlockClass={rangeBlockClass}
              rangeBoundsClass={rangeBoundsClass}
              compactSizeRangeProps={compactSizeRangeProps}
              disabled={editingObject === 'base' && !showBase}
            />

            {editingObject === 'headstone' && !isPlaque && (
              <DimensionRangeCard
                label="Thickness"
                cemeteryBounds={thicknessMmBounds}
                valueMm={currentHeadstoneThickness}
                minMm={minThickness}
                maxMm={maxThickness}
                setValueMm={setCurrentHeadstoneThickness}
                displayLength={displayLength}
                displayLengthToMm={displayLengthToMm}
                step={unitSystem === 'imperial' ? 1 : 10}
                numberValue={Math.round}
                numberValueToMm={(value) => value}
                numberMin={minThickness}
                numberMax={maxThickness}
                numberStep={10}
                lengthUnit={lengthUnit}
                cardClass={`${dimensionCardClass} ${sizeCardVisibility('depth')}`}
                headerClass={dimensionHeaderClass}
                labelClass={dimensionLabelClass}
                controlButtonClass={controlButtonClass}
                numberInputBaseClass={numberInputBaseClass}
                rangeInputClass={rangeInputClass}
                rangeBlockClass={rangeBlockClass}
                rangeBoundsClass={rangeBoundsClass}
                compactSizeRangeProps={compactSizeRangeProps}
              />
            )}

            {editingObject === 'base' && showBase && (
              <DimensionRangeCard
                label="Thickness"
                valueMm={baseThickness}
                minMm={minThickness}
                maxMm={maxThickness}
                setValueMm={setBaseThickness}
                displayLength={displayLength}
                displayLengthToMm={displayLengthToMm}
                step={unitSystem === 'imperial' ? 1 : 10}
                numberValue={Math.round}
                numberValueToMm={(value) => value}
                numberMin={minThickness}
                numberMax={maxThickness}
                numberStep={10}
                lengthUnit={lengthUnit}
                cardClass={`${dimensionCardClass} ${sizeCardVisibility('depth')}`}
                headerClass={dimensionHeaderClass}
                labelClass={dimensionLabelClass}
                controlButtonClass={controlButtonClass}
                numberInputBaseClass={numberInputBaseClass}
                rangeInputClass={rangeInputClass}
                rangeBlockClass={rangeBlockClass}
                rangeBoundsClass={rangeBoundsClass}
                compactSizeRangeProps={compactSizeRangeProps}
              />
            )}

            {(editingObject === 'ledger' || editingObject === 'kerbset') &&
              currentDepthMm !== null &&
              setCurrentDepthMm && (
                <DimensionRangeCard
                  label="Length"
                  valueMm={currentDepthMm}
                  minMm={minThickness}
                  maxMm={maxThickness}
                  setValueMm={setCurrentDepthMm}
                  displayLength={displayLength}
                  displayLengthToMm={displayLengthToMm}
                  step={unitSystem === 'imperial' ? 1 : 10}
                  numberValue={(value) => value}
                  numberValueToMm={(value) => value}
                  numberMin={minThickness}
                  numberMax={maxThickness}
                  numberStep={10}
                  lengthUnit={lengthUnit}
                  cardClass={`${dimensionCardClass} ${sizeCardVisibility('depth')}`}
                  headerClass={dimensionHeaderClass}
                  labelClass={dimensionLabelClass}
                  controlButtonClass={controlButtonClass}
                  numberInputBaseClass={numberInputBaseClass}
                  rangeInputClass={rangeInputClass}
                  rangeBlockClass={rangeBlockClass}
                  rangeBoundsClass={rangeBoundsClass}
                  compactSizeRangeProps={compactSizeRangeProps}
                  clampOnBlur={false}
                  showInvalidState={false}
                />
              )}
          </div>
        </div>
      )}
      {!isSizeAdjustmentCompact && (
        <CemeterySizeReference
          canApply={canApplyCemeteryDimensions}
          apply={applyCemeteryDimensions}
        />
      )}
    </div>
  );
}
