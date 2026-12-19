'use client';

import React from 'react';
import { useHeadstoneStore, type BorderOption } from '#/lib/headstone-store';

const FALLBACK_BORDERS: BorderOption[] = [
  { id: '0', name: 'No Border', image: 'border0.svg', category: 'bronze' },
  { id: '1', name: 'Border 1', image: 'border1.svg', category: 'bronze' },
  { id: '2', name: 'Border 2', image: 'border2.svg', category: 'bronze' },
  { id: '3', name: 'Border 3', image: 'border3.svg', category: 'bronze' },
  { id: '4', name: 'Border 4', image: 'border4.svg', category: 'bronze' },
  { id: '5', name: 'Border 5', image: 'border5.svg', category: 'bronze' },
  { id: '6', name: 'Border 6', image: 'border6.svg', category: 'bronze' },
  { id: '7', name: 'Border 7', image: 'border7.svg', category: 'bronze' },
  { id: '8', name: 'Border 8', image: 'border8.svg', category: 'bronze' },
  { id: '9', name: 'Border 9', image: 'border9.svg', category: 'bronze' },
  { id: '10', name: 'Border 10', image: 'border10.svg', category: 'bronze' },
];

const BRONZE_HEX = '#CD7F32';
const STAINLESS_HEX = '#C0C0C0';

type BorderSelectorProps = {
  borders: BorderOption[];
  disableInternalScroll?: boolean;
  isPlaque?: boolean;
};

