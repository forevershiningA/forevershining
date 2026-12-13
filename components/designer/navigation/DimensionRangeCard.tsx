import DesignerRangeInput from '#/components/designer/ui/DesignerRangeInput';
import React, { useId } from 'react';

interface DimensionRangeCardProps {
  cemeteryBounds?: { min: number; max: number } | null;
  label: string;
  valueMm: number;
  minMm: number;
  maxMm: number;
  setValueMm: (value: number) => void;
  displayLength: (valueMm: number) => number;
  displayLengthToMm: (value: number) => number;
  step: number;
  numberValue?: (valueMm: number) => number;
  numberValueToMm?: (value: number) => number;
  numberMin?: number;
  numberMax?: number;
  numberStep?: number;
  lengthUnit: string;
  cardClass: string;
  headerClass: string;
  labelClass: string;
  controlButtonClass: string;
  numberInputBaseClass: string;
  rangeInputClass: string;
  rangeBlockClass: string;
  rangeBoundsClass: string;
  compactSizeRangeProps: React.InputHTMLAttributes<HTMLInputElement>;
  disabled?: boolean;
  clampOnBlur?: boolean;
  showInvalidState?: boolean;
}

export function DimensionRangeCard({
  cemeteryBounds,
  label,
  valueMm,
  minMm,
  maxMm,
  setValueMm,
  displayLength,
  displayLengthToMm,
  step,
  numberValue = displayLength,
  numberValueToMm = displayLengthToMm,
  numberMin,
  numberMax,
  numberStep = step,
  lengthUnit,
  cardClass,
  headerClass,
  labelClass,
  controlButtonClass,
  numberInputBaseClass,
  rangeInputClass,
  rangeBlockClass,
  rangeBoundsClass,
  compactSizeRangeProps,
  disabled = false,
  clampOnBlur = true,
  showInvalidState = true,
}: DimensionRangeCardProps) {
  const inputId = useId();
  const [draft, setDraft] = React.useState<string>();
  if (cemeteryBounds === null) {
    return (
      <div className={cardClass}>
        {label} · No compatible size for this product.
      </div>
    );
  }
  // Keep the full millimetre precision of the published ceiling, even in inches.
  if (cemeteryBounds) {
    minMm = cemeteryBounds.min;
    maxMm = cemeteryBounds.max;
    step = lengthUnit === 'in' ? 0.01 : 1;
    numberStep = step;
    numberMin = numberMax = undefined;
    numberValueToMm = displayLengthToMm;
    displayLength =
      lengthUnit === 'in' ? (mm) => Number((mm / 25.4).toFixed(2)) : Math.round;
    numberValue = displayLength;
  }
  const displayValue = numberValue(valueMm);
  const displayMin = displayLength(minMm);
  const displayMax = displayLength(maxMm);
  if (cemeteryBounds && minMm === maxMm) {
    return (
      <div className={cardClass}>
        <div className={headerClass}>
          <span className={labelClass}>{label}</span>
          <span>
            {displayMin} {lengthUnit} · Fixed size
          </span>
        </div>
        {valueMm !== minMm && (
          <p className="text-xs">
            Current: {displayValue} {lengthUnit}. Apply the size in Cemetery
            requirements.
          </p>
        )}
      </div>
    );
  }
  const isOutOfBounds = valueMm < minMm || valueMm > maxMm;
  const numberInputClass = `${numberInputBaseClass} ${
    isOutOfBounds && showInvalidState
      ? 'border-red-500 focus:border-red-500 focus:ring-red-500/50'
      : 'border-white/10 day:border-[#dfd7ca] focus:border-[#c49a45] day:focus:border-[#9a742f] focus:ring-[#c49a45]/20 day:focus:ring-[#9a742f]/20'
  }`;

  const clampValue = (value: number) => Math.max(minMm, Math.min(maxMm, value));

  return (
    <div className={cardClass}>
      <div className={headerClass}>
        <label htmlFor={inputId} className={labelClass}>
          {label}
        </label>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setValueMm(clampValue(valueMm - 10))}
            disabled={disabled || valueMm <= minMm}
            className={controlButtonClass}
            aria-label={`Decrease ${label.toLowerCase()} by 10mm`}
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
            id={inputId}
            type="number"
            min={numberMin ?? displayMin}
            max={numberMax ?? displayMax}
            step={numberStep}
            value={cemeteryBounds ? (draft ?? displayValue) : displayValue}
            onChange={(event) => {
              if (cemeteryBounds) setDraft(event.target.value);
              else setValueMm(numberValueToMm(Number(event.target.value)));
            }}
            onKeyDown={(event) => {
              if (cemeteryBounds && event.key === 'Enter')
                event.currentTarget.blur();
            }}
            onBlur={
              cemeteryBounds
                ? (event) => {
                    if (draft !== undefined && event.target.value !== '') {
                      setValueMm(
                        clampValue(numberValueToMm(Number(event.target.value))),
                      );
                    }
                    setDraft(undefined);
                  }
                : clampOnBlur
                  ? (event) =>
                      setValueMm(
                        clampValue(numberValueToMm(Number(event.target.value))),
                      )
                  : undefined
            }
            disabled={disabled}
            className={numberInputClass}
          />
          <button
            type="button"
            onClick={() => setValueMm(clampValue(valueMm + 10))}
            disabled={disabled || valueMm >= maxMm}
            className={controlButtonClass}
            aria-label={`Increase ${label.toLowerCase()} by 10mm`}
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
          <span className="day:text-[#6a6156] font-sans text-xs font-semibold text-white/60">
            {lengthUnit}
          </span>
        </div>
      </div>
      <div className={rangeBlockClass}>
        <DesignerRangeInput
          type="range"
          min={displayMin}
          max={displayMax}
          step={step}
          value={displayValue}
          onChange={(event) =>
            setValueMm(
              cemeteryBounds
                ? clampValue(displayLengthToMm(Number(event.target.value)))
                : displayLengthToMm(Number(event.target.value)),
            )
          }
          disabled={disabled}
          {...compactSizeRangeProps}
          aria-label={`${label} (${lengthUnit})`}
          className={rangeInputClass}
        />
        <div className={rangeBoundsClass}>
          <span>
            {displayMin}
            {'\u00a0'}
            {lengthUnit}
          </span>
          <span>
            {displayMax}
            {'\u00a0'}
            {lengthUnit}
          </span>
        </div>
      </div>
    </div>
  );
}
