'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { SquaresPlusIcon } from '@heroicons/react/24/outline';
import DesignerRangeInput from '#/components/designer/ui/DesignerRangeInput';
import { DesignerOptionButton } from '#/components/designer/ui/DesignerControl';
import { data } from '#/app/_internal/_data';
import AdditionSelector from '#/components/designer/selectors/AdditionSelector';
import { formatDimensionTriplet } from '#/lib/unit-system';
import { useUnitSystem } from '#/lib/use-unit-system';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { normalizeAdditionBaseId } from '#/lib/addition-utils';

function getAdditionDisplayName(name?: string) {
  return (
    name?.replace(/^Applicazione\s+Preghiera/i, 'Praying Hands Motif') ??
    'Addition'
  );
}

type SelectAdditionsPanelProps = {
  forceAdditionCatalog: boolean;
  panelSource: 'menu' | 'canvas' | null;
  isSelectAdditionsPage: boolean;
};

export default function SelectAdditionsPanel({
  forceAdditionCatalog,
  panelSource,
  isSelectAdditionsPage,
}: SelectAdditionsPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [isBrowsing, setIsBrowsing] = useState(false);
  const unitSystem = useUnitSystem();
  const selectedAdditionId = useHeadstoneStore((s) => s.selectedAdditionId);
  const selectedAdditions = useHeadstoneStore((s) => s.selectedAdditions);
  const activePanel = useHeadstoneStore((s) => s.activePanel);
  const additionOffsets = useHeadstoneStore((s) => s.additionOffsets);
  const setAdditionOffset = useHeadstoneStore((s) => s.setAdditionOffset);
  const setSelectedAdditionId = useHeadstoneStore(
    (s) => s.setSelectedAdditionId,
  );
  const setActivePanel = useHeadstoneStore((s) => s.setActivePanel);
  const removeAddition = useHeadstoneStore((s) => s.removeAddition);
  const duplicateAddition = useHeadstoneStore((s) => s.duplicateAddition);
  const additionsList = data.additions || [];
  const activeAdditionOffset = selectedAdditionId
    ? additionOffsets[selectedAdditionId] || {
        xPos: 0,
        yPos: 0,
        scale: 1,
        rotationZ: 0,
      }
    : null;
  const hasActiveAddition =
    !!selectedAdditionId &&
    !!activeAdditionOffset &&
    activePanel === 'addition';

  // Find the addition type to determine if rotation should be enabled
  // Extract base ID from instance ID (e.g., "K0096_177030562074Z" -> "K0096")
  const baseAdditionId =
    selectedAdditionId && normalizeAdditionBaseId(selectedAdditionId);
  const activeAddition = baseAdditionId
    ? additionsList.find((a) => a.id === baseAdditionId)
    : null;
  const additionSizes = activeAddition?.sizes ?? [];
  const maxSize = additionSizes.length;
  const selectedSizeVariant = Math.max(
    1,
    Math.min(maxSize || 1, Math.round(activeAdditionOffset?.sizeVariant ?? 1)),
  );
  const isStatueOrVase =
    activeAddition?.type === 'statue' || activeAddition?.type === 'vase';
  const activeAdditionDisplayName = getAdditionDisplayName(
    activeAddition?.name,
  );

  const additionRotation =
    ((activeAdditionOffset?.rotationZ ?? 0) * 180) / Math.PI;
  const showAdditionCatalog =
    isBrowsing ||
    forceAdditionCatalog ||
    panelSource === 'menu' ||
    (panelSource === null && isSelectAdditionsPage);
  const browseAdditions = () => {
    setIsBrowsing(true);
    setSelectedAdditionId(null);
    setActivePanel(null);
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
  const additionPositionStep = nudgeStep.value;

  const updateAdditionPosition = (xPos: number, yPos: number) => {
    if (!selectedAdditionId || !activeAdditionOffset) return;
    setAdditionOffset(selectedAdditionId, {
      ...activeAdditionOffset,
      xPos,
      yPos,
    });
  };

  const sectionCardClass =
    'rounded-xl border border-white/10 bg-[#161412] p-3 shadow-sm day:border-[#dfd7ca] day:bg-white day:shadow-[0_2px_8px_rgba(40,30,20,0.04)] md:p-3.5';
  const labelClass =
    'font-serif text-sm font-normal text-white day:text-[#1a1714]';
  const controlButtonClass =
    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-white transition-all hover:border-[#c49a45] hover:bg-[#c49a45]/15 hover:text-[#f0d89f] disabled:cursor-not-allowed disabled:opacity-30 day:border-[#dfd7ca] day:bg-white day:text-[#1a1714] day:hover:border-[#9a742f] day:hover:bg-[#9a742f]/10 day:hover:text-[#9a742f] day:shadow-sm';
  const numberInputClass =
    'h-8 w-16 rounded-lg border border-white/10 bg-white/[0.04] px-2 text-center font-sans text-sm font-semibold tabular-nums text-white transition-colors focus:border-[#c49a45] focus:ring-2 focus:ring-[#c49a45]/20 focus:outline-none day:border-[#dfd7ca] day:bg-white day:text-[#1a1714] day:focus:border-[#9a742f] day:shadow-sm';
  const rangeInputClass =
    'fs-range h-1.5 w-full cursor-pointer appearance-none rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--designer-focus)] [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#161412] [&::-moz-range-thumb]:bg-[#c49a45] [&::-moz-range-thumb]:shadow-md [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#161412] [&::-webkit-slider-thumb]:bg-[#c49a45] [&::-webkit-slider-thumb]:shadow-md day:[&::-webkit-slider-thumb]:border-white day:[&::-webkit-slider-thumb]:bg-[#9a742f] day:[&::-moz-range-thumb]:border-white day:[&::-moz-range-thumb]:bg-[#9a742f]';
  const rangeBoundsClass =
    'mt-1.5 flex w-full justify-between font-sans text-[11px] font-medium tabular-nums text-white/50 day:text-[#786e61]';

  return (
    <div
      ref={panelRef}
      data-testid="designer-additions-panel"
      className="flex min-h-0 flex-col gap-2 md:gap-3"
    >
      {hasActiveAddition && (
        <>
          <div className="flex items-center justify-between gap-2 px-1">
            <p className="day:text-[#1a1714] min-w-0 flex-1 truncate font-serif text-base text-white">
              {activeAdditionDisplayName}
            </p>
            <DesignerOptionButton
              selected={false}
              aria-label="Browse additions"
              title="Browse additions"
              onClick={browseAdditions}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold"
            >
              <SquaresPlusIcon className="size-4 shrink-0" aria-hidden="true" />
              <span>Catalog</span>
            </DesignerOptionButton>
          </div>
          {(maxSize > 0 || !isStatueOrVase) && (
            <section
              className={sectionCardClass}
              aria-label={isStatueOrVase ? 'Size' : 'Size & Rotation'}
            >
              {maxSize > 1 ? (
                <div className="space-y-2">
                  <p className={labelClass}>Size</p>
                  <select
                    aria-label="Addition size"
                    value={selectedSizeVariant}
                    onChange={(e) => {
                      if (!selectedAdditionId || !activeAdditionOffset) return;
                      setAdditionOffset(selectedAdditionId, {
                        ...activeAdditionOffset,
                        sizeVariant: Number(e.target.value),
                        scale: 1,
                      });
                    }}
                    className="day:border-[#dfd7ca] day:bg-[#f7f4ee] day:text-[#1a1714] day:focus:border-[#9a742f] day:shadow-sm w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 font-sans text-xs font-semibold text-white transition-colors outline-none focus:border-[#c49a45] focus:ring-2 focus:ring-[#c49a45]/20 [&>option]:bg-white [&>option]:text-gray-900"
                  >
                    {additionSizes.map((size, index) => (
                      <option
                        key={`${size.width}-${size.height}-${size.depth}-${index}`}
                        value={index + 1}
                      >
                        {formatDimensionTriplet(
                          size.width,
                          size.height,
                          size.depth,
                          unitSystem,
                        )}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                additionSizes[0] && (
                  <div className="flex items-center justify-between gap-2">
                    <p className={labelClass}>Size</p>
                    <span className="day:text-[#6a6156] text-sm text-white/70">
                      {formatDimensionTriplet(
                        additionSizes[0].width,
                        additionSizes[0].height,
                        additionSizes[0].depth,
                        unitSystem,
                      )}
                    </span>
                  </div>
                )
              )}
              {!isStatueOrVase && (
                <div
                  className={
                    maxSize > 0
                      ? 'day:border-[#dfd7ca] mt-3 border-t border-white/10 pt-3'
                      : undefined
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className={labelClass}>Rotation</p>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!selectedAdditionId || !activeAdditionOffset)
                            return;
                          const newVal = Math.max(-180, additionRotation - 1);
                          setAdditionOffset(selectedAdditionId, {
                            ...activeAdditionOffset,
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
                        aria-label="Rotation in degrees"
                        value={Math.round(additionRotation)}
                        onChange={(e) => {
                          if (!selectedAdditionId || !activeAdditionOffset)
                            return;
                          setAdditionOffset(selectedAdditionId, {
                            ...activeAdditionOffset,
                            rotationZ: (Number(e.target.value) * Math.PI) / 180,
                          });
                        }}
                        onBlur={(e) => {
                          if (!selectedAdditionId || !activeAdditionOffset)
                            return;
                          const val = Number(e.target.value);
                          if (val < -180) {
                            setAdditionOffset(selectedAdditionId, {
                              ...activeAdditionOffset,
                              rotationZ: (-180 * Math.PI) / 180,
                            });
                          } else if (val > 180) {
                            setAdditionOffset(selectedAdditionId, {
                              ...activeAdditionOffset,
                              rotationZ: (180 * Math.PI) / 180,
                            });
                          }
                        }}
                        className={numberInputClass}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!selectedAdditionId || !activeAdditionOffset)
                            return;
                          const newVal = Math.min(180, additionRotation + 1);
                          setAdditionOffset(selectedAdditionId, {
                            ...activeAdditionOffset,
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
                  <div className="relative mt-3">
                    <DesignerRangeInput
                      type="range"
                      min={-180}
                      max={180}
                      step={1}
                      value={additionRotation}
                      onChange={(e) => {
                        if (selectedAdditionId && activeAdditionOffset) {
                          setAdditionOffset(selectedAdditionId, {
                            ...activeAdditionOffset,
                            rotationZ: (Number(e.target.value) * Math.PI) / 180,
                          });
                        }
                      }}
                      className={rangeInputClass}
                    />
                    <div className={rangeBoundsClass}>
                      <span>-180°</span>
                      {Math.round(additionRotation) !== 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (!selectedAdditionId || !activeAdditionOffset)
                              return;
                            setAdditionOffset(selectedAdditionId, {
                              ...activeAdditionOffset,
                              rotationZ: 0,
                            });
                          }}
                          className="day:border-[#9a742f]/40 day:text-[#9a742f] day:hover:bg-[#9a742f]/10 rounded border border-[#c49a45]/50 px-2 py-0.5 text-xs font-semibold text-[#f0d89f] transition-colors hover:bg-[#c49a45]/15"
                        >
                          Reset 0°
                        </button>
                      ) : (
                        <span>0°</span>
                      )}
                      <span>+180°</span>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className="day:border-[#9a742f] day:bg-white day:text-[#78541c] day:enabled:hover:bg-[#9a742f]/10 day:shadow-sm cursor-pointer rounded-lg border border-[#c49a45]/60 bg-[#161412] px-3 py-2 text-sm font-semibold text-[#f0d89f] transition-all enabled:hover:bg-[#c49a45]/15 disabled:cursor-not-allowed disabled:opacity-40"
              onClick={() => duplicateAddition(selectedAdditionId)}
            >
              Duplicate
            </button>
            <button
              type="button"
              className="day:border-red-300 day:bg-white day:text-red-700 day:enabled:hover:bg-red-50 day:shadow-sm cursor-pointer rounded-lg border border-red-500/50 bg-[#161412] px-3 py-2 text-sm font-semibold text-red-300 transition-all enabled:hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-40"
              onClick={() => {
                removeAddition(selectedAdditionId);
                browseAdditions();
              }}
            >
              Delete
            </button>
          </div>
          <div className={`${sectionCardClass} md:hidden`}>
            <p className={`${labelClass} mb-2`}>Position</p>
            <button
              type="button"
              onClick={() =>
                updateAdditionPosition(0, activeAdditionOffset.yPos ?? 0)
              }
              className="day:border-[#dfd7ca] day:bg-[#f7f4ee] day:text-[#5a5248] day:hover:border-[#9a742f] day:hover:text-[#1a1714] mb-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white/80 transition-all hover:border-[#c49a45] hover:bg-[#c49a45]/15 hover:text-[#f0d89f]"
            >
              <span aria-hidden="true">↔</span>
              Center Horizontally
            </button>
            <div className="mx-auto grid max-w-[140px] grid-cols-3 place-items-center gap-1.5">
              <span />
              <button
                type="button"
                aria-label="Move addition up"
                onClick={() =>
                  updateAdditionPosition(
                    activeAdditionOffset.xPos ?? 0,
                    (activeAdditionOffset.yPos ?? 0) + additionPositionStep,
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
                aria-label="Move addition left"
                onClick={() =>
                  updateAdditionPosition(
                    (activeAdditionOffset.xPos ?? 0) - additionPositionStep,
                    activeAdditionOffset.yPos ?? 0,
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
                className="day:text-[#9a742f] rounded px-2 py-1 text-xs font-semibold text-[#f0d89f] transition-colors hover:bg-[#c49a45]/15"
              >
                {nudgeStep.label}
              </button>
              <button
                type="button"
                aria-label="Move addition right"
                onClick={() =>
                  updateAdditionPosition(
                    (activeAdditionOffset.xPos ?? 0) + additionPositionStep,
                    activeAdditionOffset.yPos ?? 0,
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
                aria-label="Move addition down"
                onClick={() =>
                  updateAdditionPosition(
                    activeAdditionOffset.xPos ?? 0,
                    (activeAdditionOffset.yPos ?? 0) - additionPositionStep,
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

      {showAdditionCatalog && !hasActiveAddition && (
        <div className="min-h-0 flex-1">
          <AdditionSelector additions={additionsList} />
        </div>
      )}
      {selectedAdditions.length > 0 && (
        <section
          className={sectionCardClass}
          aria-label="Additions on your design"
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className={labelClass}>
              Additions on your design ({selectedAdditions.length})
            </p>
            {hasActiveAddition && (
              <DesignerOptionButton
                selected={false}
                onClick={browseAdditions}
                className="px-2.5 py-1.5 text-xs font-semibold"
              >
                <span aria-hidden="true">+ </span>New Addition
              </DesignerOptionButton>
            )}
          </div>
          <div
            role="group"
            aria-label="Select an addition"
            className="flex max-h-44 flex-col gap-1 overflow-y-auto"
          >
            {selectedAdditions.map((id, index) => {
              const addition = additionsList.find(
                (item) => item.id === normalizeAdditionBaseId(id),
              );
              const name = getAdditionDisplayName(addition?.name);
              return (
                <DesignerOptionButton
                  key={id}
                  selected={id === selectedAdditionId}
                  aria-label={`Edit addition ${index + 1}: ${name}`}
                  onClick={() => {
                    setSelectedAdditionId(id);
                    requestAnimationFrame(() =>
                      panelRef.current?.scrollIntoView({ block: 'start' }),
                    );
                  }}
                  className="flex min-w-0 items-center gap-2 px-2 py-1.5 text-left"
                >
                  {addition?.image && (
                    <span className="day:bg-[#f4efe6] relative size-8 shrink-0 overflow-hidden rounded-md bg-[#0c0b0a]">
                      <Image
                        src={`/additions/${addition.file?.split('/')[0] ?? ''}/${addition.image}`}
                        alt=""
                        fill
                        sizes="32px"
                        className="object-contain p-1"
                      />
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate">{name}</span>
                </DesignerOptionButton>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