export default function BorderSelector({
  borders,
  disableInternalScroll = false,
  isPlaque = true,
}: BorderSelectorProps) {
  const setBorderName = useHeadstoneStore((s) => s.setBorderName);
  const currentBorderName = useHeadstoneStore((s) => s.borderName);
  const showInsetContour = useHeadstoneStore((s) => s.showInsetContour);
  const setShowInsetContour = useHeadstoneStore((s) => s.setShowInsetContour);
  const productId = useHeadstoneStore((s) => s.productId);
  const shapeUrl = useHeadstoneStore((s) => s.shapeUrl);

  const borderOptions = React.useMemo(() => {
    const baseOptions =
      borders && borders.length > 0 ? borders : FALLBACK_BORDERS;
    const isNonRectangularBronze =
      productId === '5' &&
      Boolean(shapeUrl?.includes('oval_') || shapeUrl?.includes('circle'));

    if (!isNonRectangularBronze) {
      return baseOptions;
    }

    return baseOptions.filter(
      (border) =>
        border.id === '0' ||
        border.displayName === 'Solid' ||
        border.name === 'Border 4',
    );
  }, [borders, productId, shapeUrl]);

  React.useEffect(() => {
    if (
      !currentBorderName ||
      borderOptions.some((border) => border.name === currentBorderName)
    ) {
      return;
    }

    const solidBorder = borderOptions.find(
      (border) => border.displayName === 'Solid' || border.name === 'Border 4',
    );
    if (solidBorder) {
      setBorderName(solidBorder.name);
    }
  }, [borderOptions, currentBorderName, setBorderName]);

  // Detect stainless steel (full colour plaque) borders
  const isStainlessSteel = React.useMemo(() => {
    return borderOptions.some((b) => b.category === 'fullcolour');
  }, [borderOptions]);
  const accentHex = isStainlessSteel ? STAINLESS_HEX : BRONZE_HEX;

  const handleBorderSelect = (border: BorderOption) => {
    // Border 0 is "No Border", so treat it as null
    setBorderName(border.id === '0' ? null : border.name);
  };

  const getBorderAsset = (border: BorderOption) => {
    if (border.svgUrl) {
      return border.svgUrl.startsWith('/')
        ? border.svgUrl
        : `/shapes/borders/${border.svgUrl}`;
    }
    if (border.image) {
      return border.image.startsWith('/')
        ? border.image
        : `/shapes/borders/${border.image}`;
    }
    return null;
  };

  // Headstone inset contour UI
  if (!isPlaque) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-white/10 bg-[#0f0a07] p-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="text-sm font-medium text-slate-200">
                Inset Contour Border
              </div>
              <div className="text-xs text-slate-200/60">
                A white line following the headstone shape, 15mm from the edges
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowInsetContour(!showInsetContour)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none ${
                showInsetContour ? 'bg-white' : 'bg-white/20'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full transition-transform duration-200 ${
                  showInsetContour
                    ? 'translate-x-6 bg-[#0f0a07]'
                    : 'translate-x-1 bg-slate-400'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Plaque bronze border grid
  return (
    <div className="space-y-3">
      <div
        className={`grid grid-cols-3 gap-2 py-1 pr-2 pl-1 ${disableInternalScroll ? '' : 'custom-scrollbar overflow-y-auto'}`}
      >
        {borderOptions.map((border) => {
          const isSelected =
            currentBorderName === border.name ||
            (border.id === '0' && !currentBorderName);
          const baseCardClasses = isSelected
            ? `ring-2 ring-offset-2 ring-offset-[#0f0a07] day:ring-offset-[#f4f1eb]`
            : 'day:border-[#ddd2c2] day:hover:border-[#b58b31]/60 border border-white/10 hover:border-[#D7B356]/40';
          const svgPath = getBorderAsset(border);

          return (
            <button
              key={border.id}
              type="button"
              onClick={() => handleBorderSelect(border)}
              className={`day:bg-[#fbf9f5] day:hover:bg-[#f1eadf] relative overflow-hidden rounded-xl bg-[#0f0a07] transition-all duration-150 hover:bg-[#1a110b] focus-visible:outline-none ${baseCardClasses} cursor-pointer`}
              style={
                isSelected
                  ? ({ '--tw-ring-color': accentHex } as React.CSSProperties)
                  : undefined
              }
              title={border.name}
            >
              {/* Border Preview */}
              <div className="day:from-[#eee6d9] day:via-[#fbf9f5] day:to-[#eee6d9] relative aspect-square rounded-t-xl bg-gradient-to-b from-black/40 via-black/10 to-black/40">
                {svgPath ? (
                  <>
                    <div
                      className="absolute inset-4"
                      style={{
                        backgroundColor: accentHex,
                        WebkitMaskImage: `url(${svgPath})`,
                        maskImage: `url(${svgPath})`,
                        WebkitMaskRepeat: 'no-repeat',
                        maskRepeat: 'no-repeat',
                        WebkitMaskSize: '85% 85%',
                        maskSize: '85% 85%',
                        WebkitMaskPosition: 'center',
                        maskPosition: 'center',
                      }}
                    />
                    <div
                      className="absolute inset-4 opacity-20"
                      style={{
                        backgroundColor: '#fff',
                        WebkitMaskImage: `url(${svgPath})`,
                        maskImage: `url(${svgPath})`,
                        WebkitMaskRepeat: 'no-repeat',
                        maskRepeat: 'no-repeat',
                        WebkitMaskSize: '85% 85%',
                        maskSize: '85% 85%',
                        WebkitMaskPosition: 'center',
                        maskPosition: 'center',
                      }}
                    />
                  </>
                ) : (
                  <div className="day:text-[#756856] flex h-full w-full items-center justify-center text-sm text-slate-200/60">
                    None
                  </div>
                )}
                {isSelected && (
                  <div
                    className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full"
                    style={{ backgroundColor: accentHex }}
                  >
                    <svg
                      className="h-2.5 w-2.5 text-black"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={3}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                )}
              </div>

              {/* Border Name */}
              <div className="day:bg-[#f4f1eb] flex h-12 items-center justify-center rounded-b-xl bg-[#0f0a07]/80 p-2">
                <div
                  className={`line-clamp-2 text-center text-xs ${
                    isSelected
                      ? 'font-semibold'
                      : 'day:text-[#4d4233] text-slate-200'
                  }`}
                  style={isSelected ? { color: accentHex } : undefined}
                >
                  {border.displayName || border.name}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
