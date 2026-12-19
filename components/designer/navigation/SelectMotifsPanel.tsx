'use client';

import DesignerRangeInput from '#/components/designer/ui/DesignerRangeInput';
import { SquaresPlusIcon } from '@heroicons/react/24/outline';
import React, { useRef, useState } from 'react';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { data } from '#/app/_internal/_data';
import MotifSelectorPanel from '#/components/designer/selectors/MotifSelectorPanel';
import {
  formatImperialFractionFromMm,
  getLengthUnitLabel,
} from '#/lib/unit-system';
import { useUnitSystem } from '#/lib/use-unit-system';
import { DesignerOptionButton } from '#/components/designer/ui/DesignerControl';

function MotifPreview({ path, color }: { path: string; color?: string }) {
  return (
    <span
      className="day:bg-[#f4efe6] relative size-8 shrink-0 rounded-md bg-[#0c0b0a]"
      aria-hidden="true"
    >
      <span
        className="absolute inset-1.5"
        style={{
          backgroundColor: color || '#c49a45',
          mask: `url("${encodeURI(path)}") center / contain no-repeat`,
        }}
      />
    </span>
  );
}

type SelectMotifsPanelProps = {
  activeFullscreenPanel: string | null;
  forceMotifCatalog: boolean;
  isStainlessSteelHeadstone: boolean;
};

export default function SelectMotifsPanel({
  activeFullscreenPanel,
  forceMotifCatalog,
  isStainlessSteelHeadstone,
}: SelectMotifsPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const unitSystem = useUnitSystem();
  const lengthUnit = getLengthUnitLabel(unitSystem);
  const catalog = useHeadstoneStore((s) => s.catalog);
  const selectedMotifs = useHeadstoneStore((s) => s.selectedMotifs);
  const selectedMotifId = useHeadstoneStore((s) => s.selectedMotifId);
  const setSelectedMotifId = useHeadstoneStore((s) => s.setSelectedMotifId);
  const motifOffsets = useHeadstoneStore((s) => s.motifOffsets);
  const setMotifOffset = useHeadstoneStore((s) => s.setMotifOffset);
  const removeMotif = useHeadstoneStore((s) => s.removeMotif);
  const duplicateMotif = useHeadstoneStore((s) => s.duplicateMotif);
  const setMotifColor = useHeadstoneStore((s) => s.setMotifColor);
  const motifPriceModel = useHeadstoneStore((s) => s.motifPriceModel);
  const motifCatalog = useHeadstoneStore((s) => s.motifsCatalog);
  const activePanel = useHeadstoneStore((s) => s.activePanel);
  const [lastMotifCategoryId, setLastMotifCategoryId] = useState<string | null>(
    null,
  );
  const activeMotif = selectedMotifs.find((m) => m.id === selectedMotifId);
  const activeOffset = selectedMotifId
    ? motifOffsets[selectedMotifId] || {
        xPos: 0,
        yPos: 0,
        scale: 1,
        rotationZ: 0,
        heightMm: 100,
      }
    : null;

  const isLaser = catalog?.product?.laser === '1';
  const isBronze = catalog?.product?.type === 'bronze_plaque';
  const isEngraved = catalog?.product?.formula === 'Engraved';

  let minHeight = 40;
  let maxHeight = 1000;
  let initHeight = 100;

  if (isLaser) {
    minHeight = 40;
    maxHeight = 600;
    initHeight = 40;
  } else if (isBronze) {
    minHeight = 40;
    maxHeight = 150;
    initHeight = 100;
  }

  const hasActiveMotif =
    !!selectedMotifId &&
    !!activeOffset &&
    !!activeMotif &&
    activePanel === 'motif';
  const rotationDegrees = ((activeOffset?.rotationZ ?? 0) * 180) / Math.PI;
  const clampHeight = (value: number) =>
    Math.min(maxHeight, Math.max(minHeight, value));
  const formatMotifHeight = (valueMm: number) =>
    unitSystem === 'imperial'
      ? formatImperialFractionFromMm(valueMm)
      : String(Math.round(valueMm));
  const parseMotifHeight = (value: string) => {
    const normalized = value.trim().replace(',', '.');
    if (!normalized) return null;
    if (unitSystem === 'metric') {
      const millimetres = Number(normalized);
      return Number.isFinite(millimetres) ? millimetres : null;
    }
    const fraction = normalized.match(/^(?:(\d+(?:\.\d+)?)\s+)?(\d+)\/(\d+)$/);
    if (fraction) {
      const whole = Number(fraction[1] ?? 0);
      const numerator = Number(fraction[2]);
      const denominator = Number(fraction[3]);
      if (denominator === 0) return null;
      return (whole + numerator / denominator) * 25.4;
    }
    const inches = Number(normalized);
    return Number.isFinite(inches) ? inches * 25.4 : null;
  };
  const motifHeightStep =
    unitSystem === 'imperial'
      ? { label: '1/8 in', mm: 25.4 / 8 }
      : { label: '1 mm', mm: 1 };
  const showMotifCatalog =
    activeFullscreenPanel === 'select-motifs' &&
    (forceMotifCatalog || !hasActiveMotif);
  const showMotifColorControls =
    !isLaser && !isStainlessSteelHeadstone && catalog?.product?.color !== '0';
  const firstTarget =
    motifOffsets[selectedMotifs[0]?.id]?.target ?? 'headstone';
  const hasMultipleTargets = selectedMotifs.some(
    ({ id }) => (motifOffsets[id]?.target ?? 'headstone') !== firstTarget,
  );
  const selectMotif = (id: string | null) => {
    setSelectedMotifId(id);
    requestAnimationFrame(() =>
      panelRef.current?.scrollIntoView({ block: 'start' }),
    );
  };

  const nudgeSteps = [
    { label: '1 mm', value: 1 },
    { label: '5 mm', value: 5 },
    { label: '10 mm', value: 10 },
  ];
  const [nudgeStepIndex, setNudgeStepIndex] = useState(0);
  const nudgeStep = nudgeSteps[nudgeStepIndex];
  const motifPositionStep = nudgeStep.value;

  const updateMotifPosition = (xPos: number, yPos: number) => {
    if (!selectedMotifId || !activeOffset) return;
    setMotifOffset(selectedMotifId, { ...activeOffset, xPos, yPos });
  };

  const centerMotifHorizontally = () => {
    if (!selectedMotifId || !activeOffset) return;
    setMotifOffset(selectedMotifId, { ...activeOffset, xPos: 0 });
  };

  const sectionCardClass =
    'rounded-xl border border-white/10 bg-[#161412] p-2.5 shadow-sm day:border-[#dfd7ca] day:bg-white day:shadow-[0_2px_8px_rgba(40,30,20,0.04)] md:p-3';
  const controlButtonClass =
    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-white transition-all hover:border-[#c49a45] hover:bg-[#c49a45]/15 hover:text-[#f0d89f] disabled:cursor-not-allowed disabled:opacity-30 day:border-[#dfd7ca] day:bg-white day:text-[#1a1714] day:hover:border-[#9a742f] day:hover:bg-[#9a742f]/10 day:hover:text-[#9a742f] day:shadow-sm';
  const numberInputClass =
    'h-8 w-16 rounded-lg border border-white/10 bg-white/[0.04] px-2 text-center font-sans text-sm font-semibold tabular-nums text-white transition-colors focus:border-[#c49a45] focus:ring-2 focus:ring-[#c49a45]/20 focus:outline-none day:border-[#dfd7ca] day:bg-white day:text-[#1a1714] day:focus:border-[#9a742f] day:shadow-sm';
  const rangeInputClass =
    'fs-range h-1.5 w-full cursor-pointer appearance-none rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--designer-focus)] [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#161412] [&::-moz-range-thumb]:bg-[#c49a45] [&::-moz-range-thumb]:shadow-md [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#161412] [&::-webkit-slider-thumb]:bg-[#c49a45] [&::-webkit-slider-thumb]:shadow-md day:[&::-webkit-slider-thumb]:border-white day:[&::-webkit-slider-thumb]:bg-[#9a742f] day:[&::-moz-range-thumb]:border-white day:[&::-moz-range-thumb]:bg-[#9a742f]';
  const rangeBoundsClass =
    'mt-1 flex w-full justify-between font-sans text-[10px] font-medium tabular-nums text-white/50 day:text-[#786e61]';

  return (
    <div
      ref={panelRef}
      data-testid="designer-motifs-panel"
      className="flex min-h-0 flex-col gap-2 md:gap-2.5"
    >
      {hasActiveMotif && (
        <>
          <div className="flex items-center justify-between gap-2 px-1">
            <p className="day:text-[#1a1714] min-w-0 font-serif text-base text-white">
              Motif
            </p>
            <DesignerOptionButton
              selected={false}
              aria-label="Browse motifs"
              title="Browse motifs"
              onClick={() => selectMotif(null)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold"
            >
              <SquaresPlusIcon className="size-4 shrink-0" aria-hidden="true" />
              <span>Catalog</span>
            </DesignerOptionButton>
          </div>
          {showMotifColorControls && (
            <div className={sectionCardClass}>
              <div className="flex items-center justify-between">
                <span className="day:text-[#1a1714] font-serif text-sm font-normal text-white">
                  Color
                </span>
                <span className="day:text-[#6a6156] font-sans text-xs font-medium text-white/70">
                  {data.colors.find(
                    (c) =>
                      c.hex.toLowerCase() === activeMotif?.color?.toLowerCase(),
                  )?.name ?? 'Custom'}
                </span>
              </div>
              {isEngraved && (
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      selectedMotifId &&
                      setMotifColor(selectedMotifId, '#c99d44')
                    }
                    className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-all ${
                      activeMotif?.color?.toLowerCase() === '#c99d44'
                        ? 'day:border-[#9a742f] day:bg-[#9a742f]/10 border-[#c49a45] bg-[#c49a45]/15 shadow-xs'
                        : 'day:border-[#dfd7ca] day:bg-[#f7f4ee] day:hover:border-[#c5b9a8] border-white/10 bg-white/[0.04] hover:border-white/20'
                    }`}
                  >
                    <span
                      className="relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/20 shadow-xs"
                      style={{ backgroundColor: '#c99d44' }}
                    >
                      {activeMotif?.color?.toLowerCase() === '#c99d44' && (
                        <svg
                          className="h-3 w-3 text-white"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={3}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </span>
                    <span className="day:text-[#1a1714] font-sans text-xs font-medium text-white">
                      Gold Gilding
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      selectedMotifId &&
                      setMotifColor(selectedMotifId, '#eeeeee')
                    }
                    className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-all ${
                      activeMotif?.color?.toLowerCase() === '#eeeeee'
                        ? 'day:border-[#9a742f] day:bg-[#9a742f]/10 border-[#c49a45] bg-[#c49a45]/15 shadow-xs'
                        : 'day:border-[#dfd7ca] day:bg-[#f7f4ee] day:hover:border-[#c5b9a8] border-white/10 bg-white/[0.04] hover:border-white/20'
                    }`}
                  >
                    <span
                      className="relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/20 shadow-xs"
                      style={{ backgroundColor: '#eeeeee' }}
                    >
                      {activeMotif?.color?.toLowerCase() === '#eeeeee' && (
                        <svg
                          className="h-3 w-3 text-slate-900"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={3}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </span>
                    <span className="day:text-[#1a1714] font-sans text-xs font-medium text-white">
                      Silver Gilding
                    </span>
                  </button>
                </div>
              )}
              <div className="mt-2 grid grid-cols-8 place-items-center gap-1.5">
                {data.colors.map((color) => {
                  const isSelected =
                    activeMotif?.color?.toLowerCase() ===
                    color.hex.toLowerCase();
                  return (
                    <button
                      key={color.id}
                      type="button"
                      className={`relative flex h-6 w-6 items-center justify-center rounded-full border transition-all hover:scale-105 ${
                        isSelected
                          ? 'day:border-[#9a742f] day:ring-[#9a742f]/70 border-[#c49a45] shadow-sm ring-2 ring-[#c49a45]/70'
                          : 'day:border-[#cfc6b8] border-white/20'
                      }`}
                      style={{ backgroundColor: color.hex }}
                      onClick={() =>
                        selectedMotifId &&
                        setMotifColor(selectedMotifId, color.hex)
                      }
                      title={color.name}
                    >
                      {isSelected && (
                        <svg
                          className={`h-3.5 w-3.5 ${
                            color.hex === '#eeeeee' || color.hex === '#ffce00'
                              ? 'text-slate-900'
                              : 'text-white'
                          }`}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={3}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <section className={sectionCardClass} aria-label="Size & Rotation">
            <div className="flex items-center justify-between gap-3">
              <span className="day:text-[#1a1714] font-serif text-sm font-normal text-white">
                Size
              </span>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!selectedMotifId) return;
                    const newVal = clampHeight(
                      (activeOffset.heightMm ?? initHeight) -
                        motifHeightStep.mm,
                    );
                    setMotifOffset(selectedMotifId, {
                      ...activeOffset,
                      heightMm: newVal,
                    });
                  }}
                  className={controlButtonClass}
                  aria-label={`Decrease height by ${motifHeightStep.label}`}
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M20 12H4"
                    />
                  </svg>
                </button>
                <input
                  type="text"
                  inputMode="decimal"
                  value={formatMotifHeight(activeOffset.heightMm ?? initHeight)}
                  onChange={(e) => {
                    if (!selectedMotifId) return;
                    const parsedValue = parseMotifHeight(e.target.value);
                    if (parsedValue === null) return;
                    const clampedValue = clampHeight(parsedValue);
                    setMotifOffset(selectedMotifId, {
                      ...activeOffset,
                      heightMm: clampedValue,
                    });
                  }}
                  onBlur={(e) => {
                    if (!selectedMotifId) return;
                    const parsedValue = parseMotifHeight(e.target.value);
                    if (parsedValue === null) return;
                    const clampedValue = clampHeight(parsedValue);
                    setMotifOffset(selectedMotifId, {
                      ...activeOffset,
                      heightMm: clampedValue,
                    });
                  }}
                  className={`${numberInputClass} ${
                    (activeOffset.heightMm ?? initHeight) < minHeight ||
                    (activeOffset.heightMm ?? initHeight) > maxHeight
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500/50'
                      : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!selectedMotifId) return;
                    const newVal = clampHeight(
                      (activeOffset.heightMm ?? initHeight) +
                        motifHeightStep.mm,
                    );
                    setMotifOffset(selectedMotifId, {
                      ...activeOffset,
                      heightMm: newVal,
                    });
                  }}
                  className={controlButtonClass}
                  aria-label={`Increase height by ${motifHeightStep.label}`}
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                </button>
                <span className="day:text-[#6a6156] font-sans text-xs text-white/70">
                  {lengthUnit}
                </span>
              </div>
            </div>
            <div className="relative mt-1.5">
              <DesignerRangeInput
                type="range"
                min={minHeight}
                max={maxHeight}
                step={motifHeightStep.mm}
                value={activeOffset.heightMm ?? initHeight}
                onChange={(e) => {
                  if (!selectedMotifId) return;
                  const clampedValue = clampHeight(Number(e.target.value));
                  setMotifOffset(selectedMotifId, {
                    ...activeOffset,
                    heightMm: clampedValue,
                  });
                }}
                className={rangeInputClass}
              />
              <div className={rangeBoundsClass}>
                <span>
                  {formatMotifHeight(minHeight)} {lengthUnit}
                </span>
                <span>
                  {formatMotifHeight(maxHeight)} {lengthUnit}
                </span>
              </div>
            </div>
            <div className="day:border-[#eee7da] mt-2 border-t border-white/10 pt-2">
              <div className="flex items-center justify-between gap-3">
                <span className="day:text-[#1a1714] font-serif text-sm font-normal text-white">
                  Rotation
                </span>
                <div className="flex items-center justify-end gap-2">
                  {Math.round(rotationDegrees) !== 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!selectedMotifId) return;
                        setMotifOffset(selectedMotifId, {
                          ...activeOffset,
                          rotationZ: 0,
                        });
                      }}
                      className="day:border-[#dfd7ca] day:bg-[#f7f4ee] day:text-[#6a6156] day:hover:text-[#1a1714] rounded-md border border-white/10 bg-white/[0.06] px-2 py-1 font-sans text-xs font-medium text-white/70 transition-colors hover:text-white"
                    >
                      Reset 0°
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!selectedMotifId) return;
                      const newVal = Math.max(-180, rotationDegrees - 1);
                      setMotifOffset(selectedMotifId, {
                        ...activeOffset,
                        rotationZ: (newVal * Math.PI) / 180,
                      });
                    }}
                    className={controlButtonClass}
                    aria-label="Decrease rotation by 1 degree"
                  >
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M20 12H4"
                      />
                    </svg>
                  </button>
                  <input
                    type="number"
                    min={-180}
                    max={180}
                    step={1}
                    value={Math.round(rotationDegrees)}
                    onChange={(e) => {
                      if (!selectedMotifId) return;
                      setMotifOffset(selectedMotifId, {
                        ...activeOffset,
                        rotationZ: (Number(e.target.value) * Math.PI) / 180,
                      });
                    }}
                    onBlur={(e) => {
                      if (!selectedMotifId) return;
                      const val = Number(e.target.value);
                      if (val < -180) {
                        setMotifOffset(selectedMotifId, {
                          ...activeOffset,
                          rotationZ: (-180 * Math.PI) / 180,
                        });
                      } else if (val > 180) {
                        setMotifOffset(selectedMotifId, {
                          ...activeOffset,
                          rotationZ: (180 * Math.PI) / 180,
                        });
                      }
                    }}
                    className={`${numberInputClass} ${
                      rotationDegrees < -180 || rotationDegrees > 180
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/50'
                        : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!selectedMotifId) return;
                      const newVal = Math.min(180, rotationDegrees + 1);
                      setMotifOffset(selectedMotifId, {
                        ...activeOffset,
                        rotationZ: (newVal * Math.PI) / 180,
                      });
                    }}
                    className={controlButtonClass}
                    aria-label="Increase rotation by 1 degree"
                  >
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 4v16m8-8H4"
                      />
                    </svg>
                  </button>
                  <span className="day:text-[#6a6156] font-sans text-xs text-white/70">
                    °
                  </span>
                </div>
              </div>

              <div className="relative mt-1.5">
                <DesignerRangeInput
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={rotationDegrees}
                  onChange={(e) =>
                    selectedMotifId &&
                    setMotifOffset(selectedMotifId, {
                      ...activeOffset,
                      rotationZ: (Number(e.target.value) * Math.PI) / 180,
                    })
                  }
                  className={rangeInputClass}
                />
                <div className={rangeBoundsClass}>
                  <span>-180°</span>
                  <span>0°</span>
                  <span>+180°</span>
                </div>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <DesignerOptionButton
                selected={Boolean(activeOffset.flipX)}
                onClick={() =>
                  setMotifOffset(activeMotif.id, { flipX: !activeOffset.flipX })
                }
                className="px-2 py-1.5 text-xs"
              >
                Flip X
              </DesignerOptionButton>
              <DesignerOptionButton
                selected={Boolean(activeOffset.flipY)}
                onClick={() =>
                  setMotifOffset(activeMotif.id, { flipY: !activeOffset.flipY })
                }
                className="px-2 py-1.5 text-xs"
              >
                Flip Y
              </DesignerOptionButton>
            </div>
          </section>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className="day:border-[#9a742f] day:bg-white day:text-[#78541c] day:enabled:hover:bg-[#9a742f]/10 day:shadow-sm cursor-pointer rounded-lg border border-[#c49a45]/60 bg-[#161412] px-3 py-2 text-sm font-semibold text-[#f0d89f] transition-all enabled:hover:bg-[#c49a45]/15 disabled:cursor-not-allowed disabled:opacity-40"
              onClick={() => duplicateMotif(activeMotif.id)}
            >
              Duplicate
            </button>
            <button
              type="button"
              className="day:border-red-300 day:bg-white day:text-red-700 day:enabled:hover:bg-red-50 day:shadow-sm cursor-pointer rounded-lg border border-red-500/50 bg-[#161412] px-3 py-2 text-sm font-semibold text-red-300 transition-all enabled:hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-40"
              onClick={() => removeMotif(activeMotif.id)}
            >
              Delete
            </button>
          </div>
          <div className={`${sectionCardClass} md:hidden`}>
            <div className="flex items-center justify-between">
              <div className="day:text-[#1a1714] font-serif text-sm font-normal text-white">
                Position
              </div>
              <button
                type="button"
                onClick={centerMotifHorizontally}
                className="day:border-[#dfd7ca] day:bg-white day:text-[#1a1714] day:hover:border-[#9a742f] day:hover:bg-[#9a742f]/10 day:hover:text-[#9a742f] rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-semibold text-white/80 transition-all hover:border-[#c49a45]/50 hover:bg-[#c49a45]/15 hover:text-[#f0d89f]"
              >
                ↔ Center Horizontally
              </button>
            </div>

            <div className="mx-auto mt-3 grid max-w-[140px] grid-cols-3 place-items-center gap-1.5">
              <span />
              <button
                type="button"
                aria-label="Move motif up"
                onClick={() =>
                  updateMotifPosition(
                    activeOffset.xPos ?? 0,
                    (activeOffset.yPos ?? 0) + motifPositionStep,
                  )
                }
                className={`${controlButtonClass} active:scale-90`}
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path
                    d="m18 15-6-6-6 6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <span />
              <button
                type="button"
                aria-label="Move motif left"
                onClick={() =>
                  updateMotifPosition(
                    (activeOffset.xPos ?? 0) - motifPositionStep,
                    activeOffset.yPos ?? 0,
                  )
                }
                className={`${controlButtonClass} active:scale-90`}
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path
                    d="m15 18-6-6 6-6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                onClick={() =>
                  setNudgeStepIndex((index) => (index + 1) % nudgeSteps.length)
                }
                className="day:border-[#9a742f]/30 day:bg-[#9a742f]/10 day:text-[#9a742f] day:shadow-xs flex h-8 w-12 shrink-0 items-center justify-center rounded-lg border border-[#c49a45]/30 bg-[#c49a45]/10 px-1 font-sans text-xs font-semibold text-[#f0d89f] tabular-nums transition-all hover:border-[#c49a45] hover:bg-[#c49a45]/20 active:scale-90"
                title="Change nudge step"
              >
                {nudgeStep.label}
              </button>
              <button
                type="button"
                aria-label="Move motif right"
                onClick={() =>
                  updateMotifPosition(
                    (activeOffset.xPos ?? 0) + motifPositionStep,
                    activeOffset.yPos ?? 0,
                  )
                }
                className={`${controlButtonClass} active:scale-90`}
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path
                    d="m9 18 6-6-6-6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <span />
              <button
                type="button"
                aria-label="Move motif down"
                onClick={() =>
                  updateMotifPosition(
                    activeOffset.xPos ?? 0,
                    (activeOffset.yPos ?? 0) - motifPositionStep,
                  )
                }
                className={`${controlButtonClass} active:scale-90`}
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path
                    d="m6 9 6 6 6-6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <span />
            </div>
          </div>
        </>
      )}

      {showMotifCatalog && (
        <div className="min-h-0 flex-1">
          <MotifSelectorPanel
            motifs={motifCatalog}
            initialCategoryId={lastMotifCategoryId}
            onCategoryOpen={setLastMotifCategoryId}
          />
        </div>
      )}

      {selectedMotifs.length > 0 && (
        <section
          className={sectionCardClass}
          aria-label="Motifs on your design"
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="day:text-[#1a1714] font-serif text-sm text-white">
              Motifs on your design ({selectedMotifs.length})
            </p>
            {hasActiveMotif && (
              <DesignerOptionButton
                selected={false}
                onClick={() => selectMotif(null)}
                className="px-2.5 py-1.5 text-xs font-semibold"
              >
                <span aria-hidden="true">+ </span>New Motif
              </DesignerOptionButton>
            )}
          </div>
          <div
            role="group"
            aria-label="Select a motif"
            className="flex max-h-44 flex-col gap-1 overflow-y-auto"
          >
            {selectedMotifs.map((motif, index) => {
              const target = motifOffsets[motif.id]?.target ?? 'headstone';
              return (
                <DesignerOptionButton
                  key={motif.id}
                  selected={motif.id === selectedMotifId}
                  aria-label={`Edit motif ${index + 1}`}
                  onClick={() => selectMotif(motif.id)}
                  className="flex items-center gap-2 px-2 py-1.5 text-left"
                >
                  <MotifPreview path={motif.svgPath} color={motif.color} />
                  <span className="flex-1">Motif {index + 1}</span>
                  {hasMultipleTargets && (
                    <span className="text-xs opacity-80">
                      {target === 'base'
                        ? 'Base'
                        : target === 'ledger'
                          ? 'Ledger'
                          : 'Headstone'}
                    </span>
                  )}
                </DesignerOptionButton>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
